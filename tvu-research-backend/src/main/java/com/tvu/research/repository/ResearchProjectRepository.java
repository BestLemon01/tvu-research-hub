package com.tvu.research.repository;

import com.tvu.research.entity.ResearchProjectEntity;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ResearchProjectRepository extends JpaRepository<ResearchProjectEntity, Long> {

    @EntityGraph(attributePaths = "checklistItems")
    List<ResearchProjectEntity> findAllByDeletedFalseOrderByIdDesc();

    @EntityGraph(attributePaths = "checklistItems")
    List<ResearchProjectEntity> findAllByOwnerUsernameIgnoreCaseAndDeletedFalseOrderByIdDesc(String ownerUsername);

    @EntityGraph(attributePaths = "checklistItems")
    Optional<ResearchProjectEntity> findByIdAndDeletedFalse(Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM ResearchProjectEntity p WHERE p.id = :id AND p.deleted = false")
    Optional<ResearchProjectEntity> findByIdForUpdate(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM ResearchProjectEntity p WHERE LOWER(p.code) = LOWER(:code) AND p.deleted = false")
    Optional<ResearchProjectEntity> findByCodeForUpdate(@Param("code") String code);

    Optional<ResearchProjectEntity> findByCodeIgnoreCaseAndDeletedFalse(String code);

    boolean existsByCodeIgnoreCase(String code);
}
