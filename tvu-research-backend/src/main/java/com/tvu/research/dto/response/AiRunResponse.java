package com.tvu.research.dto.response;

import com.tvu.research.entity.AiRunEntity;
import lombok.Builder;
import lombok.Getter;

import java.time.Instant;

@Getter
@Builder
public class AiRunResponse {

    private final Long id;
    private final String taskType;
    private final String promptVersion;
    private final String targetRecordCode;
    private final String actorUsername;
    private final String providerMode;
    private final String modelId;
    private final int piiMaskedCount;
    private final boolean promptInjectionDetected;
    private final String status;
    private final long latencyMs;
    private final String errorMessage;
    private final String requestId;
    private final Instant createdAt;

    public static AiRunResponse from(AiRunEntity e) {
        return AiRunResponse.builder()
                .id(e.getId())
                .taskType(e.getTaskType().getCode())
                .promptVersion(e.getPromptVersion())
                .targetRecordCode(e.getTargetRecordCode())
                .actorUsername(e.getActorUsername())
                .providerMode(e.getProviderMode())
                .modelId(e.getModelId())
                .piiMaskedCount(e.getPiiMaskedCount())
                .promptInjectionDetected(e.isPromptInjectionDetected())
                .status(e.getStatus().name())
                .latencyMs(e.getLatencyMs())
                .errorMessage(e.getErrorMessage())
                .requestId(e.getRequestId())
                .createdAt(e.getCreatedAt())
                .build();
    }
}
