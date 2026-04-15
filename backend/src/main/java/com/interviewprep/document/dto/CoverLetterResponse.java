package com.interviewprep.document.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.OffsetDateTime;

/**
 * Response shape for a cover letter.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CoverLetterResponse {

    private String id;
    private String userId;
    private String applicationId;
    private String content;
    private String version;
    private OffsetDateTime createdAt;
}
