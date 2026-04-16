package com.interviewprep.coding.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProblemExample implements Serializable {
    private String input;
    private String output;
    private String explanation;
}
