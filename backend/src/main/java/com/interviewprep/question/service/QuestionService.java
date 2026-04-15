package com.interviewprep.question.service;

import com.interviewprep.question.dto.GenerateQuestionsRequest;
import com.interviewprep.question.dto.GradeAnswerRequest;
import com.interviewprep.question.dto.GradeAnswerResponse;
import com.interviewprep.question.dto.QuestionRequest;
import com.interviewprep.question.dto.QuestionResponse;

import java.util.List;

public interface QuestionService {

    List<QuestionResponse> findAll(Long userId, String company, String category, String difficulty);

    QuestionResponse findById(Long id, Long userId);

    QuestionResponse create(QuestionRequest request, Long userId);

    QuestionResponse update(Long id, QuestionRequest request, Long userId);

    void delete(Long id, Long userId);

    List<QuestionResponse> getPracticeSet(Long userId, String category, String difficulty, int count);

    /**
     * AI-powered question generation. Stub until Claude client is integrated.
     */
    List<QuestionResponse> generateQuestions(GenerateQuestionsRequest request, Long userId);

    /**
     * AI-powered answer grading. Stub until Claude client is integrated.
     */
    GradeAnswerResponse gradeAnswer(Long questionId, GradeAnswerRequest request, Long userId);
}
