package com.interviewprep.coding.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.interviewprep.coding.dto.CodeHintRequest;
import com.interviewprep.coding.dto.CodeHintResponse;
import com.interviewprep.coding.dto.CodeReviewRequest;
import com.interviewprep.coding.dto.CodeReviewResponse;
import com.interviewprep.coding.dto.CodeRunRequest;
import com.interviewprep.coding.dto.CodeRunResponse;
import com.interviewprep.coding.model.CodeSubmission;
import com.interviewprep.coding.model.SubmissionType;
import com.interviewprep.coding.repository.CodeSubmissionRepository;
import com.interviewprep.coding.service.CodeAiService;
import com.interviewprep.coding.service.CodeExecutionService;
import com.interviewprep.common.response.ApiResponse;
import com.interviewprep.common.util.UserContextHolder;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/code")
@Validated
@RequiredArgsConstructor
@Slf4j
public class CodeController {

    private final CodeExecutionService codeExecutionService;
    private final CodeAiService codeAiService;
    private final CodeSubmissionRepository submissionRepository;
    private final ObjectMapper objectMapper;

    @PostMapping("/run")
    public ResponseEntity<ApiResponse<CodeRunResponse>> runCode(
            @Valid @RequestBody CodeRunRequest request) {
        Long userId = UserContextHolder.getUserId();
        CodeRunResponse result = codeExecutionService.execute(request, userId);

        // Persist the submission record (best-effort; never fail the response)
        try {
            CodeSubmission submission = CodeSubmission.builder()
                    .userId(userId)
                    .problemId(request.getProblemId())
                    .language(request.getLanguage())
                    .code(request.getCode())
                    .submissionType(SubmissionType.RUN)
                    .stdout(result.getStdout())
                    .stderr(result.getStderr())
                    .exitCode(result.getExitCode())
                    .executionMs(result.getExecutionMs() != null ? result.getExecutionMs().intValue() : null)
                    .timedOut(result.isTimedOut())
                    .build();
            submissionRepository.save(submission);
        } catch (Exception e) {
            log.warn("Failed to save run submission for user={}: {}", userId, e.getMessage());
        }

        return ResponseEntity.ok(ApiResponse.success(result));
    }

    @PostMapping("/review")
    public ResponseEntity<ApiResponse<CodeReviewResponse>> reviewCode(
            @Valid @RequestBody CodeReviewRequest request) {
        Long userId = UserContextHolder.getUserId();
        CodeReviewResponse result = codeAiService.reviewCode(request, userId);

        // Persist the submission record (best-effort)
        try {
            String aiResponseJson = objectMapper.writeValueAsString(result);
            CodeSubmission submission = CodeSubmission.builder()
                    .userId(userId)
                    .problemId(request.getProblemId())
                    .language(request.getLanguage())
                    .code(request.getCode())
                    .submissionType(SubmissionType.REVIEW)
                    .aiResponse(aiResponseJson)
                    .build();
            submissionRepository.save(submission);
        } catch (Exception e) {
            log.warn("Failed to save review submission for user={}: {}", userId, e.getMessage());
        }

        return ResponseEntity.ok(ApiResponse.success(result));
    }

    @PostMapping("/hint")
    public ResponseEntity<ApiResponse<CodeHintResponse>> getHint(
            @Valid @RequestBody CodeHintRequest request) {
        Long userId = UserContextHolder.getUserId();
        CodeHintResponse result = codeAiService.getHint(request, userId);
        return ResponseEntity.ok(ApiResponse.success(result));
    }
}
