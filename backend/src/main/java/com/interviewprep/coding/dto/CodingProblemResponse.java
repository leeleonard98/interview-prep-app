package com.interviewprep.coding.dto;

import com.interviewprep.coding.model.CodingDifficulty;
import com.interviewprep.coding.model.ProblemExample;
import com.interviewprep.coding.model.ProblemSource;
import lombok.Builder;
import lombok.Data;

import java.time.OffsetDateTime;
import java.util.List;

@Data
@Builder
public class CodingProblemResponse {
    private String id;
    private String title;
    private String description;
    private CodingDifficulty difficulty;
    private String[] tags;
    private String constraintsText;
    private List<ProblemExample> examples;
    private String[] companies;
    private ProblemSource source;
    private String leetcodeSlug;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;
}
