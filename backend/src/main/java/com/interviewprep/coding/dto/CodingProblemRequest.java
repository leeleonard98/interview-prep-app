package com.interviewprep.coding.dto;

import com.interviewprep.coding.model.CodingDifficulty;
import com.interviewprep.coding.model.ProblemExample;
import com.interviewprep.coding.model.ProblemSource;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CodingProblemRequest {

    @NotBlank(message = "Title is required")
    @Size(max = 255)
    private String title;

    @NotBlank(message = "Description is required")
    private String description;

    @NotNull(message = "Difficulty is required")
    private CodingDifficulty difficulty;

    @Builder.Default
    private String[] tags = new String[0];

    @Size(max = 2000)
    private String constraintsText;

    @Builder.Default
    private List<ProblemExample> examples = List.of();

    @Builder.Default
    private String[] companies = new String[0];

    @Builder.Default
    private ProblemSource source = ProblemSource.CUSTOM;

    @Size(max = 255)
    private String leetcodeSlug;
}
