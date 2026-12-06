package com.tvu.research.controller;

import com.tvu.research.dto.ApiResponse;
import com.tvu.research.dto.request.AiAnalyzeRequest;
import com.tvu.research.dto.response.AiAnalysisResponse;
import com.tvu.research.dto.response.AiRunResponse;
import com.tvu.research.security.RoleConstants;
import com.tvu.research.service.IAiOrchestratorService;
import com.tvu.research.service.IDocumentExtractService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/v1/ai")
@RequiredArgsConstructor
@Tag(name = "AI Control Plane", description = "PII-guarded single-call structured AI orchestration, document extraction, and AI run audit logs")
public class AiController {

    private final IAiOrchestratorService aiOrchestratorService;
    private final IDocumentExtractService documentExtractService;

    @Operation(summary = "Run PII-guarded structured AI analysis (single validated JSON + Markdown call)")
    @PreAuthorize(RoleConstants.HAS_ANY_ROLE)
    @PostMapping("/analyze")
    public ResponseEntity<ApiResponse<AiAnalysisResponse>> analyze(@Valid @RequestBody AiAnalyzeRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Phân tích AI hoàn tất", aiOrchestratorService.analyze(request)));
    }

    @Operation(summary = "Extract text from uploaded .docx, .pdf, .txt, or .md document")
    @PreAuthorize(RoleConstants.HAS_ANY_ROLE)
    @PostMapping(value = "/extract-document", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<IDocumentExtractService.ExtractedDocument>> extractDocument(
            @RequestPart("file") MultipartFile file
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Đã trích xuất nội dung tệp", documentExtractService.extractText(file)));
    }

    @Operation(summary = "Fetch latest persisted successful AI analysis for a target record (with PI IDOR and double-blind guards)")
    @PreAuthorize(RoleConstants.HAS_ANY_ROLE)
    @GetMapping("/runs/latest")
    public ResponseEntity<ApiResponse<AiAnalysisResponse>> getLatestRun(
            @RequestParam String taskType,
            @RequestParam(required = false) Long targetId
    ) {
        return ResponseEntity.ok(ApiResponse.ok(aiOrchestratorService.getLatestRun(taskType, targetId)));
    }

    @Operation(summary = "List immutable AI execution audit logs")
    @PreAuthorize(RoleConstants.HAS_STAFF_OR_EXEC)
    @GetMapping("/runs")
    public ResponseEntity<ApiResponse<List<AiRunResponse>>> listRuns() {
        return ResponseEntity.ok(ApiResponse.ok(aiOrchestratorService.listRecentRuns()));
    }
}
