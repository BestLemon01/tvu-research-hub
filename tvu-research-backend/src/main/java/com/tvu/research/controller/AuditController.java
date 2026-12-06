package com.tvu.research.controller;

import com.tvu.research.dto.ApiResponse;
import com.tvu.research.dto.response.AuditLogResponse;
import com.tvu.research.security.RoleConstants;
import com.tvu.research.service.IAuditService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/audit-logs")
@RequiredArgsConstructor
@Tag(name = "Audit Trail", description = "Append-only human decision audit log")
public class AuditController {

    private final IAuditService auditService;

    @Operation(summary = "List recent human decision audit logs")
    @PreAuthorize(RoleConstants.HAS_STAFF_OR_EXEC)
    @GetMapping
    public ResponseEntity<ApiResponse<List<AuditLogResponse>>> listRecent() {
        return ResponseEntity.ok(ApiResponse.ok(auditService.listRecent()));
    }
}
