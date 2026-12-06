package com.tvu.research.controller;

import com.tvu.research.dto.ApiResponse;
import com.tvu.research.dto.request.ProposalDecisionRequest;
import com.tvu.research.dto.response.AiProposalResponse;
import com.tvu.research.security.RoleConstants;
import com.tvu.research.service.IAiProposalService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/ai-proposals")
@RequiredArgsConstructor
@Tag(name = "AI Proposals (Human-in-the-Loop)", description = "Dry-run AI proposals requiring explicit human confirmation before mutating state")
public class AiProposalController {

    private final IAiProposalService aiProposalService;

    @Operation(summary = "List AI proposals")
    @PreAuthorize(RoleConstants.HAS_STAFF_OR_EXEC)
    @GetMapping
    public ResponseEntity<ApiResponse<List<AiProposalResponse>>> list() {
        return ResponseEntity.ok(ApiResponse.ok(aiProposalService.listProposals()));
    }

    @Operation(summary = "Confirm and apply a PENDING AI proposal (role-restricted)")
    @PreAuthorize(RoleConstants.HAS_APPROVER_ROLE)
    @PostMapping("/{id}/confirm")
    public ResponseEntity<ApiResponse<AiProposalResponse>> confirm(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) ProposalDecisionRequest request
    ) {
        String note = request != null ? request.getNote() : null;
        return ResponseEntity.ok(ApiResponse.ok("Đã xác nhận áp dụng đề xuất AI", aiProposalService.confirmProposal(id, note)));
    }

    @Operation(summary = "Reject a PENDING AI proposal (role-restricted)")
    @PreAuthorize(RoleConstants.HAS_APPROVER_ROLE)
    @PostMapping("/{id}/reject")
    public ResponseEntity<ApiResponse<AiProposalResponse>> reject(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) ProposalDecisionRequest request
    ) {
        String note = request != null ? request.getNote() : null;
        return ResponseEntity.ok(ApiResponse.ok("Đã từ chối đề xuất AI", aiProposalService.rejectProposal(id, note)));
    }
}
