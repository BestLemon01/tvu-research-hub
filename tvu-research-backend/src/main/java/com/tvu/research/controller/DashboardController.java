package com.tvu.research.controller;

import com.tvu.research.dto.ApiResponse;
import com.tvu.research.dto.response.DashboardSummaryResponse;
import com.tvu.research.security.RoleConstants;
import com.tvu.research.service.IDashboardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/dashboard")
@RequiredArgsConstructor
@Tag(name = "Executive Dashboard", description = "Real-time server-computed KPIs and schedule risk alerts")
public class DashboardController {

    private final IDashboardService dashboardService;

    @Operation(summary = "Get aggregated dashboard summary (non-PI management roles only)")
    @PreAuthorize(RoleConstants.HAS_EXECUTIVE_BOARD)
    @GetMapping("/summary")
    public ResponseEntity<ApiResponse<DashboardSummaryResponse>> summary() {
        return ResponseEntity.ok(ApiResponse.ok(dashboardService.getSummary()));
    }
}
