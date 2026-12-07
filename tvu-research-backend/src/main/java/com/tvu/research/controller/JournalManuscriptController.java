package com.tvu.research.controller;

import com.tvu.research.dto.ApiResponse;
import com.tvu.research.dto.request.AssignReviewerRequest;
import com.tvu.research.dto.request.CloseRecordRequest;
import com.tvu.research.dto.request.CreateManuscriptRequest;
import com.tvu.research.dto.request.ManuscriptReviewSynthesisRequest;
import com.tvu.research.dto.request.PublishDoiRequest;
import com.tvu.research.dto.request.UpdateManuscriptRequest;
import com.tvu.research.dto.request.UpdateManuscriptStepRequest;
import com.tvu.research.dto.request.UpsertReviewerRequest;
import com.tvu.research.dto.response.AuditLogResponse;
import com.tvu.research.dto.response.JournalManuscriptResponse;
import com.tvu.research.dto.response.ReviewerResponse;
import com.tvu.research.security.RoleConstants;
import com.tvu.research.service.ICrossrefService;
import com.tvu.research.service.IJournalService;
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
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@Tag(name = "12-Step Journal & Reviewers", description = "Editorial workflow, COI-checked reviewer assignment, Crossref DOI check, and Chiều 2 sync")
public class JournalManuscriptController {

    private final IJournalService journalService;
    private final ICrossrefService crossrefService;

    @Operation(summary = "List journal manuscripts")
    @PreAuthorize(RoleConstants.HAS_JOURNAL_READER)
    @GetMapping("/manuscripts")
    public ResponseEntity<ApiResponse<List<JournalManuscriptResponse>>> listManuscripts() {
        return ResponseEntity.ok(ApiResponse.ok(journalService.listManuscripts()));
    }

    @Operation(summary = "List reviewer database")
    @PreAuthorize(RoleConstants.HAS_JOURNAL_STAFF)
    @GetMapping("/reviewers")
    public ResponseEntity<ApiResponse<List<ReviewerResponse>>> listReviewers() {
        return ResponseEntity.ok(ApiResponse.ok(journalService.listReviewers()));
    }

    @Operation(summary = "Submit a new journal manuscript")
    @PreAuthorize(RoleConstants.HAS_PI_OR_JOURNAL_SPECIALIST)
    @PostMapping("/manuscripts")
    public ResponseEntity<ApiResponse<JournalManuscriptResponse>> createManuscript(
            @Valid @RequestBody CreateManuscriptRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Đã tiếp nhận bản thảo mới", journalService.createManuscript(request)));
    }

    @Operation(summary = "Update manuscript title/content (owning PI or Journal Specialist)")
    @PreAuthorize(RoleConstants.HAS_PI_OR_JOURNAL_SPECIALIST)
    @PutMapping("/manuscripts/{id}")
    public ResponseEntity<ApiResponse<JournalManuscriptResponse>> updateManuscript(
            @PathVariable Long id,
            @Valid @RequestBody UpdateManuscriptRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Đã cập nhật nội dung bản thảo", journalService.updateManuscript(id, request)));
    }

    @Operation(summary = "Update editorial step with state-machine and role-split guard (Specialist steps 1-9/11, Editor-in-Chief step 9->10)")
    @PreAuthorize(RoleConstants.HAS_JOURNAL_STAFF)
    @PatchMapping("/manuscripts/{id}/step")
    public ResponseEntity<ApiResponse<JournalManuscriptResponse>> updateStep(
            @PathVariable Long id,
            @Valid @RequestBody UpdateManuscriptStepRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Đã cập nhật tiến độ bản thảo", journalService.updateStep(id, request)));
    }

    @Operation(summary = "Assign peer reviewer with deterministic COI check (Journal Specialist only)")
    @PreAuthorize(RoleConstants.HAS_JOURNAL_SPECIALIST)
    @PostMapping("/manuscripts/{id}/assign-reviewer")
    public ResponseEntity<ApiResponse<JournalManuscriptResponse>> assignReviewer(
            @PathVariable Long id,
            @Valid @RequestBody AssignReviewerRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Đã phân công chuyên gia phản biện", journalService.assignReviewer(id, request)));
    }

    @Operation(summary = "Unassign a peer reviewer from a manuscript before Step 10 (Journal Specialist only)")
    @PreAuthorize(RoleConstants.HAS_JOURNAL_SPECIALIST)
    @DeleteMapping("/manuscripts/{id}/reviewers/{reviewerId}")
    public ResponseEntity<ApiResponse<JournalManuscriptResponse>> unassignReviewer(
            @PathVariable Long id,
            @PathVariable Long reviewerId
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Đã gỡ phân công chuyên gia phản biện", journalService.unassignReviewer(id, reviewerId)));
    }

    @Operation(summary = "Record blinded peer-review synthesis & round recommendation (Journal Specialist only)")
    @PreAuthorize(RoleConstants.HAS_JOURNAL_SPECIALIST)
    @PostMapping("/manuscripts/{id}/review-synthesis")
    public ResponseEntity<ApiResponse<JournalManuscriptResponse>> saveReviewSynthesis(
            @PathVariable Long id,
            @Valid @RequestBody ManuscriptReviewSynthesisRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Đã lưu tổng hợp ý kiến phản biện ẩn danh", journalService.saveReviewSynthesis(id, request)));
    }

    @Operation(summary = "Get per-manuscript timeline (double-blind redacted & IDOR protected for PI)")
    @PreAuthorize(RoleConstants.HAS_JOURNAL_READER)
    @GetMapping("/manuscripts/{id}/timeline")
    public ResponseEntity<ApiResponse<List<AuditLogResponse>>> getManuscriptTimeline(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(journalService.getTimeline(id)));
    }

    @Operation(summary = "Two-way sync Chiều 2: publish DOI at step 12, update linked project, and stage QĐ 287/HEMIS output (Journal Manager only)")
    @PreAuthorize(RoleConstants.HAS_JOURNAL_MANAGER)
    @PostMapping("/manuscripts/{id}/publish-doi")
    public ResponseEntity<ApiResponse<JournalManuscriptResponse>> publishDoi(
            @PathVariable Long id,
            @Valid @RequestBody PublishDoiRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Liên thông Chiều 2 hoàn tất", journalService.publishAndSyncDoi(id, request)));
    }

    @Operation(summary = "Verify DOI syntax and existence via Crossref REST API")
    @PreAuthorize(RoleConstants.HAS_ANY_ROLE)
    @GetMapping("/manuscripts/verify-doi")
    public ResponseEntity<ApiResponse<ICrossrefService.CrossrefVerificationResult>> verifyDoi(@RequestParam String doi) {
        return ResponseEntity.ok(ApiResponse.ok(crossrefService.verifyDoi(doi)));
    }

    @Operation(summary = "Reject a journal manuscript with reason (Journal Manager only)")
    @PreAuthorize(RoleConstants.HAS_JOURNAL_MANAGER)
    @PostMapping("/manuscripts/{id}/reject")
    public ResponseEntity<ApiResponse<JournalManuscriptResponse>> rejectManuscript(
            @PathVariable Long id,
            @Valid @RequestBody CloseRecordRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Đã từ chối đăng bản thảo", journalService.rejectManuscript(id, request)));
    }

    @Operation(summary = "Withdraw a journal manuscript (owning PI before step 10, or Journal Manager)")
    @PreAuthorize(RoleConstants.HAS_PI_OR_JOURNAL_MANAGER)
    @PostMapping("/manuscripts/{id}/withdraw")
    public ResponseEntity<ApiResponse<JournalManuscriptResponse>> withdrawManuscript(
            @PathVariable Long id,
            @Valid @RequestBody CloseRecordRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Đã rút bản thảo bài báo", journalService.withdrawManuscript(id, request)));
    }

    @Operation(summary = "Create a peer reviewer profile (Journal Specialist only)")
    @PreAuthorize(RoleConstants.HAS_JOURNAL_SPECIALIST)
    @PostMapping("/reviewers")
    public ResponseEntity<ApiResponse<ReviewerResponse>> createReviewer(
            @Valid @RequestBody UpsertReviewerRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Đã thêm chuyên gia phản biện mới", journalService.createReviewer(request)));
    }

    @Operation(summary = "Update a peer reviewer profile (Journal Specialist only)")
    @PreAuthorize(RoleConstants.HAS_JOURNAL_SPECIALIST)
    @PutMapping("/reviewers/{id}")
    public ResponseEntity<ApiResponse<ReviewerResponse>> updateReviewer(
            @PathVariable Long id,
            @Valid @RequestBody UpsertReviewerRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Đã cập nhật chuyên gia phản biện", journalService.updateReviewer(id, request)));
    }

    @Operation(summary = "Delete an unused peer reviewer profile (Journal Specialist only)")
    @PreAuthorize(RoleConstants.HAS_JOURNAL_SPECIALIST)
    @DeleteMapping("/reviewers/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteReviewer(@PathVariable Long id) {
        journalService.deleteReviewer(id);
        return ResponseEntity.ok(ApiResponse.ok("Đã xóa chuyên gia phản biện", null));
    }
}
