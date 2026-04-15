package com.interviewprep.document.service;

import com.interviewprep.document.dto.CoverLetterResponse;
import com.interviewprep.document.dto.GenerateCoverLetterRequest;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;

public interface CoverLetterService {

    List<CoverLetterResponse> findAll(Long userId);

    CoverLetterResponse findById(Long id, Long userId);

    void delete(Long id, Long userId);

    CoverLetterResponse generate(Long applicationId, GenerateCoverLetterRequest request, Long userId);

    void streamGenerate(Long applicationId, GenerateCoverLetterRequest request,
                        Long userId, SseEmitter emitter);
}
