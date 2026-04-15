package com.interviewprep.document.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.OffsetDateTime;

/**
 * Response shape for a resume.
 * <p>
 * {@code parsedContent} and {@code tunedContent} may be null in list responses
 * to reduce payload size. Detail endpoints populate them.
 * </p>
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ResumeResponse {

    private String id;
    private String userId;
    private String applicationId;
    private String originalFilename;
    private String fileType;
    private String parsedContent;
    private String tunedContent;
    private Boolean isTuned;
    private OffsetDateTime createdAt;
}
