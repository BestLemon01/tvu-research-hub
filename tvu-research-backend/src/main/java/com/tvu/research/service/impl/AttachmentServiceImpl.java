package com.tvu.research.service.impl;

import com.tvu.research.config.StorageProperties;
import com.tvu.research.dto.response.AttachmentResponse;
import com.tvu.research.entity.AttachmentEntity;
import com.tvu.research.entity.JournalManuscriptEntity;
import com.tvu.research.entity.ResearchOutputEntity;
import com.tvu.research.entity.ResearchProjectEntity;
import com.tvu.research.entity.enums.AttachmentEntityType;
import com.tvu.research.entity.enums.OutputStatus;
import com.tvu.research.entity.enums.Qd402Stage;
import com.tvu.research.entity.enums.RecordLifecycleStatus;
import com.tvu.research.entity.enums.UserRole;
import com.tvu.research.exception.BusinessRuleException;
import com.tvu.research.exception.ResourceNotFoundException;
import com.tvu.research.repository.AttachmentRepository;
import com.tvu.research.repository.JournalManuscriptRepository;
import com.tvu.research.repository.ResearchOutputRepository;
import com.tvu.research.repository.ResearchProjectRepository;
import com.tvu.research.security.ModuleAccess;
import com.tvu.research.security.SecurityUtils;
import com.tvu.research.security.UserPrincipal;
import com.tvu.research.service.IAttachmentService;
import com.tvu.research.service.IAuditService;
import com.tvu.research.service.IObjectStorageClient;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AttachmentServiceImpl implements IAttachmentService {

    private static final Map<String, String> ALLOWED_EXTENSIONS = Map.of(
            "pdf", "application/pdf",
            "docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "doc", "application/msword",
            "png", "image/png",
            "jpg", "image/jpeg",
            "jpeg", "image/jpeg",
            "txt", "text/plain; charset=UTF-8"
    );

    private final AttachmentRepository attachmentRepository;
    private final ResearchProjectRepository projectRepository;
    private final JournalManuscriptRepository manuscriptRepository;
    private final ResearchOutputRepository outputRepository;
    private final IObjectStorageClient objectStorageClient;
    private final StorageProperties storageProperties;
    private final IAuditService auditService;

    @Override
    @Transactional(readOnly = true)
    public List<AttachmentResponse> listAttachments(String rawEntityType, Long entityId) {
        AttachmentEntityType type = parseType(rawEntityType);
        verifyParentAccess(type, entityId, false);
        return attachmentRepository.findAllByEntityTypeAndEntityIdAndDeletedFalseOrderByIdDesc(type, entityId)
                .stream()
                .map(AttachmentResponse::from)
                .toList();
    }

    @Override
    @Transactional
    public AttachmentResponse uploadAttachment(String rawEntityType, Long entityId, MultipartFile file) {
        AttachmentEntityType type = parseType(rawEntityType);
        String targetCode = verifyParentAccess(type, entityId, true);

        if (file == null || file.isEmpty()) {
            throw new BusinessRuleException("Vui lòng chọn tệp minh chứng để tải lên.");
        }
        long maxBytes = storageProperties.getMaxFileSizeBytes();
        if (file.getSize() > maxBytes) {
            throw new BusinessRuleException("Dung lượng tệp vượt giới hạn tối đa " + (maxBytes / (1024 * 1024)) + " MB.");
        }

        String sanitizedName = sanitizeFilename(file.getOriginalFilename());
        String ext = extractExtension(sanitizedName);
        String canonicalContentType = ALLOWED_EXTENSIONS.get(ext);
        if (canonicalContentType == null) {
            throw new BusinessRuleException(
                    "Định dạng tệp ." + ext + " không được hỗ trợ. Chỉ cho phép: .pdf, .docx, .doc, .png, .jpg, .jpeg, .txt."
            );
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new BusinessRuleException("Không thể đọc nội dung tệp tải lên.");
        }
        if (bytes.length == 0) {
            throw new BusinessRuleException("Tệp tải lên không có nội dung.");
        }
        validateMagicBytes(ext, bytes);

        String relativeKey = type.name().toLowerCase(Locale.ROOT) + "/" + entityId + "/"
                + UUID.randomUUID().toString().replace("-", "") + "." + ext;
        IObjectStorageClient.StoredObject stored = objectStorageClient.putObject(relativeKey, bytes, canonicalContentType);

        UserPrincipal current = SecurityUtils.currentUser();
        AttachmentEntity saved = attachmentRepository.save(AttachmentEntity.builder()
                .entityType(type)
                .entityId(entityId)
                .originalFilename(sanitizedName)
                .contentType(canonicalContentType)
                .sizeBytes(bytes.length)
                .storageProvider(stored.provider())
                .storageKey(stored.storageKey())
                .uploadedBy(current.getUsername())
                .build());

        auditService.record(
                moduleLabel(type),
                targetCode,
                "Tải lên tệp minh chứng gốc (" + stored.provider() + ")",
                sanitizedName + " (" + bytes.length + " bytes)"
        );
        return AttachmentResponse.from(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public DownloadedAttachment downloadAttachment(Long attachmentId) {
        AttachmentEntity entity = attachmentRepository.findByIdAndDeletedFalse(attachmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tệp minh chứng ID=" + attachmentId));
        verifyParentAccess(entity.getEntityType(), entity.getEntityId(), false);
        byte[] bytes = objectStorageClient.getObject(entity.getStorageProvider(), entity.getStorageKey());
        return new DownloadedAttachment(entity.getOriginalFilename(), entity.getContentType(), bytes);
    }

    @Override
    @Transactional
    public void deleteAttachment(Long attachmentId) {
        AttachmentEntity entity = attachmentRepository.findByIdAndDeletedFalse(attachmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tệp minh chứng ID=" + attachmentId));
        String targetCode = verifyParentAccess(entity.getEntityType(), entity.getEntityId(), true);

        objectStorageClient.deleteObject(entity.getStorageProvider(), entity.getStorageKey());
        entity.setDeleted(true);
        entity.setActive(false);
        attachmentRepository.save(entity);

        auditService.record(
                moduleLabel(entity.getEntityType()),
                targetCode,
                "Xóa tệp minh chứng đính kèm",
                entity.getOriginalFilename()
        );
    }

    private String verifyParentAccess(AttachmentEntityType type, Long entityId, boolean writeAccess) {
        UserPrincipal current = SecurityUtils.currentUser();
        boolean isPi = current.getRole() == UserRole.PI;

        return switch (type) {
            case PROJECT -> {
                if (!ModuleAccess.canReadProjects(current.getRole())) {
                    throw new AccessDeniedException("Vai trò hiện tại không được truy cập hồ sơ đề tài của Phòng KH,CN&ĐMST.");
                }
                ResearchProjectEntity project = projectRepository.findByIdAndDeletedFalse(entityId)
                        .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đề tài ID=" + entityId));
                if (isPi && !current.getUsername().equalsIgnoreCase(project.getOwnerUsername())) {
                    throw new AccessDeniedException("Bạn chỉ được truy cập tệp minh chứng của đề tài do mình làm chủ nhiệm.");
                }
                if (writeAccess) {
                    if (current.getRole() != UserRole.PI && current.getRole() != UserRole.RESEARCH_SPECIALIST) {
                        throw new AccessDeniedException("Chỉ Chủ nhiệm đề tài hoặc Chuyên viên Phòng KH,CN&ĐMST mới có quyền thay đổi tệp minh chứng đề tài.");
                    }
                    if (project.effectiveLifecycleStatus() != RecordLifecycleStatus.ACTIVE) {
                        throw new BusinessRuleException("Đề tài đã kết thúc (" + project.effectiveLifecycleStatus().getLabel() + "), không thể thay đổi tệp đính kèm.");
                    }
                    if (project.getStage() == Qd402Stage.LUU_TRU) {
                        throw new BusinessRuleException("Đề tài đã Lưu trữ, không thể thêm/xóa tệp minh chứng.");
                    }
                    if (isPi && project.getStage().getOrder() >= Qd402Stage.NGHIEM_THU.getOrder()) {
                        throw new BusinessRuleException("Đề tài đã ở giai đoạn " + project.getStage().getLabel() + ", chủ nhiệm không thể thay đổi tệp minh chứng.");
                    }
                }
                yield project.getCode();
            }
            case MANUSCRIPT -> {
                if (!ModuleAccess.canReadJournal(current.getRole())) {
                    throw new AccessDeniedException("Vai trò hiện tại không được truy cập hồ sơ của Tạp chí Khoa học.");
                }
                JournalManuscriptEntity ms = manuscriptRepository.findByIdAndDeletedFalse(entityId)
                        .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bản thảo ID=" + entityId));
                if (isPi && !current.getUsername().equalsIgnoreCase(ms.getOwnerUsername())) {
                    throw new AccessDeniedException("Bạn chỉ được truy cập tệp đính kèm của bản thảo do chính mình nộp.");
                }
                if (writeAccess) {
                    if (current.getRole() != UserRole.PI && current.getRole() != UserRole.JOURNAL_SPECIALIST) {
                        throw new AccessDeniedException("Chỉ Tác giả hoặc Chuyên viên Tạp chí Khoa học mới có quyền thay đổi tệp đính kèm của bản thảo Tạp chí.");
                    }
                    if (ms.effectiveLifecycleStatus() != RecordLifecycleStatus.ACTIVE) {
                        throw new BusinessRuleException("Bản thảo đã kết thúc (" + ms.effectiveLifecycleStatus().getLabel() + "), không thể thay đổi tệp đính kèm.");
                    }
                    if (ms.getStep() >= 12) {
                        throw new BusinessRuleException("Bản thảo đã xuất bản ở Bước 12, không thể thêm/xóa tệp đính kèm.");
                    }
                    if (isPi && ms.getStep() >= 10) {
                        throw new BusinessRuleException("Bản thảo đã từ Bước 10 trở lên, tác giả không thể thay đổi tệp đính kèm.");
                    }
                }
                yield ms.getCode();
            }
            case OUTPUT -> {
                if (!ModuleAccess.canReadProjects(current.getRole())) {
                    throw new AccessDeniedException("Vai trò hiện tại không được truy cập hồ sơ quy đổi giờ NCKH của Phòng KH,CN&ĐMST.");
                }
                ResearchOutputEntity out = outputRepository.findByIdAndDeletedFalse(entityId)
                        .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm QĐ 287 ID=" + entityId));
                if (isPi && !current.getUsername().equalsIgnoreCase(out.getOwnerUsername())
                        && !current.getLecturerCode().equalsIgnoreCase(out.getLecturerCode())) {
                    throw new AccessDeniedException("Bạn chỉ được truy cập tệp minh chứng QĐ 287 của chính mình.");
                }
                if (writeAccess) {
                    if (current.getRole() != UserRole.PI && current.getRole() != UserRole.RESEARCH_SPECIALIST) {
                        throw new AccessDeniedException("Chỉ Giảng viên sở hữu hoặc Chuyên viên Phòng KH,CN&ĐMST mới có quyền thay đổi tệp minh chứng QĐ 287.");
                    }
                    if (out.getStatus() == OutputStatus.DA_THAM_DINH) {
                        throw new BusinessRuleException("Sản phẩm QĐ 287 đã thẩm định đạt, không thể thêm/xóa minh chứng.");
                    }
                }
                yield "QD287-" + out.getId();
            }
        };
    }

    private AttachmentEntityType parseType(String raw) {
        try {
            return AttachmentEntityType.fromInput(raw);
        } catch (IllegalArgumentException ex) {
            throw new BusinessRuleException(ex.getMessage());
        }
    }

    private String sanitizeFilename(String raw) {
        String name = StringUtils.hasText(raw) ? raw.trim() : "document.bin";
        int slash = Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\'));
        if (slash >= 0) {
            name = name.substring(slash + 1);
        }
        name = name.replaceAll("[\\r\\n\\t\\x00-\\x1F\"<>|:*?]", "_");
        if (name.length() > 200) {
            String ext = extractExtension(name);
            name = name.substring(0, 190) + (ext.isEmpty() ? "" : "." + ext);
        }
        return name.isBlank() ? "document.bin" : name;
    }

    private String extractExtension(String filename) {
        int dot = filename.lastIndexOf('.');
        if (dot < 0 || dot == filename.length() - 1) {
            return "";
        }
        return filename.substring(dot + 1).toLowerCase(Locale.ROOT);
    }

    private void validateMagicBytes(String ext, byte[] bytes) {
        boolean valid = switch (ext) {
            case "pdf" -> bytes.length >= 4 && bytes[0] == '%' && bytes[1] == 'P' && bytes[2] == 'D' && bytes[3] == 'F';
            case "docx" -> bytes.length >= 2 && bytes[0] == 'P' && bytes[1] == 'K';
            case "doc" -> bytes.length >= 4
                    && (bytes[0] & 0xFF) == 0xD0 && (bytes[1] & 0xFF) == 0xCF
                    && (bytes[2] & 0xFF) == 0x11 && (bytes[3] & 0xFF) == 0xE0;
            case "png" -> bytes.length >= 4
                    && (bytes[0] & 0xFF) == 0x89 && bytes[1] == 'P' && bytes[2] == 'N' && bytes[3] == 'G';
            case "jpg", "jpeg" -> bytes.length >= 3
                    && (bytes[0] & 0xFF) == 0xFF && (bytes[1] & 0xFF) == 0xD8 && (bytes[2] & 0xFF) == 0xFF;
            case "txt" -> true;
            default -> false;
        };
        if (!valid) {
            throw new BusinessRuleException("Nội dung tệp không khớp với định dạng ." + ext + " (kiểm tra chữ ký nhị phân thất bại).");
        }
    }

    private String moduleLabel(AttachmentEntityType type) {
        return switch (type) {
            case PROJECT -> "Đề tài QĐ 402";
            case MANUSCRIPT -> "Tạp chí 12 bước";
            case OUTPUT -> "QĐ 287 & HEMIS";
        };
    }
}
