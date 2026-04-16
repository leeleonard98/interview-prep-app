package com.interviewprep.coding.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;

import java.util.List;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class CodeReviewResponse {
    private String feedback;
    private String timeComplexity;
    private String spaceComplexity;
    private List<String> suggestions;
    private String improvedCode;
    private Boolean isCorrect;
}
