package com.interviewprep.document.controller;

import com.interviewprep.common.response.ApiResponse;
import com.interviewprep.common.util.UserContextHolder;
import com.interviewprep.document.dto.CoverLetterResponse;
import com.interviewprep.document.dto.GenerateCoverLetterRequest;
import com.interviewprep.document.service.CoverLetterService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;

@RestController
@Validated
@RequiredArgsConstructor
public class CoverLetterController {

    private final CoverLetterService coverLetterService;

    @GetMapping("/api/v1/cover-letters")
    public ResponseEntity<ApiResponse<List<CoverLetterResponse>>> findAll() {
        Long userId = UserContextHolder.getUserId();
        List<CoverLetterResponse> results = coverLetterService.findAll(userId);
        return ResponseEntity.ok(ApiResponse.success(results));
    }

    @GetMapping("/api/v1/cover-letters/{id}")
    public ResponseEntity<ApiResponse<CoverLetterResponse>> findById(@PathVariable Long id) {
        Long userId = UserContextHolder.getUserId();
        CoverLetterResponse response = coverLetterService.findById(id, userId);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @DeleteMapping("/api/v1/cover-letters/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        Long userId = UserContextHolder.getUserId();
        coverLetterService.delete(id, userId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/api/v1/applications/{applicationId}/cover-letters/generate")
    public ResponseEntity<ApiResponse<CoverLetterResponse>> generate(
            @PathVariable Long applicationId,
            @Valid @RequestBody GenerateCoverLetterRequest request) {
        Long userId = UserContextHolder.getUserId();
        CoverLetterResponse result = coverLetterService.generate(applicationId, request, userId);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(result));
    }

    @GetMapping(value = "/api/v1/applications/{applicationId}/cover-letters/stream",
                produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamCoverLetter(
            @PathVariable Long applicationId,
            @RequestParam(required = false) String tone,
            @RequestParam(defaultValue = "false") boolean forceFresh) {
        SseEmitter emitter = new SseEmitter(60_000L);
        Long userId = UserContextHolder.getUserId();

        GenerateCoverLetterRequest request = new GenerateCoverLetterRequest();
        request.setTone(tone != null ? tone : "Professional");
        request.setForceFresh(forceFresh);

        // Run async so we don't block the request thread
        // Fix 3: Propagate UserContextHolder ThreadLocal to child thread
        Thread thread = new Thread(() -> {
            UserContextHolder.setUserId(userId);
            try {
                coverLetterService.streamGenerate(
                    applicationId, request, userId, emitter);
            } finally {
                UserContextHolder.clear();
            }
        });
        thread.setDaemon(true);
        thread.start();

        return emitter;
    }
}
