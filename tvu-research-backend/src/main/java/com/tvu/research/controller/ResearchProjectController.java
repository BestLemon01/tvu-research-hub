package com.tvu.research.controller;

import com.tvu.research.dto.ApiResponse;
import com.tvu.research.dto.request.CloseRecordRequest;
import com.tvu.research.dto.request.CreateProjectRequest;
import com.tvu.research.dto.request.ExtensionDecisionRequest;
import com.tvu.research.dto.request.ExtensionRequestDto;
import com.tvu.research.dto.request.ProjectDecisionRequest;
import com.tvu.research.dto.request.UpdateChecklistItemRequest;
import com.tvu.research.dto.request.UpdateProjectRequest;
import com.tvu.research.dto.response.AuditLogResponse;
import com.tvu.research.dto.response.JournalManuscriptResponse;
import com.tvu.research.dto.response.ResearchProjectResponse;
import com.tvu.research.security.RoleConstants;
import com.tvu.research.service.IProjectService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/research-projects")
@RequiredArgsConstructor
@Tag(name = "QĐ 402 Research Projects", description = "7-stage university research project lifecycle and Chiều 1 sync")
public class ResearchProjectController {

    private final IProjectService projectService;

    @Operation(summary = "List research projects")
    @PreAuthorize(RoleConstants.HAS_PROJECT_READER)
    @GetMapping
    public ResponseEntity<ApiResponse<List<ResearchProjectResponse>>> list(
            @RequestParam(defaultValue = "false") boolean mineOnly
    ) {
        return ResponseEntity.ok(ApiResponse.ok(projectService.listProjects(mineOnly)));
    }

    @Operation(summary = "Get a research project by ID")
    @PreAuthorize(RoleConstants.HAS_PROJECT_READER)
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ResearchProjectResponse>> getById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(projectService.getProject(id)));
    }

    @Operation(summary = "Register a new QĐ 402 research project")
    @PreAuthorize(RoleConstants.HAS_PI_OR_RESEARCH_SPECIALIST)
    @PostMapping
    public ResponseEntity<ApiResponse<ResearchProjectResponse>> create(
            @Valid @RequestBody CreateProjectRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Đã tiếp nhận hồ sơ đề tài mới", projectService.createProject(request)));
    }

    @Operation(summary = "Update project dossier / metadata (owning PI or Research Specialist)")
    @PreAuthorize(RoleConstants.HAS_PI_OR_RESEARCH_SPECIALIST)
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ResearchProjectResponse>> update(
            @PathVariable Long id,
            @Valid @RequestBody UpdateProjectRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Đã cập nhật hồ sơ đề tài", projectService.updateProject(id, request)));
    }

    @Operation(summary = "Update a QĐ 402 checklist component status/note (Research Specialist only)")
    @PreAuthorize(RoleConstants.HAS_RESEARCH_SPECIALIST)
    @PatchMapping("/{id}/checklist/{itemCode}")
    public ResponseEntity<ApiResponse<ResearchProjectResponse>> updateChecklistItem(
            @PathVariable Long id,
            @PathVariable String itemCode,
            @Valid @RequestBody UpdateChecklistItemRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Đã cập nhật thành phần hồ sơ QĐ 402",
                projectService.updateChecklistItem(id, itemCode, request)));
    }

    @Operation(summary = "Approve and advance project to the next QĐ 402 stage (Research Manager only)")
    @PreAuthorize(RoleConstants.HAS_RESEARCH_MANAGER)
    @PostMapping("/{id}/advance-stage")
    public ResponseEntity<ApiResponse<ResearchProjectResponse>> advanceStage(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) ProjectDecisionRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Đã phê duyệt chuyển giai đoạn đề tài", projectService.advanceStage(id, request)));
    }

    @Operation(summary = "Request deadline extension for a QĐ 402 project (owning PI or Research Specialist)")
    @PreAuthorize(RoleConstants.HAS_PI_OR_RESEARCH_SPECIALIST)
    @PostMapping("/{id}/request-extension")
    public ResponseEntity<ApiResponse<ResearchProjectResponse>> requestExtension(
            @PathVariable Long id,
            @Valid @RequestBody ExtensionRequestDto request
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Đã gửi đề nghị gia hạn đề tài", projectService.requestExtension(id, request)));
    }

    @Operation(summary = "Approve or reject a pending deadline extension (Research Manager only)")
    @PreAuthorize(RoleConstants.HAS_RESEARCH_MANAGER)
    @PostMapping("/{id}/decide-extension")
    public ResponseEntity<ApiResponse<ResearchProjectResponse>> decideExtension(
            @PathVariable Long id,
            @Valid @RequestBody ExtensionDecisionRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                request.isApprove() ? "Đã phê duyệt gia hạn đề tài" : "Đã từ chối đề nghị gia hạn",
                projectService.decideExtension(id, request)
        ));
    }

    @Operation(summary = "Get per-project chronological decision timeline (PI IDOR protected)")
    @PreAuthorize(RoleConstants.HAS_PROJECT_READER)
    @GetMapping("/{id}/timeline")
    public ResponseEntity<ApiResponse<List<AuditLogResponse>>> getTimeline(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(projectService.getTimeline(id)));
    }

    @Operation(summary = "Request dossier revision using Form TMP-04 (Research Specialist or Manager)")
    @PreAuthorize(RoleConstants.HAS_RESEARCH_STAFF)
    @PostMapping("/{id}/request-revision")
    public ResponseEntity<ApiResponse<ResearchProjectResponse>> requestRevision(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) ProjectDecisionRequest request
    ) {
        String note = request != null ? request.getNote() : null;
        return ResponseEntity.ok(ApiResponse.ok("Đã ghi nhận yêu cầu bổ sung (Mẫu TMP-04)", projectService.requestRevision(id, note)));
    }

    @Operation(summary = "Two-way sync Chiều 1: transfer accepted project metadata to Journal Manuscript (requires Nghiệm thu+)")
    @PreAuthorize(RoleConstants.HAS_RESEARCH_STAFF)
    @PostMapping("/{id}/sync-to-journal")
    public ResponseEntity<ApiResponse<JournalManuscriptResponse>> syncToJournal(@PathVariable Long id) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Liên thông Chiều 1 thành công", projectService.syncProjectToJournal(id)));
    }

    @Operation(summary = "Reject / fail a QĐ 402 research project with explicit reason (Research Manager only)")
    @PreAuthorize(RoleConstants.HAS_RESEARCH_MANAGER)
    @PostMapping("/{id}/reject")
    public ResponseEntity<ApiResponse<ResearchProjectResponse>> reject(
            @PathVariable Long id,
            @Valid @RequestBody CloseRecordRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Đã từ chối hồ sơ đề tài", projectService.rejectProject(id, request)));
    }

    @Operation(summary = "Withdraw a QĐ 402 research project (owning PI before Nghiệm thu, or Research Manager)")
    @PreAuthorize(RoleConstants.HAS_PI_OR_RESEARCH_MANAGER)
    @PostMapping("/{id}/withdraw")
    public ResponseEntity<ApiResponse<ResearchProjectResponse>> withdraw(
            @PathVariable Long id,
            @Valid @RequestBody CloseRecordRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Đã rút hồ sơ đề tài", projectService.withdrawProject(id, request)));
    }
}
