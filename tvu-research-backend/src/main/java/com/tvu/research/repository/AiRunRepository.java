package com.tvu.research.repository;

import com.tvu.research.entity.AiRunEntity;
import com.tvu.research.entity.enums.AiRunStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface AiRunRepository extends JpaRepository<AiRunEntity, Long> {

    List<AiRunEntity> findTop50ByOrderByCreatedAtDescIdDesc();

    long countByStatus(AiRunStatus status);

    @Query("SELECT COALESCE(SUM(r.piiMaskedCount), 0) FROM AiRunEntity r")
    long sumPiiMaskedCount();
}
