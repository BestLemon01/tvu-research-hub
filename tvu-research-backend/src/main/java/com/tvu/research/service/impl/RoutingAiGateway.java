package com.tvu.research.service.impl;

import com.tvu.research.config.AiProperties;
import com.tvu.research.entity.enums.AiTaskType;
import com.tvu.research.service.IAiGateway;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Service;

@Slf4j
@Primary
@Service
public class RoutingAiGateway implements IAiGateway {

    private final AiProperties aiProperties;
    private final IAiGateway openAiGateway;
    private final IAiGateway geminiGateway;
    private final IAiGateway stubGateway;

    public RoutingAiGateway(
            AiProperties aiProperties,
            @Qualifier("openAiCompatibleGateway") IAiGateway openAiGateway,
            @Qualifier("geminiAiGateway") IAiGateway geminiGateway,
            @Qualifier("stubAiGateway") IAiGateway stubGateway
    ) {
        this.aiProperties = aiProperties;
        this.openAiGateway = openAiGateway;
        this.geminiGateway = geminiGateway;
        this.stubGateway = stubGateway;
    }

    @Override
    public AiGatewayResult generateStructuredJson(AiTaskType taskType, String systemInstruction, String userPrompt) {
        if (aiProperties.isLiveOpenAiEnabled()) {
            log.info("Routing AI task {} to OpenAI-compatible model {}", taskType, aiProperties.getOpenaiModel());
            return openAiGateway.generateStructuredJson(taskType, systemInstruction, userPrompt);
        }
        if (aiProperties.isLiveGeminiEnabled()) {
            log.info("Routing AI task {} to live Gemini model {}", taskType, aiProperties.getGeminiModel());
            return geminiGateway.generateStructuredJson(taskType, systemInstruction, userPrompt);
        }
        log.info("Routing AI task {} to deterministic StubAiGateway (mode={})", taskType, aiProperties.getMode());
        return stubGateway.generateStructuredJson(taskType, systemInstruction, userPrompt);
    }
}
