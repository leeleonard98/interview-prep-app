package com.interviewprep.application.service;

import com.interviewprep.application.dto.ApplicationRequest;
import com.interviewprep.application.dto.ApplicationResponse;
import com.interviewprep.application.dto.StatusPatchRequest;
import com.interviewprep.question.dto.QuestionResponse;

import java.util.List;

public interface ApplicationService {

    List<ApplicationResponse> findAll(Long userId);

    List<ApplicationResponse> findAllByStatus(Long userId, String status);

    ApplicationResponse findById(Long id, Long userId);

    ApplicationResponse create(ApplicationRequest request, Long userId);

    ApplicationResponse update(Long id, ApplicationRequest request, Long userId);

    ApplicationResponse patchStatus(Long id, StatusPatchRequest request, Long userId);

    void delete(Long id, Long userId);

    List<QuestionResponse> findQuestions(Long applicationId, Long userId);
}
