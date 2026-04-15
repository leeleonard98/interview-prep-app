package com.interviewprep.question.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Request body for AI-powered answer grading.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class GradeAnswerRequest {

    @NotBlank(message = "User answer is required")
    private String userAnswer;
}
