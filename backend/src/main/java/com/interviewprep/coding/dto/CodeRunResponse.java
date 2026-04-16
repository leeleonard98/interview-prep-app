package com.interviewprep.coding.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class CodeRunResponse {
    private String stdout;
    private String stderr;
    private Integer exitCode;
    private Long executionMs;
    private boolean timedOut;
    private String submissionId;
    private String language;
    private String error; // human-readable error if execution couldn't start
}
