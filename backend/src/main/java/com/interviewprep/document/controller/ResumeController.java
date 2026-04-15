package com.interviewprep.document.controller;

import com.interviewprep.common.response.ApiResponse;
import com.interviewprep.common.util.UserContextHolder;
import com.interviewprep.document.dto.ResumeResponse;
import com.interviewprep.document.dto.TuneResumeRequest;
import com.interviewprep.document.service.ResumeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/v1/resumes")
@Validated
@RequiredArgsConstructor
public class ResumeController {

    private final ResumeService resumeService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<ResumeResponse>>> findAll() {
        Long userId = UserContextHolder.getUserId();
        List<ResumeResponse> results = resumeService.findAll(userId);
        return ResponseEntity.ok(ApiResponse.success(results));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ResumeResponse>> findById(@PathVariable Long id) {
        Long userId = UserContextHolder.getUserId();
        ResumeResponse response = resumeService.findById(id, userId);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        Long userId = UserContextHolder.getUserId();
        resumeService.delete(id, userId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/upload")
    public ResponseEntity<ApiResponse<ResumeResponse>> upload(
            @RequestParam("file") MultipartFile file) {
        Long userId = UserContextHolder.getUserId();
        ResumeResponse response = resumeService.upload(file, userId);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(response));
    }

    @PostMapping("/{id}/tune")
    public ResponseEntity<ApiResponse<ResumeResponse>> tune(
            @PathVariable Long id,
            @Valid @RequestBody TuneResumeRequest request) {
        Long userId = UserContextHolder.getUserId();
        ResumeResponse response = resumeService.tune(id, request, userId);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(response));
    }
}
