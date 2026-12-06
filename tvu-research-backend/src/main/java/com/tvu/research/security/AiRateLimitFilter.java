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
import java.util.concurrent.ConcurrentHashMap;

@Component
@RequiredArgsConstructor
public class AiRateLimitFilter extends OncePerRequestFilter {

    private static final int MAX_TRACKED_BUCKETS = 10_000;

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
        // Rely on request.getRemoteAddr() resolved by Spring forward-headers-strategy (never trust raw X-Forwarded-For[0])
        String remoteAddr = request.getRemoteAddr();
        return "ip:" + (remoteAddr != null ? remoteAddr : "unknown");
    }
}
