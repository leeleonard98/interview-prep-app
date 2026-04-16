package com.interviewprep.coding.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CodeRunRequest {
    private Long problemId; // optional -- null means ad-hoc run
    @NotNull
    private String language; // javascript | python | typescript | java
    @NotBlank
    private String code;
}
