package com.interviewprep.coding.service;

import com.interviewprep.coding.dto.CodingProblemRequest;
import com.interviewprep.coding.dto.CodingProblemResponse;

import java.util.List;

public interface CodingProblemService {

    List<CodingProblemResponse> listProblems(Long userId, String difficulty, String tag);

    CodingProblemResponse getProblem(Long id, Long userId);

    CodingProblemResponse createProblem(CodingProblemRequest request, Long userId);

    CodingProblemResponse updateProblem(Long id, CodingProblemRequest request, Long userId);

    void deleteProblem(Long id, Long userId);
}
