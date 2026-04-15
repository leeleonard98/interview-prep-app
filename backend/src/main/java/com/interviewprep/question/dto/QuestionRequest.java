package com.interviewprep.question.dto;

import com.interviewprep.question.model.QuestionDifficulty;
import com.interviewprep.question.model.QuestionSource;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Request body for creating or updating a question.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class QuestionRequest {

    @NotBlank(message = "Company name is required")
    @Size(max = 255)
    private String company;

    private String applicationId;

    @NotBlank(message = "Question text is required")
    private String questionText;

    private String answerText;

    private QuestionDifficulty difficulty;

    @Size(max = 255)
    private String category;

    // defaults to USER_SUBMITTED in service if null
    private QuestionSource source;
}
