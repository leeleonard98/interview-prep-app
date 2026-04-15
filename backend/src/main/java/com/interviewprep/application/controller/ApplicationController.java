package com.interviewprep.application.controller;

import com.interviewprep.application.dto.ApplicationRequest;
import com.interviewprep.application.dto.ApplicationResponse;
import com.interviewprep.application.dto.StatusPatchRequest;
import com.interviewprep.application.service.ApplicationService;
import com.interviewprep.common.response.ApiResponse;
import com.interviewprep.common.util.UserContextHolder;
import com.interviewprep.question.dto.QuestionResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/applications")
@Validated
@RequiredArgsConstructor
public class ApplicationController {

    private final ApplicationService applicationService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<ApplicationResponse>>> findAll(
            @RequestParam(required = false) String status) {
        Long userId = UserContextHolder.getUserId();
        List<ApplicationResponse> results;
        if (status != null && !status.isBlank()) {
            results = applicationService.findAllByStatus(userId, status);
        } else {
            results = applicationService.findAll(userId);
        }
        return ResponseEntity.ok(ApiResponse.success(results));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ApplicationResponse>> create(
            @Valid @RequestBody ApplicationRequest request) {
        Long userId = UserContextHolder.getUserId();
        ApplicationResponse created = applicationService.create(request, userId);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(created));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ApplicationResponse>> findById(@PathVariable Long id) {
        Long userId = UserContextHolder.getUserId();
        ApplicationResponse response = applicationService.findById(id, userId);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ApplicationResponse>> update(
            @PathVariable Long id,
            @Valid @RequestBody ApplicationRequest request) {
        Long userId = UserContextHolder.getUserId();
        ApplicationResponse updated = applicationService.update(id, request, userId);
        return ResponseEntity.ok(ApiResponse.success(updated));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<ApplicationResponse>> patchStatus(
            @PathVariable Long id,
            @Valid @RequestBody StatusPatchRequest request) {
        Long userId = UserContextHolder.getUserId();
        ApplicationResponse patched = applicationService.patchStatus(id, request, userId);
        return ResponseEntity.ok(ApiResponse.success(patched));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        Long userId = UserContextHolder.getUserId();
        applicationService.delete(id, userId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/questions")
    public ResponseEntity<ApiResponse<List<QuestionResponse>>> findQuestions(@PathVariable Long id) {
        Long userId = UserContextHolder.getUserId();
        List<QuestionResponse> questions = applicationService.findQuestions(id, userId);
        return ResponseEntity.ok(ApiResponse.success(questions));
    }
}
