package com.interviewprep.coding.service;

import com.interviewprep.coding.dto.CodeRunRequest;
import com.interviewprep.coding.dto.CodeRunResponse;

public interface CodeExecutionService {
    CodeRunResponse execute(CodeRunRequest request, Long userId);
}
