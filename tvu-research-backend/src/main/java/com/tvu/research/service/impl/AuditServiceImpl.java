package com.tvu.research.service.impl;

import com.tvu.research.dto.response.AuditLogResponse;
import com.tvu.research.entity.AuditLogEntity;
import com.tvu.research.repository.AuditLogRepository;
import com.tvu.research.security.SecurityUtils;
import com.tvu.research.security.UserPrincipal;
import com.tvu.research.service.IAuditService;
import lombok.RequiredArgsConstructor;
import org.slf4j.MDC;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AuditServiceImpl implements IAuditService {

    private final AuditLogRepository auditLogRepository;
    private final RealtimeEventService realtimeEventService;

    @Override
    @Transactional
    public void record(String module, String recordCode, String aiProposalSummary, String humanAction) {
        UserPrincipal user = SecurityUtils.currentUser();
        recordSystem(module, recordCode, aiProposalSummary, humanAction, user.getUsername(), user.actorLabel());
    }

    @Override
    @Transactional
    public void recordSystem(
            String module,
            String recordCode,
            String aiProposalSummary,
            String humanAction,
            String actorUsername,
            String actorLabel
    ) {
        AuditLogEntity entity = AuditLogEntity.builder()
                .occurredAt(Instant.now())
                .module(truncate(module, 64))
                .recordCode(truncate(recordCode, 64))
                .aiProposalSummary(truncate(aiProposalSummary, 1000))
                .humanAction(truncate(humanAction, 1000))
                .actorUsername(truncate(actorUsername, 64))
                .actorLabel(truncate(actorLabel, 160))
                .requestId(truncate(MDC.get("requestId"), 64))
                .build();
        auditLogRepository.save(entity);
        realtimeEventService.publishAfterCommit(module, recordCode, actorUsername, truncate(humanAction, 300));
    }

    private String truncate(String s, int max) {
        if (s == null || s.length() <= max) {
            return s;
        }
        return s.substring(0, max - 3) + "...";
    }

    @Override
    @Transactional(readOnly = true)
    public List<AuditLogResponse> listRecent() {
        com.tvu.research.entity.enums.UserRole role = com.tvu.research.security.SecurityUtils.currentUser().getRole();
        return auditLogRepository.findTop100ByOrderByOccurredAtDescIdDesc().stream()
                .filter(log -> com.tvu.research.security.ModuleAccess.canReadModuleTrail(role, log.getModule()))
                .map(AuditLogResponse::from)
                .toList();
    }
}
