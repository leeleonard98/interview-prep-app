package com.interviewprep.coding.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.interviewprep.ai.ClaudeClient;
import com.interviewprep.ai.ClaudePromptBuilder;
import com.interviewprep.coding.dto.CodeHintRequest;
import com.interviewprep.coding.dto.CodeHintResponse;
import com.interviewprep.coding.dto.CodeReviewRequest;
import com.interviewprep.coding.dto.CodeReviewResponse;
import com.interviewprep.coding.model.CodingProblem;
import com.interviewprep.coding.repository.CodingProblemRepository;
import com.interviewprep.common.exception.AppException;
import com.interviewprep.common.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
@RequiredArgsConstructor
public class CodeAiServiceImpl implements CodeAiService {

    private static final String PASTED_TITLE = "Pasted Problem";

    private final ClaudeClient claudeClient;
    private final CodingProblemRepository problemRepository;
    private final ObjectMapper objectMapper;

    @Override
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public CodeReviewResponse reviewCode(CodeReviewRequest request, Long userId) {
        String title;
        String description;
        String constraintsText;

        if (request.getProblemId() != null) {
            CodingProblem problem = problemRepository.findByIdAndUserId(request.getProblemId(), userId)
                .orElseThrow(() -> new ResourceNotFoundException("CodingProblem", request.getProblemId()));
            title = problem.getTitle();
            description = problem.getDescription();
            constraintsText = problem.getConstraintsText();
        } else if (StringUtils.hasText(request.getProblemStatement())) {
            title = PASTED_TITLE;
            description = request.getProblemStatement();
            constraintsText = null;
        } else {
            throw new AppException(HttpStatus.BAD_REQUEST, "MISSING_PROBLEM",
                "Either problemId or problemStatement must be provided");
        }

        String rawJson = claudeClient.complete(
            ClaudePromptBuilder.codeReviewSystem(),
            ClaudePromptBuilder.codeReviewUser(
                title,
                description,
                constraintsText,
                request.getLanguage(),
                request.getCode(),
                request.getUserNotes()
            ),
            "code-review"
        );

        try {
            return objectMapper.readValue(ClaudePromptBuilder.extractJson(rawJson), CodeReviewResponse.class);
        } catch (AppException e) {
            throw e;
        } catch (Exception e) {
            throw new AppException(HttpStatus.BAD_GATEWAY, "AI_PARSE_ERROR",
                "Failed to parse AI code review response");
        }
    }

    @Override
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public CodeHintResponse getHint(CodeHintRequest request, Long userId) {
        String title;
        String description;
        String constraintsText;

        if (request.getProblemId() != null) {
            CodingProblem problem = problemRepository.findByIdAndUserId(request.getProblemId(), userId)
                .orElseThrow(() -> new ResourceNotFoundException("CodingProblem", request.getProblemId()));
            title = problem.getTitle();
            description = problem.getDescription();
            constraintsText = problem.getConstraintsText();
        } else if (StringUtils.hasText(request.getProblemStatement())) {
            title = PASTED_TITLE;
            description = request.getProblemStatement();
            constraintsText = null;
        } else {
            throw new AppException(HttpStatus.BAD_REQUEST, "MISSING_PROBLEM",
                "Either problemId or problemStatement must be provided");
        }

        String rawJson = claudeClient.complete(
            ClaudePromptBuilder.codeHintSystem(),
            ClaudePromptBuilder.codeHintUser(
                title,
                description,
                constraintsText,
                request.getLanguage(),
                request.getCode()
            ),
            "code-hint"
        );

        try {
            return objectMapper.readValue(ClaudePromptBuilder.extractJson(rawJson), CodeHintResponse.class);
        } catch (AppException e) {
            throw e;
        } catch (Exception e) {
            throw new AppException(HttpStatus.BAD_GATEWAY, "AI_PARSE_ERROR",
                "Failed to parse AI hint response");
        }
    }
}
