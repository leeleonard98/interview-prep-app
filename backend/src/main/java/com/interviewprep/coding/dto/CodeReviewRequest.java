package com.interviewprep.coding.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CodeReviewRequest {
    /** Linked problem ID. Null when using a pasted problem statement. */
    private Long problemId;
    /** Pasted problem statement (used when problemId is null). */
    private String problemStatement;
    @NotBlank
    private String language;
    @NotBlank
    private String code;
    @Size(max = 500)
    private String userNotes;
}
