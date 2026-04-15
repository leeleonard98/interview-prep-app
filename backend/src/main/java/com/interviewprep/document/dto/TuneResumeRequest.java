package com.interviewprep.document.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Request body for AI-powered resume tuning.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class TuneResumeRequest {

    @NotNull
    private Long applicationId;

    @Size(max = 2000)
    private String additionalNotes;
}
