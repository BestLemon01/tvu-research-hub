package com.tvu.research.controller;

import com.tvu.research.dto.ApiResponse;
import com.tvu.research.dto.request.CreateResearchOutputRequest;
import com.tvu.research.dto.response.ResearchOutputResponse;
import com.tvu.research.entity.enums.HemisSheet;
import com.tvu.research.security.RoleConstants;
import com.tvu.research.service.IQd287HemisService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

@RestController
@RequestMapping("/api/v1/research-outputs")
@RequiredArgsConstructor
@Tag(name = "QĐ 287 & HEMIS", description = "Deterministic NCKH hour conversion, approval, and formula-safe HEMIS CSV export")
public class Qd287HemisController {

    private final IQd287HemisService qd287HemisService;

    @Operation(summary = "List research output records for QĐ 287 and HEMIS")
    @PreAuthorize(RoleConstants.HAS_ANY_ROLE)
    @GetMapping
    public ResponseEntity<ApiResponse<List<ResearchOutputResponse>>> list() {
        return ResponseEntity.ok(ApiResponse.ok(qd287HemisService.listOutputs()));
    }

    @Operation(summary = "Declare a research output (hours calculated deterministically on server)")
    @PreAuthorize(RoleConstants.HAS_PI_OR_RESEARCH)
    @PostMapping
    public ResponseEntity<ApiResponse<ResearchOutputResponse>> create(
            @Valid @RequestBody CreateResearchOutputRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Đã khai báo sản phẩm KH&CN chờ thẩm định", qd287HemisService.createOutput(request)));
    }

    @Operation(summary = "Approve research output QĐ 287 hours (Research Manager only)")
    @PreAuthorize(RoleConstants.HAS_RESEARCH_MANAGER)
    @PostMapping("/{id}/approve")
    public ResponseEntity<ApiResponse<ResearchOutputResponse>> approve(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Đã thẩm định đạt giờ NCKH QĐ 287", qd287HemisService.approveOutput(id)));
    }

    @Operation(summary = "Export HEMIS CSV with UTF-8 BOM and formula-injection defense")
    @PreAuthorize(RoleConstants.HAS_RESEARCH_OR_EXEC)
    @GetMapping("/export-csv")
    public ResponseEntity<byte[]> exportCsv(@RequestParam(defaultValue = "BBKH") HemisSheet sheet) {
        byte[] csv = qd287HemisService.exportHemisCsv(sheet);
        String filename = "HEMIS_TVU_Sheet_" + sheet.name() + "_" + LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")).getYear() + ".csv";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
                .body(csv);
    }
}
