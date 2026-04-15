package com.interviewprep.question.repository;

import com.interviewprep.question.model.Question;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.domain.Pageable;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

public interface QuestionRepository extends JpaRepository<Question, Long> {

    List<Question> findAllByUserId(Long userId);

    List<Question> findAllByUserIdAndApplicationId(Long userId, Long applicationId);

    List<Question> findAllByUserIdAndCompanyIgnoreCase(Long userId, String company);

    List<Question> findAllByUserIdAndCategory(Long userId, String category);

    Optional<Question> findByIdAndUserId(Long id, Long userId);

    @Transactional
    @Modifying
    void deleteByIdAndUserId(Long id, Long userId);

    @Query(value = "SELECT * FROM questions WHERE user_id = :userId " +
        "AND (:category IS NULL OR category = :category) " +
        "AND (:difficulty IS NULL OR difficulty = :difficulty) " +
        "ORDER BY RANDOM()", nativeQuery = true)
    List<Question> findRandomByFilters(
            @Param("userId") Long userId,
            @Param("category") String category,
            @Param("difficulty") String difficulty,
            Pageable pageable);

    boolean existsByIdAndUserId(Long id, Long userId);
}
