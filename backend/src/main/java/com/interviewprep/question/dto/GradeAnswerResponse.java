package com.interviewprep.question.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

/**
 * Response shape for AI-powered answer grading.
 * <p>
 * Designed to be directly deserializable from Claude's JSON output.
 * The controller may enrich it with {@code questionId} before returning.
 * </p>
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties(ignoreUnknown = true)
public class GradeAnswerResponse {

    private Long questionId;
    private int score;
    private String verdict;
    private List<String> strengths;
    private List<String> improvements;
    private ModelAnswer modelAnswer;
    private StarBreakdown starBreakdown;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class ModelAnswer {
        private List<String> keyPoints;
        private String exampleOpening;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class StarBreakdown {
        private String situation;
        private String task;
        private String action;
        private String result;
    }
}
