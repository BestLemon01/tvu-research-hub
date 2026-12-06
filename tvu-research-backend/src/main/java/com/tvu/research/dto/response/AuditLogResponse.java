package com.tvu.research.dto.response;

import com.tvu.research.entity.AuditLogEntity;
import lombok.Builder;
import lombok.Getter;

import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

@Getter
@Builder
public class AuditLogResponse {

    private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm")
            .withZone(ZoneId.of("Asia/Ho_Chi_Minh"));

    private final Long id;
    private final String timestamp;
    private final String occurredAtIso;
    private final String module;
    private final String recordCode;
    private final String aiProposalSummary;
    private final String humanAction;
    private final String actor;
    private final String actorUsername;
    private final String requestId;

    public static AuditLogResponse from(AuditLogEntity entity) {
        return AuditLogResponse.builder()
                .id(entity.getId())
                .timestamp(FMT.format(entity.getOccurredAt()))
                .occurredAtIso(entity.getOccurredAt().toString())
                .module(entity.getModule())
                .recordCode(entity.getRecordCode())
                .aiProposalSummary(entity.getAiProposalSummary())
                .humanAction(entity.getHumanAction())
                .actor(entity.getActorLabel())
                .actorUsername(entity.getActorUsername())
                .requestId(entity.getRequestId())
                .build();
    }
}
