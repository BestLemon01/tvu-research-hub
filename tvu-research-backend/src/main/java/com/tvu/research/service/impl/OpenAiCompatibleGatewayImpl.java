package com.tvu.research.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.tvu.research.config.AiProperties;
import com.tvu.research.entity.enums.AiTaskType;
import com.tvu.research.exception.AiGatewayException;
import com.tvu.research.service.IAiGateway;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.RestClient;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Component("openAiCompatibleGateway")
public class OpenAiCompatibleGatewayImpl implements IAiGateway {

    private final AiProperties aiProperties;

    public OpenAiCompatibleGatewayImpl(AiProperties aiProperties) {
        this.aiProperties = aiProperties;
    }

    @Override
    public AiGatewayResult generateStructuredJson(AiTaskType taskType, String systemInstruction, String userPrompt) {
        if (!aiProperties.isLiveOpenAiEnabled()) {
            throw new AiGatewayException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Chưa cấu hình đầy đủ OPENAI_BASE_URL, OPENAI_API_KEY và OPENAI_MODEL."
            );
        }

        String baseUrl = aiProperties.getOpenaiBaseUrl().trim().replaceAll("/+$", "");
        String model = aiProperties.getOpenaiModel().trim();
        RestClient client = buildClient(baseUrl);

        boolean useResponseFormat = true;
        int maxRetries = Math.max(0, aiProperties.getMaxRetries());
        Exception lastErr = null;

        for (int attempt = 0; attempt <= maxRetries; attempt++) {
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("model", model);
            body.put("temperature", 0.2);
            if (useResponseFormat) {
                body.put("response_format", Map.of("type", "json_object"));
            }
            body.put("messages", List.of(
                    Map.of("role", "system", "content", systemInstruction),
                    Map.of("role", "user", "content", userPrompt)
            ));

            try {
                JsonNode root = client.post()
                        .uri("/chat/completions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + aiProperties.getOpenaiApiKey().trim())
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(body)
                        .retrieve()
                        .body(JsonNode.class);

                String rawContent = extractContent(root);
                if (rawContent.isBlank()) {
                    throw new AiGatewayException(HttpStatus.BAD_GATEWAY, "Mô hình AI trả về nội dung trống.");
                }
                return new AiGatewayResult("openai-compatible", model, rawContent.trim());
            } catch (HttpClientErrorException ex) {
                int code = ex.getStatusCode().value();
                String errBody = ex.getResponseBodyAsString();
                if (code == 400 && useResponseFormat && errBody.toLowerCase().contains("response_format")) {
                    log.info("Provider rejected response_format=json_object; retrying without response_format");
                    useResponseFormat = false;
                    attempt--;
                    lastErr = ex;
                    continue;
                }
                if (code == 429 && attempt < maxRetries) {
                    sleepBackoff(attempt);
                    lastErr = ex;
                    continue;
                }
                if (code == 401 || code == 403) {
                    throw new AiGatewayException(HttpStatus.FORBIDDEN, "API key không hợp lệ hoặc bị từ chối truy cập.", ex);
                }
                if (code == 429) {
                    throw new AiGatewayException(HttpStatus.TOO_MANY_REQUESTS, "Hệ thống AI tạm vượt hạn mức (429).", ex);
                }
                log.warn("OpenAI-compatible API returned HTTP {}: {}", code, truncate(errBody, 250));
                throw new AiGatewayException(HttpStatus.BAD_GATEWAY, "Lỗi từ máy chủ AI (HTTP " + code + ").", ex);
            } catch (HttpServerErrorException ex) {
                lastErr = ex;
                if (attempt < maxRetries) {
                    sleepBackoff(attempt);
                    continue;
                }
                throw new AiGatewayException(HttpStatus.BAD_GATEWAY, "Máy chủ AI tạm thời gián đoạn (5xx).", ex);
            } catch (AiGatewayException ex) {
                throw ex;
            } catch (Exception ex) {
                lastErr = ex;
                log.warn("OpenAI-compatible call attempt {} failed: {}", attempt + 1, ex.getMessage());
                if (attempt < maxRetries) {
                    sleepBackoff(attempt);
                    continue;
                }
                throw new AiGatewayException(HttpStatus.BAD_GATEWAY, "Không thể kết nối máy chủ AI.", ex);
            }
        }
        throw new AiGatewayException(HttpStatus.BAD_GATEWAY, "Yêu cầu AI thất bại sau nhiều lần thử.", lastErr);
    }

    private RestClient buildClient(String baseUrl) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        int timeoutMs = Math.max(10, aiProperties.getTimeoutSeconds()) * 1000;
        factory.setConnectTimeout(Math.min(timeoutMs, 15_000));
        factory.setReadTimeout(timeoutMs);
        return RestClient.builder()
                .baseUrl(baseUrl)
                .requestFactory(factory)
                .build();
    }

    private String extractContent(JsonNode root) {
        if (root == null) {
            return "";
        }
        JsonNode content = root.path("choices").path(0).path("message").path("content");
        if (content.isTextual()) {
            return content.asText("");
        }
        if (content.isArray()) {
            StringBuilder sb = new StringBuilder();
            for (JsonNode part : content) {
                if (part.has("text")) {
                    sb.append(part.path("text").asText(""));
                }
            }
            return sb.toString();
        }
        return "";
    }

    private void sleepBackoff(int attempt) {
        try {
            Thread.sleep(700L * (attempt + 1));
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
        }
    }

    private String truncate(String s, int max) {
        if (s == null) return "";
        return s.length() > max ? s.substring(0, max) : s;
    }
}
