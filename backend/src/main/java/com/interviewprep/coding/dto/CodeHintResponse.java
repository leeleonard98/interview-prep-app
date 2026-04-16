package com.interviewprep.coding.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class CodeHintResponse {
    private String hint;
    private Integer hintLevel;
    private String approachKeyword;
}
