package com.interviewprep.document.repository;

import com.interviewprep.document.model.CoverLetter;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CoverLetterRepository extends JpaRepository<CoverLetter, Long> {

    List<CoverLetter> findAllByUserId(Long userId);

    List<CoverLetter> findAllByUserIdAndApplicationId(Long userId, Long applicationId);

    Optional<CoverLetter> findByIdAndUserId(Long id, Long userId);

    long countByUserIdAndApplicationId(Long userId, Long applicationId);
}
