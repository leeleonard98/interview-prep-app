package com.interviewprep.question.service;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.interviewprep.ai.ClaudeClient;
import com.interviewprep.ai.ClaudePromptBuilder;
import com.interviewprep.application.model.Application;
import com.interviewprep.application.repository.ApplicationRepository;
import com.interviewprep.common.exception.AppException;
import com.interviewprep.common.exception.BadRequestException;
import com.interviewprep.common.exception.ResourceNotFoundException;
import com.interviewprep.question.dto.GenerateQuestionsRequest;
import com.interviewprep.question.dto.GradeAnswerRequest;
import com.interviewprep.question.dto.GradeAnswerResponse;
import com.interviewprep.question.dto.QuestionRequest;
import com.interviewprep.question.dto.QuestionResponse;
import com.interviewprep.question.model.Question;
import com.interviewprep.question.model.QuestionDifficulty;
import com.interviewprep.question.model.QuestionSource;
import com.interviewprep.question.repository.QuestionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class QuestionServiceImpl implements QuestionService {

    private final QuestionRepository questionRepository;
    private final ApplicationRepository applicationRepository;
    private final ClaudeClient claudeClient;
    private final ObjectMapper objectMapper;

    @Override
    public List<QuestionResponse> findAll(Long userId, String company, String category, String difficulty) {
        boolean hasCompany = company != null && !company.isBlank();
        boolean hasCategory = category != null && !category.isBlank();
        boolean hasDifficulty = difficulty != null && !difficulty.isBlank();

        if (hasCompany && !hasCategory && !hasDifficulty) {
            return questionRepository.findAllByUserIdAndCompanyIgnoreCase(userId, company)
                    .stream().map(this::toResponse).toList();
        }
        if (hasCategory && !hasCompany && !hasDifficulty) {
            return questionRepository.findAllByUserIdAndCategory(userId, category)
                    .stream().map(this::toResponse).toList();
        }

        Stream<Question> stream = questionRepository.findAllByUserId(userId).stream();

        if (hasCompany) {
            stream = stream.filter(q -> company.equalsIgnoreCase(q.getCompany()));
        }
        if (hasCategory) {
            stream = stream.filter(q -> category.equals(q.getCategory()));
        }
        if (hasDifficulty) {
            String upperDifficulty = difficulty.toUpperCase();
            stream = stream.filter(q -> q.getDifficulty() != null
                    && upperDifficulty.equals(q.getDifficulty().name()));
        }

        return stream.map(this::toResponse).toList();
    }

    @Override
    public QuestionResponse findById(Long id, Long userId) {
        Question question = questionRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Question", id));
        return toResponse(question);
    }

    @Override
    @Transactional
    public QuestionResponse create(QuestionRequest request, Long userId) {
        Application application = resolveApplication(request.getApplicationId(), userId);

        Question question = Question.builder()
                .userId(userId)
                .application(application)
                .company(request.getCompany())
                .questionText(request.getQuestionText())
                .answerText(request.getAnswerText())
                .difficulty(request.getDifficulty())
                .category(request.getCategory())
                .source(request.getSource() != null ? request.getSource() : QuestionSource.USER_SUBMITTED)
                .isPublic(false)
                .build();

        Question saved = questionRepository.save(question);
        return toResponse(saved);
    }

    @Override
    @Transactional
    public QuestionResponse update(Long id, QuestionRequest request, Long userId) {
        Question question = questionRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Question", id));

        Application application = resolveApplication(request.getApplicationId(), userId);

        question.setApplication(application);
        question.setCompany(request.getCompany());
        question.setQuestionText(request.getQuestionText());
        question.setAnswerText(request.getAnswerText());
        question.setDifficulty(request.getDifficulty());
        question.setCategory(request.getCategory());
        if (request.getSource() != null) {
            question.setSource(request.getSource());
        }

        Question saved = questionRepository.save(question);
        return toResponse(saved);
    }

    @Override
    @Transactional
    public void delete(Long id, Long userId) {
        if (!questionRepository.existsByIdAndUserId(id, userId)) {
            throw new ResourceNotFoundException("Question", id);
        }
        questionRepository.deleteByIdAndUserId(id, userId);
    }

    @Override
    public List<QuestionResponse> getPracticeSet(Long userId, String category, String difficulty, int count) {
        return questionRepository.findRandomByFilters(userId, category, difficulty, PageRequest.of(0, count))
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public List<QuestionResponse> generateQuestions(GenerateQuestionsRequest request, Long userId) {
        // Fetch existing questions to avoid duplicates
        List<String> existing = questionRepository
            .findAllByUserIdAndCompanyIgnoreCase(userId, request.getCompany())
            .stream().map(Question::getQuestionText).toList();

        String systemPrompt = ClaudePromptBuilder.questionGenerationSystem();
        String userPrompt = ClaudePromptBuilder.questionGenerationUser(
            request.getCompany(), request.getCategory(),
            request.getCount(), request.getSeniorityLevel(), existing);

        String rawJson = claudeClient.complete(systemPrompt, userPrompt, "question-generation");

        List<Question> saved;
        try {
            var type = objectMapper.getTypeFactory()
                .constructCollectionType(List.class, GeneratedQuestionItem.class);
            List<GeneratedQuestionItem> items = objectMapper.readValue(ClaudePromptBuilder.extractJson(rawJson), type);

            Application app = request.getApplicationId() != null
                ? applicationRepository.findByIdAndUserId(
                    Long.parseLong(request.getApplicationId()), userId).orElse(null)
                : null;

            saved = items.stream().map(item -> {
                Question q = new Question();
                q.setUserId(userId);
                q.setCompany(request.getCompany());
                q.setQuestionText(item.questionText());
                q.setAnswerText(item.answerText());
                q.setCategory(request.getCategory());
                q.setSource(QuestionSource.AI_GENERATED);
                q.setIsPublic(false);
                q.setApplication(app);
                try {
                    q.setDifficulty(QuestionDifficulty.valueOf(
                        item.difficulty() != null ? item.difficulty().toUpperCase() : "MEDIUM"));
                } catch (IllegalArgumentException e) {
                    q.setDifficulty(QuestionDifficulty.MEDIUM);
                }
                return q;
            }).collect(Collectors.toList());

            saved = questionRepository.saveAll(saved);
        } catch (AppException e) {
            throw e;
        } catch (Exception e) {
            throw new AppException(HttpStatus.BAD_GATEWAY, "AI_PARSE_ERROR",
                "Could not parse AI-generated questions. Please try again.");
        }
        return saved.stream().map(this::toResponse).toList();
    }

    @Override
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public GradeAnswerResponse gradeAnswer(Long questionId, GradeAnswerRequest request, Long userId) {
        Question question = questionRepository.findByIdAndUserId(questionId, userId)
            .orElseThrow(() -> new ResourceNotFoundException("Question", questionId));

        String systemPrompt = ClaudePromptBuilder.answerGradingSystem();
        String userPrompt = ClaudePromptBuilder.answerGradingUser(
            question.getQuestionText(),
            question.getCategory(),
            question.getCompany(),
            "",
            request.getUserAnswer());

        String rawJson = claudeClient.complete(systemPrompt, userPrompt, "answer-grading");

        try {
            GradeAnswerResponse response = objectMapper.readValue(ClaudePromptBuilder.extractJson(rawJson), GradeAnswerResponse.class);
            response.setQuestionId(questionId);
            return response;
        } catch (AppException e) {
            throw e;
        } catch (Exception e) {
            throw new AppException(HttpStatus.BAD_GATEWAY, "AI_PARSE_ERROR",
                "Could not parse AI grading response. Please try again.");
        }
    }

    // ── Inner record for JSON parsing ───────────────────────────────────────

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record GeneratedQuestionItem(
        String questionText, String answerText,
        String difficulty, String category) {}

    // ── Helpers ─────────────────────────────────────────────────────────────

    private Application resolveApplication(String applicationId, Long userId) {
        if (applicationId == null || applicationId.isBlank()) {
            return null;
        }
        Long appId;
        try {
            appId = Long.parseLong(applicationId);
        } catch (NumberFormatException e) {
            throw new BadRequestException("Invalid application ID: " + applicationId);
        }
        return applicationRepository.findByIdAndUserId(appId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Application", appId));
    }

    private QuestionResponse toResponse(Question question) {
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
