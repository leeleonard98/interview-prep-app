package com.interviewprep.document.service;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.interviewprep.ai.ClaudeClient;
import com.interviewprep.ai.ClaudePromptBuilder;
import com.interviewprep.application.model.Application;
import com.interviewprep.application.repository.ApplicationRepository;
import com.interviewprep.common.exception.AppException;
import com.interviewprep.common.exception.BadRequestException;
import com.interviewprep.common.exception.ResourceNotFoundException;
import com.interviewprep.document.dto.ResumeResponse;
import com.interviewprep.document.dto.TuneResumeRequest;
import com.interviewprep.document.model.Resume;
import com.interviewprep.document.repository.ResumeRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ResumeServiceImpl implements ResumeService {

    private static final Logger log = LoggerFactory.getLogger(ResumeServiceImpl.class);

    private final ResumeRepository resumeRepository;
    private final ApplicationRepository applicationRepository;
    private final FileParserService fileParserService;
    private final ClaudeClient claudeClient;
    private final ObjectMapper objectMapper;

    @Value("${app.storage.base-path:./uploads}")
    private String storagePath;

    @Override
    public List<ResumeResponse> findAll(Long userId) {
        return resumeRepository.findAllByUserId(userId)
                .stream().map(this::toResponse).toList();
    }

    @Override
    public ResumeResponse findById(Long id, Long userId) {
        Resume resume = resumeRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Resume", id));
        return toResponse(resume);
    }

    @Override
    @Transactional
    public void delete(Long id, Long userId) {
        Resume resume = resumeRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Resume", id));
        resumeRepository.delete(resume);
    }

    @Override
    @Transactional
    public ResumeResponse upload(MultipartFile file, Long userId) {
        // Fix 10: Validate file is not empty
        if (file.isEmpty()) {
            throw new BadRequestException("INVALID_FILE", "Uploaded file is empty");
        }

        // Validate content type — accept common browser MIME variants
        String contentType = file.getContentType();

        if ("application/msword".equals(contentType)) {
            throw new BadRequestException("UNSUPPORTED_DOC_FORMAT",
                "Legacy .doc format is not supported. Please convert to .docx and re-upload.");
        }

        if ("application/octet-stream".equals(contentType)) {
            // Browser sent a generic binary type — fall back to file extension check
            String name = file.getOriginalFilename() != null
                    ? file.getOriginalFilename().toLowerCase() : "";
            if (!name.endsWith(".pdf") && !name.endsWith(".docx")) {
                throw new BadRequestException("INVALID_FILE_TYPE",
                    "Only PDF and DOCX files are accepted");
            }
        } else {
            Set<String> allowed = Set.of(
                "application/pdf",
                "application/x-pdf",
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            );
            if (contentType == null || !allowed.contains(contentType)) {
                throw new BadRequestException("INVALID_FILE_TYPE",
                    "Only PDF and DOCX files are accepted");
            }
        }

        // Fix 1: Path traversal prevention
        String originalFilename = file.getOriginalFilename();
        if (originalFilename == null || originalFilename.isBlank()) {
            throw new BadRequestException("INVALID_FILE", "File must have a name");
        }
        String safeOriginalName = Paths.get(originalFilename).getFileName().toString();
        if (safeOriginalName.contains("..")) {
            throw new BadRequestException("INVALID_FILE", "Invalid file name");
        }

        String lowerFilename = safeOriginalName.toLowerCase();
        if (!lowerFilename.endsWith(".pdf") && !lowerFilename.endsWith(".docx")) {
            throw new BadRequestException("Unsupported file type. Please upload a PDF or DOCX file.");
        }

        String fileType = lowerFilename.endsWith(".pdf") ? "pdf" : "docx";

        // Fix 1: UUID-based stored filename
        String ext = safeOriginalName.contains(".")
            ? safeOriginalName.substring(safeOriginalName.lastIndexOf('.'))
            : "";
        String storedFileName = UUID.randomUUID().toString() + ext;
        // toAbsolutePath() ensures transferTo() resolves correctly regardless of CWD
        Path userDir = Paths.get(storagePath, String.valueOf(userId)).toAbsolutePath();
        Path filePath = userDir.resolve(storedFileName);

        // Fix 4: Parse content FIRST (while input stream is still available)
        String parsedContent;
        try {
            parsedContent = fileParserService.parseResume(file);
        } catch (IOException e) {
            log.error("Failed to parse uploaded file for user {}", userId, e);
            throw new AppException(HttpStatus.INTERNAL_SERVER_ERROR, "FILE_PARSE_ERROR",
                    "Failed to parse uploaded file.");
        }

        // Then save to disk
        try {
            Files.createDirectories(userDir);
            file.transferTo(filePath.toFile());
        } catch (IOException e) {
            log.error("Failed to store uploaded file for user {}", userId, e);
            throw new AppException(HttpStatus.INTERNAL_SERVER_ERROR, "FILE_STORAGE_ERROR",
                    "Failed to store uploaded file.");
        }

        // Fix 12: Store relative path in DB, not absolute
        String relativePath = userId + "/" + storedFileName;

        Resume resume = Resume.builder()
                .userId(userId)
                .originalFilename(safeOriginalName)
                .storedFilePath(relativePath)
                .fileType(fileType)
                .parsedContent(parsedContent)
                .isTuned(false)
                .build();

        Resume saved = resumeRepository.save(resume);
        log.debug("Uploaded resume {} for user {}", saved.getId(), userId);

        return toResponse(saved);
    }

    @Override
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public ResumeResponse tune(Long resumeId, TuneResumeRequest request, Long userId) {
        Resume resume = resumeRepository.findByIdAndUserId(resumeId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Resume", resumeId));

        if (request.getApplicationId() == null) {
            throw new BadRequestException("Application ID is required for resume tuning.");
        }

        Application application = applicationRepository.findByIdAndUserId(request.getApplicationId(), userId)
                .orElseThrow(() -> new ResourceNotFoundException("Application", request.getApplicationId()));

        String systemPrompt = ClaudePromptBuilder.resumeTuningSystem();
        String userPrompt = ClaudePromptBuilder.resumeTuningUser(
                resume.getParsedContent(),
                application.getCompany(),
                application.getRole(),
                application.getJobDescription(),
                request.getAdditionalNotes()
        );

        // Phase 2: Claude call outside transaction scope
        String rawJson = claudeClient.complete(systemPrompt, userPrompt, "resume-tuning");

        ResumeTuneResult tuneResult;
        try {
            tuneResult = objectMapper.readValue(ClaudePromptBuilder.extractJson(rawJson), ResumeTuneResult.class);
        } catch (Exception e) {
            throw new AppException(HttpStatus.BAD_GATEWAY, "AI_PARSE_ERROR",
                    "Could not parse AI resume tuning response. Please try again.");
        }

        // Phase 3: Save (Spring Data auto-transacts)
        Resume tunedResume = Resume.builder()
                .userId(userId)
                .application(application)
                .originalFilename(resume.getOriginalFilename())
                .storedFilePath(resume.getStoredFilePath())
                .fileType(resume.getFileType())
                .parsedContent(resume.getParsedContent())
                .tunedContent(tuneResult.tunedResumeText())
                .isTuned(true)
                .build();

        Resume saved = resumeRepository.save(tunedResume);
        log.debug("Tuned resume {} -> {} for application {}", resumeId, saved.getId(),
                application.getId());

        return toResponse(saved);
    }

    // ── Inner record for JSON parsing ───────────────────────────────────────

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record ResumeTuneResult(
        String tunedResumeText,
        String professionalSummary,
        List<ChangeLogEntry> changesLog,
        List<String> missingSkills,
        List<String> atsKeywordsAdded,
        Integer overallAlignmentScore
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record ChangeLogEntry(
        String section, String original,
        String revised, String reason
    ) {}

    // ── Helpers ─────────────────────────────────────────────────────────────

    private ResumeResponse toResponse(Resume resume) {
        return ResumeResponse.builder()
                .id(String.valueOf(resume.getId()))
                .userId(String.valueOf(resume.getUserId()))
                .applicationId(resume.getApplication() != null
                        ? String.valueOf(resume.getApplication().getId())
                        : null)
                .originalFilename(resume.getOriginalFilename())
                .fileType(resume.getFileType())
                .parsedContent(resume.getParsedContent())
                .tunedContent(resume.getTunedContent())
                .isTuned(resume.getIsTuned())
                .createdAt(resume.getCreatedAt())
                .build();
    }
}
