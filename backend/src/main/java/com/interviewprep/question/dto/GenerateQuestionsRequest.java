package com.interviewprep.question.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Request body for AI-powered question generation.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GenerateQuestionsRequest {

    @NotBlank(message = "Company name is required")
    private String company;

    private String applicationId;

    @NotBlank(message = "Category is required")
    private String category;

    @Min(1)
    @Max(20)
    @Builder.Default
    private int count = 5;

    private String seniorityLevel;
}
