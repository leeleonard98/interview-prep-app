package com.interviewprep.coding.repository;

import com.interviewprep.coding.model.CodingDifficulty;
import com.interviewprep.coding.model.CodingProblem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Repository
public interface CodingProblemRepository extends JpaRepository<CodingProblem, Long> {

    List<CodingProblem> findAllByUserIdOrderByCreatedAtDesc(Long userId);

    List<CodingProblem> findAllByUserIdAndDifficultyOrderByCreatedAtDesc(Long userId, CodingDifficulty difficulty);

    Optional<CodingProblem> findByIdAndUserId(Long id, Long userId);

    boolean existsByIdAndUserId(Long id, Long userId);

    @Transactional
    @Modifying
    void deleteByIdAndUserId(Long id, Long userId);
}
