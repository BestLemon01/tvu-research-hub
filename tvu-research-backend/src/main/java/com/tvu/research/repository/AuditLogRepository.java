package com.tvu.research.repository;

import com.tvu.research.entity.AuditLogEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AuditLogRepository extends JpaRepository<AuditLogEntity, Long> {

    Page<AuditLogEntity> findAllByOrderByOccurredAtDescIdDesc(Pageable pageable);

    List<AuditLogEntity> findTop100ByOrderByOccurredAtDescIdDesc();
}
