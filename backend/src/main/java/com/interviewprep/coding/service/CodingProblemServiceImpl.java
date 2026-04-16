package com.interviewprep.coding.service;

import com.interviewprep.coding.dto.CodingProblemRequest;
import com.interviewprep.coding.dto.CodingProblemResponse;
import com.interviewprep.coding.model.CodingDifficulty;
import com.interviewprep.coding.model.CodingProblem;
import com.interviewprep.coding.repository.CodingProblemRepository;
import com.interviewprep.common.exception.BadRequestException;
import com.interviewprep.common.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.List;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CodingProblemServiceImpl implements CodingProblemService {

    private final CodingProblemRepository codingProblemRepository;

    @Override
    public List<CodingProblemResponse> listProblems(Long userId, String difficulty, String tag) {
        boolean hasDifficulty = difficulty != null && !difficulty.isBlank();
        boolean hasTag = tag != null && !tag.isBlank();

        List<CodingProblem> problems;

        if (hasDifficulty && !hasTag) {
            CodingDifficulty diff = parseDifficulty(difficulty);
            problems = codingProblemRepository.findAllByUserIdAndDifficultyOrderByCreatedAtDesc(userId, diff);
        } else {
            problems = codingProblemRepository.findAllByUserIdOrderByCreatedAtDesc(userId);
        }

        Stream<CodingProblem> stream = problems.stream();

        if (hasDifficulty && hasTag) {
            CodingDifficulty diff = parseDifficulty(difficulty);
            stream = stream.filter(p -> p.getDifficulty() == diff);
        }

        if (hasTag) {
            String lowerTag = tag.toLowerCase();
            stream = stream.filter(p ->
                    p.getTags() != null && Arrays.stream(p.getTags())
                            .anyMatch(t -> t.toLowerCase().contains(lowerTag)));
        }

        return stream.map(this::toResponse).toList();
    }

    @Override
    public CodingProblemResponse getProblem(Long id, Long userId) {
        CodingProblem problem = codingProblemRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("CodingProblem", id));
        return toResponse(problem);
    }

    @Override
    @Transactional
    public CodingProblemResponse createProblem(CodingProblemRequest request, Long userId) {
        CodingProblem problem = CodingProblem.builder()
                .userId(userId)
                .title(request.getTitle())
                .description(request.getDescription())
                .difficulty(request.getDifficulty())
                .tags(request.getTags() != null ? request.getTags() : new String[0])
                .constraintsText(request.getConstraintsText())
                .examples(request.getExamples() != null ? request.getExamples() : List.of())
                .companies(request.getCompanies() != null ? request.getCompanies() : new String[0])
                .source(request.getSource() != null ? request.getSource() : com.interviewprep.coding.model.ProblemSource.CUSTOM)
                .leetcodeSlug(request.getLeetcodeSlug())
                .build();

        CodingProblem saved = codingProblemRepository.save(problem);
        return toResponse(saved);
    }

    @Override
    @Transactional
    public CodingProblemResponse updateProblem(Long id, CodingProblemRequest request, Long userId) {
        CodingProblem problem = codingProblemRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("CodingProblem", id));

        problem.setTitle(request.getTitle());
        problem.setDescription(request.getDescription());
        problem.setDifficulty(request.getDifficulty());
        problem.setTags(request.getTags() != null ? request.getTags() : new String[0]);
        problem.setConstraintsText(request.getConstraintsText());
        problem.setExamples(request.getExamples() != null ? request.getExamples() : List.of());
        problem.setCompanies(request.getCompanies() != null ? request.getCompanies() : new String[0]);
        if (request.getSource() != null) {
            problem.setSource(request.getSource());
        }
        problem.setLeetcodeSlug(request.getLeetcodeSlug());

        CodingProblem saved = codingProblemRepository.save(problem);
        return toResponse(saved);
    }

    @Override
    @Transactional
    public void deleteProblem(Long id, Long userId) {
        if (!codingProblemRepository.existsByIdAndUserId(id, userId)) {
            throw new ResourceNotFoundException("CodingProblem", id);
        }
        codingProblemRepository.deleteByIdAndUserId(id, userId);
    }

    // ── Helpers ─────────────────────────────────────────────────────────────

    private CodingDifficulty parseDifficulty(String difficulty) {
        try {
            return CodingDifficulty.valueOf(difficulty.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid difficulty: " + difficulty
                    + ". Allowed values: EASY, MEDIUM, HARD");
        }
    }

    private CodingProblemResponse toResponse(CodingProblem problem) {
        return CodingProblemResponse.builder()
                .id(String.valueOf(problem.getId()))
                .title(problem.getTitle())
                .description(problem.getDescription())
                .difficulty(problem.getDifficulty())
                .tags(problem.getTags())
                .constraintsText(problem.getConstraintsText())
                .examples(problem.getExamples())
                .companies(problem.getCompanies())
                .source(problem.getSource())
                .leetcodeSlug(problem.getLeetcodeSlug())
                .createdAt(problem.getCreatedAt())
                .updatedAt(problem.getUpdatedAt())
                .build();
    }
}
