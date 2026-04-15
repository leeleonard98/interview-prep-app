package com.interviewprep.question.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.OffsetDateTime;

/**
 * Response shape for a question.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class QuestionResponse {

    private String id;
    private String company;
    private String applicationId;
    private String questionText;
    private String answerText;
    private String difficulty;
    private String category;
    private String source;
    private Boolean isPublic;
    private OffsetDateTime createdAt;
}
