package com.tvu.research.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.tvu.research.config.AiProperties;
import com.tvu.research.entity.enums.AiTaskType;
import com.tvu.research.exception.AiGatewayException;
import com.tvu.research.service.IAiGateway;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

@Slf4j
@Component("geminiAiGateway")
public class GeminiAiGatewayImpl implements IAiGateway {

    private final AiProperties aiProperties;
    private final RestClient restClient;

    public GeminiAiGatewayImpl(AiProperties aiProperties) {
        this.aiProperties = aiProperties;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        int timeoutMs = Math.max(5, aiProperties.getTimeoutSeconds()) * 1000;
        factory.setConnectTimeout(timeoutMs);
        factory.setReadTimeout(timeoutMs);

        this.restClient = RestClient.builder()
                .baseUrl(aiProperties.getGeminiBaseUrl())
                .requestFactory(factory)
                .build();
    }

    @Override
    public AiGatewayResult generateStructuredJson(AiTaskType taskType, String systemInstruction, String userPrompt) {
        if (!aiProperties.isLiveGeminiEnabled()) {
            throw new AiGatewayException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Chưa cấu hình GEMINI_API_KEY cho chế độ gọi Gemini trực tiếp."
            );
        }

        Map<String, Object> body = Map.of(
                "systemInstruction", Map.of("parts", List.of(Map.of("text", systemInstruction))),
                "contents", List.of(Map.of("role", "user", "parts", List.of(Map.of("text", userPrompt)))),
                "generationConfig", Map.of(
                        "temperature", 0.2,
                        "responseMimeType", "application/json"
                )
        );

        String model = aiProperties.getGeminiModel();
        int maxRetries = Math.max(0, aiProperties.getMaxRetries());
        Exception lastErr = null;

        for (int attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                JsonNode root = restClient.post()
                        .uri(uriBuilder -> uriBuilder
                                .path("/v1beta/models/{model}:generateContent")
                                .build(model))
                        .header("x-goog-api-key", aiProperties.getGeminiApiKey().trim())
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(body)
                        .retrieve()
                        .body(JsonNode.class);

                String rawText = root != null
                        ? root.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText("")
                        : "";
                if (rawText.isBlank()) {
                    throw new AiGatewayException(HttpStatus.BAD_GATEWAY, "Mô hình Gemini trả về nội dung trống.");
                }
                return new AiGatewayResult("gemini", model, rawText.trim());
            } catch (HttpClientErrorException ex) {
                int code = ex.getStatusCode().value();
                if (code == 429 && attempt < maxRetries) {
                    sleepBackoff(attempt);
                    lastErr = ex;
                    continue;
                }
                if (code == 401 || code == 403) {
                    throw new AiGatewayException(HttpStatus.FORBIDDEN, "Khóa GEMINI_API_KEY không hợp lệ hoặc không đủ quyền.", ex);
                }
                if (code == 429) {
                    throw new AiGatewayException(HttpStatus.TOO_MANY_REQUESTS, "Gemini API tạm vượt hạn mức (429). Vui lòng thử lại sau.", ex);
                }
                throw new AiGatewayException(HttpStatus.BAD_GATEWAY, "Lỗi từ Gemini API (HTTP " + code + ").", ex);
            } catch (HttpServerErrorException ex) {
                lastErr = ex;
                if (attempt < maxRetries) {
                    sleepBackoff(attempt);
                    continue;
                }
                throw new AiGatewayException(HttpStatus.BAD_GATEWAY, "Dịch vụ Gemini tạm thời gián đoạn (5xx).", ex);
            } catch (AiGatewayException ex) {
                throw ex;
            } catch (Exception ex) {
                lastErr = ex;
                log.warn("Gemini call attempt {} failed: {}", attempt + 1, ex.getMessage());
                if (attempt < maxRetries) {
                    sleepBackoff(attempt);
                    continue;
                }
                throw new AiGatewayException(HttpStatus.BAD_GATEWAY, "Không thể kết nối dịch vụ Gemini API.", ex);
            }
        }
        throw new AiGatewayException(HttpStatus.BAD_GATEWAY, "Yêu cầu Gemini thất bại sau nhiều lần thử.", lastErr);
    }

    private void sleepBackoff(int attempt) {
        try {
            Thread.sleep(600L * (attempt + 1));
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
        }
    }
}
