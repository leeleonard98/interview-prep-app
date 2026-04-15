package com.interviewprep.application.service;

import com.interviewprep.application.dto.ApplicationRequest;
import com.interviewprep.application.dto.ApplicationResponse;
import com.interviewprep.application.dto.StatusPatchRequest;
import com.interviewprep.application.model.Application;
import com.interviewprep.application.model.ApplicationStatus;
import com.interviewprep.application.repository.ApplicationRepository;
import com.interviewprep.common.exception.BadRequestException;
import com.interviewprep.common.exception.ResourceNotFoundException;
import com.interviewprep.question.dto.QuestionResponse;
import com.interviewprep.question.model.Question;
import com.interviewprep.question.repository.QuestionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ApplicationServiceImpl implements ApplicationService {

    private final ApplicationRepository applicationRepository;
    private final QuestionRepository questionRepository;

    @Override
    public List<ApplicationResponse> findAll(Long userId) {
        return applicationRepository.findAllByUserId(userId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public List<ApplicationResponse> findAllByStatus(Long userId, String status) {
        ApplicationStatus applicationStatus;
        try {
            applicationStatus = ApplicationStatus.valueOf(status.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid application status: " + status);
        }
        return applicationRepository.findAllByUserIdAndStatus(userId, applicationStatus)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public ApplicationResponse findById(Long id, Long userId) {
        Application application = applicationRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Application", id));
        return toResponse(application);
    }

    @Override
    @Transactional
    public ApplicationResponse create(ApplicationRequest request, Long userId) {
        Application application = Application.builder()
                .userId(userId)
                .company(request.getCompany())
                .role(request.getRole())
                .status(request.getStatus())
                .dateApplied(request.getDateApplied())
                .notes(request.getNotes())
                .jobDescription(request.getJobDescription())
                .build();

        Application saved = applicationRepository.save(application);
        return toResponse(saved);
    }

    @Override
    @Transactional
    public ApplicationResponse update(Long id, ApplicationRequest request, Long userId) {
        Application application = applicationRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Application", id));

        application.setCompany(request.getCompany());
        application.setRole(request.getRole());
        application.setStatus(request.getStatus());
        application.setDateApplied(request.getDateApplied());
        application.setNotes(request.getNotes());
        application.setJobDescription(request.getJobDescription());

        Application saved = applicationRepository.save(application);
        return toResponse(saved);
    }

    @Override
    @Transactional
    public ApplicationResponse patchStatus(Long id, StatusPatchRequest request, Long userId) {
        Application application = applicationRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Application", id));

        if (request.getStatus() != null) {
            application.setStatus(request.getStatus());
        }
        if (request.getRoundsReached() != null) {
            application.setRoundsReached(request.getRoundsReached());
        }

        Application saved = applicationRepository.save(application);
        return toResponse(saved);
    }

    @Override
    @Transactional
    public void delete(Long id, Long userId) {
        if (!applicationRepository.existsByIdAndUserId(id, userId)) {
            throw new ResourceNotFoundException("Application", id);
        }
        applicationRepository.deleteByIdAndUserId(id, userId);
    }

    @Override
    public List<QuestionResponse> findQuestions(Long applicationId, Long userId) {
        // Verify the application exists and belongs to the user
        if (!applicationRepository.existsByIdAndUserId(applicationId, userId)) {
            throw new ResourceNotFoundException("Application", applicationId);
        }

        return questionRepository.findAllByUserIdAndApplicationId(userId, applicationId)
                .stream()
                .map(this::toQuestionResponse)
                .toList();
    }

    // ---- Mappers ----

    private ApplicationResponse toResponse(Application application) {
        return ApplicationResponse.builder()
                .id(String.valueOf(application.getId()))
                .company(application.getCompany())
                .role(application.getRole())
                .status(application.getStatus().name())
                .roundsReached(application.getRoundsReached())
                .dateApplied(application.getDateApplied())
                .notes(application.getNotes())
                .jobDescription(application.getJobDescription())
                .createdAt(application.getCreatedAt())
                .updatedAt(application.getUpdatedAt())
                .build();
    }

    private QuestionResponse toQuestionResponse(Question question) {
        return QuestionResponse.builder()
                .id(String.valueOf(question.getId()))
                .company(question.getCompany())
                .applicationId(question.getApplication() != null
                        ? String.valueOf(question.getApplication().getId())
                        : null)
                .questionText(question.getQuestionText())
                .answerText(question.getAnswerText())
                .difficulty(question.getDifficulty() != null ? question.getDifficulty().name() : null)
                .category(question.getCategory())
                .source(question.getSource().name())
                .isPublic(question.getIsPublic())
                .createdAt(question.getCreatedAt())
                .build();
    }
}
