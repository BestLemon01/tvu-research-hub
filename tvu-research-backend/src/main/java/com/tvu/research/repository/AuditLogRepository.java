package com.tvu.research.repository;

import com.tvu.research.entity.AuditLogEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface AuditLogRepository extends JpaRepository<AuditLogEntity, Long> {

    List<AuditLogEntity> findTop100ByOrderByOccurredAtDescIdDesc();

    @Query("""
            SELECT a FROM AuditLogEntity a
            WHERE LOWER(a.recordCode) = LOWER(:code)
               OR LOWER(a.recordCode) LIKE LOWER(CONCAT(:code, ' ->%'))
               OR LOWER(a.recordCode) LIKE LOWER(CONCAT('%-> ', :code))
            ORDER BY a.occurredAt DESC, a.id DESC
            """)
    List<AuditLogEntity> findTimelineByRecordCode(@Param("code") String code);
}
