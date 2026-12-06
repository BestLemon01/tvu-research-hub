package com.tvu.research.dto.response;

import com.tvu.research.entity.AiProposalEntity;
import lombok.Builder;
import lombok.Getter;

import java.time.Instant;

@Getter
@Builder
public class AiProposalResponse {

    private final Long id;
    private final Long aiRunId;
    private final String proposalType;
    private final String targetModule;
    private final Long targetId;
    private final String targetCode;
    private final String summary;
    private final String payloadJson;
    private final String status;
    private final String createdBy;
    private final String decidedBy;
    private final Instant decidedAt;
    private final String decisionNote;
    private final Instant createdAt;

    public static AiProposalResponse from(AiProposalEntity e) {
        return AiProposalResponse.builder()
                .id(e.getId())
                .aiRunId(e.getAiRunId())
                .proposalType(e.getProposalType())
                .targetModule(e.getTargetModule())
                .targetId(e.getTargetId())
                .targetCode(e.getTargetCode())
                .summary(e.getSummary())
                .payloadJson(e.getPayloadJson())
                .status(e.getStatus().name())
                .createdBy(e.getCreatedBy())
                .decidedBy(e.getDecidedBy())
                .decidedAt(e.getDecidedAt())
                .decisionNote(e.getDecisionNote())
                .createdAt(e.getCreatedAt())
                .build();
    }
}
