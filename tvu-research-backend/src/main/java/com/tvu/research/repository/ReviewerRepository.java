package com.tvu.research.repository;

import com.tvu.research.entity.ReviewerEntity;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ReviewerRepository extends JpaRepository<ReviewerEntity, Long> {

    List<ReviewerEntity> findAllByDeletedFalseOrderByIdAsc();

    Optional<ReviewerEntity> findByIdAndDeletedFalse(Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM ReviewerEntity r WHERE r.id = :id AND r.deleted = false")
    Optional<ReviewerEntity> findByIdForUpdate(@Param("id") Long id);
}
