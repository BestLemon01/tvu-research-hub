package com.tvu.research.dto.response;

import lombok.Builder;
import lombok.Getter;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Getter
@Builder
public class AiAnalysisResponse {

    private final Long aiRunId;
    private final String taskType;
    private final String promptVersion;
    private final String providerMode;
    private final String modelDisplayName;
    private final Instant generatedAt;
    private final String markdown;
    private final Map<String, Object> structuredJson;
    private final int piiMaskedCount;
    private final Map<String, Integer> piiMaskedByType;
    private final boolean promptInjectionDetected;
    private final List<String> injectionFlags;
    private final Long proposalId;
    private final String proposalStatus;
}
