package com.tvu.research.repository;

import com.tvu.research.entity.AiRunEntity;
import com.tvu.research.entity.enums.AiRunStatus;
import com.tvu.research.entity.enums.AiTaskType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface AiRunRepository extends JpaRepository<AiRunEntity, Long> {

    List<AiRunEntity> findTop50ByOrderByCreatedAtDescIdDesc();

    Optional<AiRunEntity> findFirstByTaskTypeAndTargetRecordCodeIgnoreCaseAndStatusOrderByCreatedAtDescIdDesc(
            AiTaskType taskType,
            String targetRecordCode,
            AiRunStatus status
    );

    Optional<AiRunEntity> findFirstByTaskTypeAndTargetRecordCodeIgnoreCaseAndActorUsernameIgnoreCaseAndStatusOrderByCreatedAtDescIdDesc(
            AiTaskType taskType,
            String targetRecordCode,
            String actorUsername,
            AiRunStatus status
    );

    long countByStatus(AiRunStatus status);

    @Query("SELECT COALESCE(SUM(r.piiMaskedCount), 0) FROM AiRunEntity r")
    long sumPiiMaskedCount();
}
