package com.interviewprep.document.dto;

import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Request body for AI-powered cover letter generation.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class GenerateCoverLetterRequest {

    @Size(max = 2000)
    private String additionalContext;

    @Size(max = 50)
    private String tone = "Professional";

    private boolean forceFresh = false;

    private Long resumeId;
}
