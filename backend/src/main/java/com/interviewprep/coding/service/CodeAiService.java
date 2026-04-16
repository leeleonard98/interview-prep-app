package com.interviewprep.coding.service;

import com.interviewprep.coding.dto.CodeHintRequest;
import com.interviewprep.coding.dto.CodeHintResponse;
import com.interviewprep.coding.dto.CodeReviewRequest;
import com.interviewprep.coding.dto.CodeReviewResponse;

public interface CodeAiService {
    CodeReviewResponse reviewCode(CodeReviewRequest request, Long userId);
    CodeHintResponse getHint(CodeHintRequest request, Long userId);
}
