package com.interviewprep.application.dto;

import com.interviewprep.application.model.ApplicationStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

/**
 * Request body for creating or fully updating a job application.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ApplicationRequest {

    @NotBlank(message = "Company name is required")
    @Size(max = 255)
    private String company;

    @NotBlank(message = "Role is required")
    @Size(max = 255)
    private String role;

    @NotNull(message = "Application status is required")
    private ApplicationStatus status;

    @NotNull(message = "Date applied is required")
    private LocalDate dateApplied;

    private String notes;

    private String jobDescription;
}
