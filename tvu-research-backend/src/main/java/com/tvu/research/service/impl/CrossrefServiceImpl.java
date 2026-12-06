package com.tvu.research.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.tvu.research.config.AiProperties;
import com.tvu.research.service.ICrossrefService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.regex.Pattern;

@Slf4j
@Service
public class CrossrefServiceImpl implements ICrossrefService {

    private static final Pattern DOI_PATTERN = Pattern.compile("^10\\.\\d{4,9}/[-._;()/:A-Za-z0-9]+$");

    private final AiProperties aiProperties;
    private final RestClient restClient;

    @Autowired
    public CrossrefServiceImpl(AiProperties aiProperties) {
        this(aiProperties, buildDefaultRestClient(aiProperties));
    }

    CrossrefServiceImpl(AiProperties aiProperties, RestClient restClient) {
        this.aiProperties = aiProperties;
        this.restClient = restClient;
    }

    private static RestClient buildDefaultRestClient(AiProperties aiProperties) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        int timeoutMs = Math.max(2, aiProperties.getCrossrefTimeoutSeconds()) * 1000;
        factory.setConnectTimeout(timeoutMs);
        factory.setReadTimeout(timeoutMs);
        return RestClient.builder()
                .baseUrl("https://api.crossref.org")
                .defaultHeader(HttpHeaders.USER_AGENT,
                        "TVU-ResearchHub/1.0 (mailto:" + aiProperties.getCrossrefMailto() + ")")
                .requestFactory(factory)
                .build();
    }

    @Override
    public CrossrefVerificationResult verifyDoi(String rawDoi) {
        String normalized = normalizeDoi(rawDoi);
        if (normalized.isEmpty() || !DOI_PATTERN.matcher(normalized).matches()) {
            return new CrossrefVerificationResult(
                    normalized, false, false, false, null, null, null,
                    "Mã DOI không đúng định dạng chuẩn quốc tế (10.xxxx/...)."
            );
        }

        if (!aiProperties.isCrossrefEnabled()) {
            return new CrossrefVerificationResult(
                    normalized, true, false, false, null, null, null,
                    "Định dạng DOI hợp lệ; tra cứu Crossref trực tuyến đang tắt trong cấu hình hiện tại."
            );
        }

        try {
            // Let RestClient encode {doi} exactly once (avoids double-encoding %2F -> %252F)
            return restClient.get()
                    .uri("/works/{doi}", normalized)
                    .exchange((req, res) -> {
                        int status = res.getStatusCode().value();
                        if (status == 404) {
                            return new CrossrefVerificationResult(
                                    normalized, true, true, false, null, null, null,
                                    "Không tìm thấy mã DOI trên Crossref (cảnh báo DOI chưa đăng ký hoặc không tồn tại)."
                            );
                        }
                        if (status < 200 || status >= 300) {
                            return new CrossrefVerificationResult(
                                    normalized, true, false, false, null, null, null,
                                    "Crossref REST API phản hồi HTTP " + status + "."
                            );
                        }
                        JsonNode root = res.bodyTo(JsonNode.class);
                        if (root != null && root.has("message") && root.get("message").isObject()) {
                            JsonNode msg = root.get("message");
                            String title = msg.path("title").isArray() && !msg.path("title").isEmpty()
                                    ? msg.path("title").get(0).asText(null)
                                    : null;
                            String publisher = msg.path("publisher").asText(null);
                            Integer year = extractYear(msg);
                            return new CrossrefVerificationResult(
                                    normalized, true, true, true, title, publisher, year,
                                    "Đã xác thực tồn tại trên Crossref REST API."
                            );
                        }
                        return new CrossrefVerificationResult(
                                normalized, true, true, false, null, null, null,
                                "Không tìm thấy dữ liệu bài báo tương ứng trên Crossref."
                        );
                    });
        } catch (Exception ex) {
            log.warn("Crossref lookup failed for DOI {}: {}", normalized, ex.getMessage());
            return new CrossrefVerificationResult(
                    normalized, true, false, false, null, null, null,
                    "Không thể kết nối Crossref REST API lúc này (" + ex.getClass().getSimpleName() + ")."
            );
        }
    }

    private String normalizeDoi(String raw) {
        if (raw == null) {
            return "";
        }
        String trimmed = raw.trim();
        trimmed = trimmed.replaceFirst("(?i)^https?://(dx\\.)?doi\\.org/", "");
        trimmed = trimmed.replaceFirst("(?i)^doi:\\s*", "");
        return trimmed.trim();
    }

    private Integer extractYear(JsonNode msg) {
        for (String key : new String[]{"published-print", "published-online", "issued", "created"}) {
            JsonNode parts = msg.path(key).path("date-parts");
            if (parts.isArray() && !parts.isEmpty() && parts.get(0).isArray() && !parts.get(0).isEmpty()) {
                int y = parts.get(0).get(0).asInt(0);
                if (y >= 1900 && y <= 2100) {
                    return y;
                }
            }
        }
        return null;
    }
}
