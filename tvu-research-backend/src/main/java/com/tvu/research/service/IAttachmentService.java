package com.tvu.research.service;

import com.tvu.research.dto.response.AttachmentResponse;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface IAttachmentService {

    record DownloadedAttachment(String originalFilename, String contentType, byte[] bytes) {}

    List<AttachmentResponse> listAttachments(String entityType, Long entityId);

    AttachmentResponse uploadAttachment(String entityType, Long entityId, MultipartFile file);

    DownloadedAttachment downloadAttachment(Long attachmentId);

    void deleteAttachment(Long attachmentId);
}
