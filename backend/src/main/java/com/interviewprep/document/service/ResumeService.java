package com.interviewprep.document.service;

import com.interviewprep.document.dto.ResumeResponse;
import com.interviewprep.document.dto.TuneResumeRequest;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface ResumeService {

    List<ResumeResponse> findAll(Long userId);

    ResumeResponse findById(Long id, Long userId);

    void delete(Long id, Long userId);

    ResumeResponse upload(MultipartFile file, Long userId);

    ResumeResponse tune(Long resumeId, TuneResumeRequest request, Long userId);
}
