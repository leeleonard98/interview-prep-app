package com.interviewprep.coding.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CodeHintRequest {
    /** Linked problem ID. Null when using a pasted problem statement. */
    private Long problemId;
    /** Pasted problem statement (used when problemId is null). */
    private String problemStatement;
    @NotBlank
    private String language;
    private String code = "";
}
