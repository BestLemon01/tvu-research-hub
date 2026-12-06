package com.tvu.research.controller;

import com.tvu.research.config.AiProperties;
import com.tvu.research.dto.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.util.LinkedHashMap;
import java.util.Map;

@Slf4j
@RestController
@RequestMapping("/api/v1/health")
@RequiredArgsConstructor
@Tag(name = "Health", description = "Service and database health diagnostics")
public class HealthController {

    private final AiProperties aiProperties;
    private final DataSource dataSource;

    @Operation(summary = "Check backend service and database health")
    @GetMapping
    public ResponseEntity<ApiResponse<Map<String, Object>>> health() {
        boolean dbUp = isDatabaseUp();
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("service", "tvu-research-backend");
        payload.put("status", dbUp ? "UP" : "DOWN");
        payload.put("database", dbUp ? "UP" : "DOWN");

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        boolean isAuthenticated = auth != null
                && auth.isAuthenticated()
                && !"anonymousUser".equals(auth.getPrincipal());
        if (isAuthenticated) {
            payload.put("aiProvider", aiProperties.activeProviderLabel());
            payload.put("aiModel", aiProperties.activeModelLabel());
        }

        if (!dbUp) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(ApiResponse.<Map<String, Object>>builder()
                            .status(503)
                            .success(false)
                            .message("Database unavailable")
                            .data(payload)
                            .timestamp(java.time.Instant.now())
                            .build());
        }
        return ResponseEntity.ok(ApiResponse.ok("Service healthy", payload));
    }

    private boolean isDatabaseUp() {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement("SELECT 1")) {
            ps.execute();
            return true;
        } catch (Exception ex) {
            log.error("Database health check failed: {}", ex.getMessage());
            return false;
        }
    }
}
