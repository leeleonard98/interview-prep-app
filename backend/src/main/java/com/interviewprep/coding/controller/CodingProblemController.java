package com.interviewprep.coding.controller;

import com.interviewprep.coding.dto.CodingProblemRequest;
import com.interviewprep.coding.dto.CodingProblemResponse;
import com.interviewprep.coding.service.CodingProblemService;
import com.interviewprep.common.response.ApiResponse;
import com.interviewprep.common.util.UserContextHolder;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/coding/problems")
@Validated
@RequiredArgsConstructor
public class CodingProblemController {

    private final CodingProblemService codingProblemService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<CodingProblemResponse>>> list(
            @RequestParam(required = false) String difficulty,
            @RequestParam(required = false) String tag) {
        Long userId = UserContextHolder.getUserId();
        List<CodingProblemResponse> results = codingProblemService.listProblems(userId, difficulty, tag);
        return ResponseEntity.ok(ApiResponse.success(results));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<CodingProblemResponse>> getById(@PathVariable Long id) {
        Long userId = UserContextHolder.getUserId();
        CodingProblemResponse response = codingProblemService.getProblem(id, userId);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<CodingProblemResponse>> create(
            @Valid @RequestBody CodingProblemRequest request) {
        Long userId = UserContextHolder.getUserId();
        CodingProblemResponse created = codingProblemService.createProblem(request, userId);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(created));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<CodingProblemResponse>> update(
            @PathVariable Long id,
            @Valid @RequestBody CodingProblemRequest request) {
        Long userId = UserContextHolder.getUserId();
        CodingProblemResponse updated = codingProblemService.updateProblem(id, request, userId);
        return ResponseEntity.ok(ApiResponse.success(updated));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        Long userId = UserContextHolder.getUserId();
        codingProblemService.deleteProblem(id, userId);
        return ResponseEntity.noContent().build();
    }
}
