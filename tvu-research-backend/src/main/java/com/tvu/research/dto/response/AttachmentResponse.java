package com.tvu.research.dto.response;

import com.tvu.research.entity.AttachmentEntity;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class AttachmentResponse {

    private final Long id;
    private final String entityType;
    private final Long entityId;
    private final String originalFilename;
    private final String contentType;
    private final long sizeBytes;
    private final String storageProvider;
    private final String uploadedBy;
    private final String uploadedAt;

    public static AttachmentResponse from(AttachmentEntity entity) {
        return AttachmentResponse.builder()
                .id(entity.getId())
                .entityType(entity.getEntityType().name())
                .entityId(entity.getEntityId())
                .originalFilename(entity.getOriginalFilename())
                .contentType(entity.getContentType())
                .sizeBytes(entity.getSizeBytes())
                .storageProvider(entity.getStorageProvider())
                .uploadedBy(entity.getUploadedBy())
                .uploadedAt(entity.getCreatedAt() != null ? entity.getCreatedAt().toString() : null)
                .build();
    }
}
