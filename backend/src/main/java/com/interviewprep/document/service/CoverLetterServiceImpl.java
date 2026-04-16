package com.interviewprep.document.service;

import com.interviewprep.ai.ClaudeClient;
import com.interviewprep.ai.ClaudePromptBuilder;
import com.interviewprep.application.model.Application;
import com.interviewprep.application.repository.ApplicationRepository;
import com.interviewprep.common.exception.AppException;
import com.interviewprep.common.exception.ResourceNotFoundException;
import com.interviewprep.document.dto.CoverLetterResponse;
import com.interviewprep.document.dto.GenerateCoverLetterRequest;
import com.interviewprep.document.model.CoverLetter;
import com.interviewprep.document.model.Resume;
import com.interviewprep.document.repository.CoverLetterRepository;
import com.interviewprep.document.repository.ResumeRepository;
import com.interviewprep.user.UserProfile;
import com.interviewprep.user.UserProfileRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Lazy;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CoverLetterServiceImpl implements CoverLetterService {

    private static final Logger log = LoggerFactory.getLogger(CoverLetterServiceImpl.class);

    private final CoverLetterRepository coverLetterRepository;
    private final ApplicationRepository applicationRepository;
    private final UserProfileRepository userProfileRepository;
    private final ClaudeClient claudeClient;
    private final ResumeRepository resumeRepository;

    // Fix 2: Self-reference to avoid self-invocation bypassing Spring proxy
    @Lazy
    @Autowired
    private CoverLetterService self;

    @Override
    public List<CoverLetterResponse> findAll(Long userId) {
        return coverLetterRepository.findAllByUserId(userId)
                .stream().map(this::toResponse).toList();
    }

    @Override
    public CoverLetterResponse findById(Long id, Long userId) {
        CoverLetter coverLetter = coverLetterRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("CoverLetter", id));
        return toResponse(coverLetter);
    }

    @Override
    @Transactional
    public void delete(Long id, Long userId) {
        CoverLetter coverLetter = coverLetterRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("CoverLetter", id));
        coverLetterRepository.delete(coverLetter);
    }

    @Override
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public CoverLetterResponse generate(Long applicationId, GenerateCoverLetterRequest request, Long userId) {
        Application application = applicationRepository.findByIdAndUserId(applicationId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Application", applicationId));

        UserProfile profile = userProfileRepository.findByUserId(userId)
                .orElseGet(() -> getOrCreateProfile(userId));

        String resumeContent = null;
        if (request.getResumeId() != null) {
            Optional<Resume> resumeOpt = resumeRepository.findByIdAndUserId(request.getResumeId(), userId);
            if (resumeOpt.isPresent()) {
                resumeContent = resumeOpt.get().getParsedContent();
            } else {
                log.warn("Resume {} not found for user {} — generating cover letter without resume", request.getResumeId(), userId);
            }
        }

        String systemPrompt = ClaudePromptBuilder.coverLetterSystem();
        String userPrompt = ClaudePromptBuilder.coverLetterUser(
                profile.getName(),
                profile.getCurrentRole(),
                profile.getTopSkills(),
                profile.getCareerSummary(),
                application.getCompany(),
                application.getRole(),
                application.getJobDescription(),
                request.getTone() != null ? request.getTone() : profile.getDefaultTone(),
                request.getAdditionalContext(),
                resumeContent
        );

        String content = claudeClient.complete(systemPrompt, userPrompt, "cover-letter");

        long existingCount = coverLetterRepository.countByUserIdAndApplicationId(userId, applicationId);
        String version = "v" + (existingCount + 1);

        CoverLetter coverLetter = CoverLetter.builder()
                .userId(userId)
                .application(application)
                .content(content)
                .jobDescriptionSnapshot(application.getJobDescription())
                .version(version)
                .build();

        CoverLetter saved = coverLetterRepository.save(coverLetter);
        log.debug("Generated cover letter {} for application {}", saved.getId(), applicationId);

        return toResponse(saved);
    }

    @Override
    public void streamGenerate(Long applicationId, GenerateCoverLetterRequest request,
                               Long userId, SseEmitter emitter) {
        try {
            CoverLetterResponse result = self.generate(applicationId, request, userId);
            emitter.send(SseEmitter.event().name("complete").data(result));
            emitter.complete();
        } catch (Exception e) {
            log.error("Error during streaming cover letter generation for application {}",
                    applicationId, e);
            emitter.completeWithError(e);
        }
    }

    // ── Helpers ─────────────────────────────────────────────────────────────

    // Fix 9: Race-condition-safe profile creation
    private UserProfile getOrCreateProfile(Long userId) {
        try {
            UserProfile profile = UserProfile.builder()
                    .userId(userId)
                    .name("Applicant")
                    .defaultTone("PROFESSIONAL")
                    .build();
            return userProfileRepository.save(profile);
        } catch (DataIntegrityViolationException e) {
            // Another request beat us to it — re-fetch
            return userProfileRepository.findByUserId(userId)
                    .orElseThrow(() -> new AppException(HttpStatus.INTERNAL_SERVER_ERROR,
                            "PROFILE_ERROR", "Failed to create or load user profile"));
        }
    }

    private CoverLetterResponse toResponse(CoverLetter coverLetter) {
        return CoverLetterResponse.builder()
                .id(String.valueOf(coverLetter.getId()))
                .userId(String.valueOf(coverLetter.getUserId()))
                .applicationId(String.valueOf(coverLetter.getApplication().getId()))
                .content(coverLetter.getContent())
                .version(coverLetter.getVersion())
                .createdAt(coverLetter.getCreatedAt())
                .build();
    }
}
