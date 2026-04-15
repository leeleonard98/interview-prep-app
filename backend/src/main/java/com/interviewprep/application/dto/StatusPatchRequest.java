package com.interviewprep.application.dto;

import com.interviewprep.application.model.ApplicationStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Request body for a lightweight status-only PATCH on an application.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class StatusPatchRequest {

    private ApplicationStatus status;

    private Integer roundsReached;
}
