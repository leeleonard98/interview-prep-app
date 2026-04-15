package com.interviewprep.application.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.OffsetDateTime;

/**
 * Response shape for a job application.
 * {@code id} is serialized as a String to avoid JavaScript precision loss on large Longs.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ApplicationResponse {

    private String id;
    private String company;
    private String role;
    private String status;
    private Integer roundsReached;
    private LocalDate dateApplied;
    private String notes;
    private String jobDescription;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;
}
