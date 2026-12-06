package com.tvu.research.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.tvu.research.config.AiProperties;
import com.tvu.research.dto.ApiResponse;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.slf4j.MDC;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Locale;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;

@Component
@RequiredArgsConstructor
public class AiRateLimitFilter extends OncePerRequestFilter {

    private static final int MAX_TRACKED_BUCKETS = 10_000;
    private static final Pattern IP_LITERAL_PATTERN = Pattern.compile("^[0-9a-fA-F:.]{2,45}$");

    private final AiProperties aiProperties;
    private final ObjectMapper objectMapper;
    private final ConcurrentHashMap<String, Deque<Long>> windows = new ConcurrentHashMap<>();

    @Value("${tvu.ai.auth-rate-limit-per-minute:30}")
    private int authRateLimitPerMinute;

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        if (!"POST".equalsIgnoreCase(request.getMethod())) {
            return true;
        }
        String path = request.getRequestURI();
        return !(path.startsWith("/api/v1/ai/")
                || path.equals("/api/v1/mcp")
                || path.equals("/api/v1/auth/login")
                || path.equals("/api/v1/auth/register"));
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        boolean isAuthEndpoint = request.getRequestURI().startsWith("/api/v1/auth/");
        int limit = Math.max(1, isAuthEndpoint ? authRateLimitPerMinute : aiProperties.getRateLimitPerMinute());
        String key = (isAuthEndpoint ? "auth:" : "ai:") + resolveBucketKey(request, isAuthEndpoint);
        long nowMs = Instant.now().toEpochMilli();
        long cutoffMs = nowMs - 60_000L;

        if (!windows.containsKey(key) && windows.size() >= MAX_TRACKED_BUCKETS) {
            evictExpiredBuckets(cutoffMs);
            if (windows.size() >= MAX_TRACKED_BUCKETS) {
                windows.clear();
            }
        }

        Deque<Long> timestamps = windows.computeIfAbsent(key, k -> new ArrayDeque<>());
        boolean allowed;
        synchronized (timestamps) {
            while (!timestamps.isEmpty() && timestamps.peekFirst() < cutoffMs) {
                timestamps.pollFirst();
            }
            if (timestamps.size() >= limit) {
                allowed = false;
            } else {
                timestamps.addLast(nowMs);
                allowed = true;
            }
        }

        if (!allowed) {
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.setCharacterEncoding(StandardCharsets.UTF_8.name());
            ApiResponse<Void> body = ApiResponse.error(
                    HttpStatus.TOO_MANY_REQUESTS.value(),
                    isAuthEndpoint
                            ? "Quá nhiều yêu cầu đăng nhập/đăng ký (" + limit + " lượt/phút). Vui lòng thử lại sau."
                            : "Vượt giới hạn tần suất gọi dịch vụ AI (" + limit + " lượt/phút). Vui lòng thử lại sau.",
                    request.getRequestURI(),
                    MDC.get("requestId"),
                    null
            );
            objectMapper.writeValue(response.getWriter(), body);
            return;
        }

        filterChain.doFilter(request, response);
    }

    @Scheduled(fixedRate = 300_000)
    public void cleanupExpiredBuckets() {
        evictExpiredBuckets(Instant.now().toEpochMilli() - 60_000L);
    }

    private void evictExpiredBuckets(long cutoffMs) {
        windows.forEach((k, deque) -> {
            synchronized (deque) {
                while (!deque.isEmpty() && deque.peekFirst() < cutoffMs) {
                    deque.pollFirst();
                }
                if (deque.isEmpty()) {
                    windows.remove(k, deque);
                }
            }
        });
    }

    private String resolveBucketKey(HttpServletRequest request, boolean forceIp) {
        if (!forceIp) {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.isAuthenticated() && auth.getName() != null) {
                return "user:" + auth.getName();
            }
        }
        String remoteAddr = normalizeIp(request.getRemoteAddr());
        if (remoteAddr == null) {
            return "ip:unknown";
        }
        if (isTrustedProxyLiteral(remoteAddr)) {
            String forwarded = extractRightmostUntrustedIp(request.getHeader("X-Forwarded-For"));
            if (forwarded != null) {
                return "ip:" + forwarded;
            }
            String realIp = normalizeIp(request.getHeader("X-Real-IP"));
            if (realIp != null && isValidIpLiteral(realIp) && !isTrustedProxyLiteral(realIp)) {
                return "ip:" + realIp;
            }
        }
        return "ip:" + remoteAddr;
    }

    private String extractRightmostUntrustedIp(String xff) {
        if (xff == null || xff.isBlank()) {
            return null;
        }
        String[] parts = xff.split(",");
        for (int i = parts.length - 1; i >= 0; i--) {
            String candidate = normalizeIp(parts[i]);
            if (candidate != null && isValidIpLiteral(candidate) && !isTrustedProxyLiteral(candidate)) {
                return candidate;
            }
        }
        return null;
    }

    private String normalizeIp(String raw) {
        if (raw == null) {
            return null;
        }
        String trimmed = raw.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private boolean isValidIpLiteral(String ip) {
        return IP_LITERAL_PATTERN.matcher(ip).matches();
    }

    private boolean isTrustedProxyLiteral(String ip) {
        if (ip == null || ip.isEmpty()) {
            return false;
        }
        String lower = ip.toLowerCase(Locale.ROOT);
        if (lower.startsWith("::ffff:")) {
            lower = lower.substring(7);
        }
        if (lower.equals("::1") || lower.equals("0:0:0:0:0:0:0:1")) {
            return true;
        }
        if (lower.indexOf(':') >= 0) {
            return lower.startsWith("fc") || lower.startsWith("fd") || lower.startsWith("fe80:");
        }
        String[] octets = lower.split("\\.");
        if (octets.length != 4) {
            return false;
        }
        try {
            int o0 = Integer.parseInt(octets[0]);
            int o1 = Integer.parseInt(octets[1]);
            int o2 = Integer.parseInt(octets[2]);
            int o3 = Integer.parseInt(octets[3]);
            if (o0 < 0 || o0 > 255 || o1 < 0 || o1 > 255 || o2 < 0 || o2 > 255 || o3 < 0 || o3 > 255) {
                return false;
            }
            return o0 == 127
                    || o0 == 10
                    || (o0 == 192 && o1 == 168)
                    || (o0 == 172 && o1 >= 16 && o1 <= 31);
        } catch (NumberFormatException ex) {
            return false;
        }
    }
}
