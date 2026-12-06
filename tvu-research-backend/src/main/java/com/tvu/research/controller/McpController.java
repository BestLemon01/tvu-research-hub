package com.tvu.research.controller;

import com.tvu.research.dto.request.McpRequest;
import com.tvu.research.dto.response.McpResponse;
import com.tvu.research.security.RoleConstants;
import com.tvu.research.service.IMcpService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/mcp")
@RequiredArgsConstructor
@Tag(name = "MCP JSON-RPC Control Plane", description = "Controlled read-only/dry-run MCP tool server (tools/list, tools/call)")
public class McpController {

    private final IMcpService mcpService;

    @Operation(summary = "Execute JSON-RPC 2.0 MCP method (tools/list, tools/call)")
    @PreAuthorize(RoleConstants.HAS_ANY_ROLE)
    @PostMapping
    public ResponseEntity<McpResponse> invoke(@Valid @RequestBody McpRequest request) {
        return ResponseEntity.ok(mcpService.handle(request));
    }
}
