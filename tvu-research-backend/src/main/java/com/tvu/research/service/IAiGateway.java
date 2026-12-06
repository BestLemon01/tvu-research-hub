package com.tvu.research.service;

import com.tvu.research.entity.enums.AiTaskType;

public interface IAiGateway {

    AiGatewayResult generateStructuredJson(AiTaskType taskType, String systemInstruction, String userPrompt);

    record AiGatewayResult(
            String providerMode,
            String modelId,
            String rawJsonText
    ) {
    }
}
