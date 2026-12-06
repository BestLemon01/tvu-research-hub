package com.tvu.research.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

@Getter
@Setter
@ConfigurationProperties(prefix = "tvu.ai")
public class AiProperties {

    private String mode = "auto";
    private String openaiBaseUrl = "";
    private String openaiApiKey = "";
    private String openaiModel = "";
    private String geminiApiKey = "";
    private String geminiModel = "gemini-2.5-flash";
    private String geminiBaseUrl = "https://generativelanguage.googleapis.com";
    private int timeoutSeconds = 90;
    private int maxRetries = 2;
    private int rateLimitPerMinute = 20;
    private boolean crossrefEnabled = true;
    private String crossrefMailto = "toasoantckh@tv-usj.edu.vn";
    private int crossrefTimeoutSeconds = 5;

    public boolean isLiveOpenAiEnabled() {
        if ("mock".equalsIgnoreCase(mode) || "gemini".equalsIgnoreCase(mode)) {
            return false;
        }
        return isSet(openaiBaseUrl) && isSet(openaiApiKey) && isSet(openaiModel);
    }

    public boolean isLiveGeminiEnabled() {
        if ("mock".equalsIgnoreCase(mode) || "openai".equalsIgnoreCase(mode)) {
            return false;
        }
        return isSet(geminiApiKey) && !"MY_GEMINI_API_KEY".equals(geminiApiKey.trim());
    }

    public String activeProviderLabel() {
        if (isLiveOpenAiEnabled()) {
            return "openai-compatible";
        }
        if (isLiveGeminiEnabled()) {
            return "gemini";
        }
        return "stub";
    }

    public String activeModelLabel() {
        if (isLiveOpenAiEnabled()) {
            return openaiModel.trim();
        }
        if (isLiveGeminiEnabled()) {
            return geminiModel.trim();
        }
        return "tvu-deterministic-stub-v1";
    }

    private boolean isSet(String val) {
        return val != null && !val.isBlank();
    }
}
