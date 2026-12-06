package com.tvu.research.controller;

import com.tvu.research.dto.ApiResponse;
import com.tvu.research.dto.response.AttachmentResponse;
import com.tvu.research.security.RoleConstants;
import com.tvu.research.service.IAttachmentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api/v1/attachments")
@RequiredArgsConstructor
@PreAuthorize(RoleConstants.HAS_ANY_ROLE)
@Tag(name = "Proof File Attachments", description = "Original proof document storage (Cloudflare R2 with local fallback)")
public class AttachmentController {

    private final IAttachmentService attachmentService;

    @Operation(summary = "List uploaded attachments for a PROJECT, MANUSCRIPT, or OUTPUT")
    @GetMapping
    public ResponseEntity<ApiResponse<List<AttachmentResponse>>> list(
            @RequestParam String entityType,
            @RequestParam Long entityId
    ) {
        return ResponseEntity.ok(ApiResponse.ok(attachmentService.listAttachments(entityType, entityId)));
    }

    @Operation(summary = "Upload an original proof file (.pdf, .docx, .doc, .png, .jpg, .txt up to 10MB)")
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<AttachmentResponse>> upload(
            @RequestParam String entityType,
            @RequestParam Long entityId,
            @RequestParam("file") MultipartFile file
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Đã tải lên tệp minh chứng gốc",
                        attachmentService.uploadAttachment(entityType, entityId, file)));
    }

    @Operation(summary = "Download an uploaded attachment with RBAC/IDOR enforcement")
    @GetMapping("/{id}/download")
    public ResponseEntity<byte[]> download(@PathVariable Long id) {
        IAttachmentService.DownloadedAttachment file = attachmentService.downloadAttachment(id);
        ContentDisposition disposition = ContentDisposition.attachment()
                .filename(file.originalFilename(), StandardCharsets.UTF_8)
                .build();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .header("X-Content-Type-Options", "nosniff")
                .contentType(MediaType.parseMediaType(file.contentType()))
                .contentLength(file.bytes().length)
                .body(file.bytes());
    }

    @Operation(summary = "Delete an uploaded attachment")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        attachmentService.deleteAttachment(id);
        return ResponseEntity.ok(ApiResponse.ok("Đã xóa tệp minh chứng", null));
    }
}
