package com.interviewprep.question.controller;

import com.interviewprep.common.response.ApiResponse;
import com.interviewprep.common.util.UserContextHolder;
import com.interviewprep.question.dto.GenerateQuestionsRequest;
import com.interviewprep.question.dto.GradeAnswerRequest;
import com.interviewprep.question.dto.GradeAnswerResponse;
import com.interviewprep.question.dto.QuestionRequest;
import com.interviewprep.question.dto.QuestionResponse;
import com.interviewprep.question.service.QuestionService;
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
@RequestMapping("/api/v1/questions")
@Validated
@RequiredArgsConstructor
public class QuestionController {

    private final QuestionService questionService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<QuestionResponse>>> findAll(
            @RequestParam(required = false) String company,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String difficulty) {
        Long userId = UserContextHolder.getUserId();
        List<QuestionResponse> results = questionService.findAll(userId, company, category, difficulty);
        return ResponseEntity.ok(ApiResponse.success(results));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<QuestionResponse>> create(
            @Valid @RequestBody QuestionRequest request) {
        Long userId = UserContextHolder.getUserId();
        QuestionResponse created = questionService.create(request, userId);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(created));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<QuestionResponse>> findById(@PathVariable Long id) {
        Long userId = UserContextHolder.getUserId();
        QuestionResponse response = questionService.findById(id, userId);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<QuestionResponse>> update(
            @PathVariable Long id,
            @Valid @RequestBody QuestionRequest request) {
        Long userId = UserContextHolder.getUserId();
        QuestionResponse updated = questionService.update(id, request, userId);
        return ResponseEntity.ok(ApiResponse.success(updated));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        Long userId = UserContextHolder.getUserId();
        questionService.delete(id, userId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/practice")
    public ResponseEntity<ApiResponse<List<QuestionResponse>>> getPracticeSet(
            @RequestParam(defaultValue = "5") int count,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String difficulty) {
        Long userId = UserContextHolder.getUserId();
        List<QuestionResponse> results = questionService.getPracticeSet(userId, category, difficulty, count);
        return ResponseEntity.ok(ApiResponse.success(results));
    }

    @PostMapping("/generate")
    public ResponseEntity<ApiResponse<List<QuestionResponse>>> generateQuestions(
            @Valid @RequestBody GenerateQuestionsRequest request) {
        Long userId = UserContextHolder.getUserId();
        List<QuestionResponse> generated = questionService.generateQuestions(request, userId);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(generated));
    }

    @PostMapping("/{id}/grade")
    public ResponseEntity<ApiResponse<GradeAnswerResponse>> gradeAnswer(
            @PathVariable Long id,
            @Valid @RequestBody GradeAnswerRequest request) {
        Long userId = UserContextHolder.getUserId();
        GradeAnswerResponse result = questionService.gradeAnswer(id, request, userId);
        return ResponseEntity.ok(ApiResponse.success(result));
    }
}
