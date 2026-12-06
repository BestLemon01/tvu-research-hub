package com.tvu.research.service.impl;

import com.tvu.research.dto.request.CloseRecordRequest;
import com.tvu.research.dto.request.CreateResearchOutputRequest;
import com.tvu.research.dto.request.UpdateResearchOutputRequest;
import com.tvu.research.dto.response.ResearchOutputResponse;
import com.tvu.research.entity.ResearchOutputEntity;
import com.tvu.research.entity.enums.*;
import com.tvu.research.exception.BusinessRuleException;
import com.tvu.research.exception.ResourceNotFoundException;
import com.tvu.research.repository.ResearchOutputRepository;
import com.tvu.research.security.SecurityUtils;
import com.tvu.research.security.UserPrincipal;
import com.tvu.research.service.IAuditService;
import com.tvu.research.service.IQd287HemisService;
import com.tvu.research.util.CsvExportUtil;
import com.tvu.research.util.Qd287CalculatorUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

@Service
@RequiredArgsConstructor
public class Qd287HemisServiceImpl implements IQd287HemisService {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final ResearchOutputRepository outputRepository;
    private final IAuditService auditService;

    @Override
    @Transactional(readOnly = true)
    public List<ResearchOutputResponse> listOutputs() {
        UserPrincipal current = SecurityUtils.currentUser();
        List<ResearchOutputEntity> records = current.getRole() == UserRole.PI
                ? outputRepository.findAllByOwnerUsernameIgnoreCaseAndDeletedFalseOrderByIdDesc(current.getUsername())
                : outputRepository.findAllByDeletedFalseOrderByIdDesc();
        return records.stream()
                .map(ResearchOutputResponse::from)
                .toList();
    }

    @Override
    @Transactional
    public ResearchOutputResponse createOutput(CreateResearchOutputRequest request) {
        UserPrincipal current = SecurityUtils.currentUser();
        Qd287Category category = Qd287Category.fromInput(request.getCategory());
        AuthorRole authorRole = AuthorRole.fromInput(request.getRole());
        int totalAuthors = Math.max(1, request.getTotalAuthors());
        BigDecimal convertedHours = Qd287CalculatorUtil.calculateHours(category, totalAuthors, authorRole);

        String lecturerName = current.getRole() == UserRole.PI
                ? current.getFullName()
                : request.getLecturerName().trim();
        String lecturerCode = current.getRole() == UserRole.PI
                ? current.getLecturerCode()
                : (StringUtils.hasText(request.getLecturerCode()) ? request.getLecturerCode().trim() : "GV-TVU-NEW");
        String unit = current.getRole() == UserRole.PI
                ? current.getUnit()
                : request.getUnit().trim();

        ResearchOutputEntity entity = ResearchOutputEntity.builder()
                .lecturerName(lecturerName)
                .lecturerCode(lecturerCode)
                .ownerUsername(current.getUsername())
                .unit(unit)
                .title(request.getTitle().trim())
                .category(category)
                .baseHours(category.getBaseHours())
                .totalAuthors(totalAuthors)
                .authorRole(authorRole)
                .convertedHours(convertedHours)
                .publicationYear(request.getYear() != null ? request.getYear() : LocalDate.now(VN_ZONE).getYear())
                .evidenceCode(StringUtils.hasText(request.getEvidenceCode())
                        ? request.getEvidenceCode().trim()
                        : "Chờ bổ sung minh chứng")
                .hemisSheet(category.getDefaultSheet())
                .sourceOrigin("Nhập trực tiếp")
                .status(OutputStatus.CHO_THAM_DINH)
                .build();

        ResearchOutputEntity saved = outputRepository.save(entity);
        auditService.record(
                "Quy đổi QĐ 287",
                saved.getLecturerCode(),
                "Khai báo sản phẩm NCKH quy đổi " + saved.getConvertedHours() + " giờ (" + saved.getCategory().getLabel() + ").",
                "Lưu vào sổ QĐ 287 ở trạng thái Chờ thẩm định"
        );
        return ResearchOutputResponse.from(saved);
    }

    @Override
    @Transactional
    public ResearchOutputResponse updateOutput(Long id, UpdateResearchOutputRequest request) {
        UserPrincipal current = SecurityUtils.currentUser();
        ResearchOutputEntity entity = outputRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm QĐ 287 ID=" + id));

        if (current.getRole() == UserRole.PI) {
            if (!current.getUsername().equalsIgnoreCase(entity.getOwnerUsername())) {
                throw new AccessDeniedException("Giảng viên chỉ được chỉnh sửa sản phẩm NCKH của chính mình.");
            }
            if (entity.getStatus() == OutputStatus.DA_THAM_DINH) {
                throw new BusinessRuleException("Sản phẩm đã thẩm định đạt, giảng viên không thể tự chỉnh sửa.");
            }
        }

        if (StringUtils.hasText(request.getTitle())) {
            entity.setTitle(request.getTitle().trim());
        }
        Qd287Category category = StringUtils.hasText(request.getCategory())
                ? Qd287Category.fromInput(request.getCategory())
                : entity.getCategory();
        AuthorRole authorRole = StringUtils.hasText(request.getRole())
                ? AuthorRole.fromInput(request.getRole())
                : entity.getAuthorRole();
        int totalAuthors = request.getTotalAuthors() != null
                ? Math.max(1, request.getTotalAuthors())
                : entity.getTotalAuthors();

        entity.setCategory(category);
        entity.setBaseHours(category.getBaseHours());
        entity.setTotalAuthors(totalAuthors);
        entity.setAuthorRole(authorRole);
        entity.setConvertedHours(Qd287CalculatorUtil.calculateHours(category, totalAuthors, authorRole));
        entity.setHemisSheet(category.getDefaultSheet());

        if (request.getYear() != null) {
            entity.setPublicationYear(request.getYear());
        }
        if (request.getEvidenceCode() != null) {
            entity.setEvidenceCode(StringUtils.hasText(request.getEvidenceCode())
                    ? request.getEvidenceCode().trim()
                    : "Chờ bổ sung minh chứng");
        }
        if (entity.getStatus() == OutputStatus.TU_CHOI) {
            entity.setStatus(OutputStatus.CHO_THAM_DINH);
            entity.setReviewNote(null);
        }

        ResearchOutputEntity saved = outputRepository.save(entity);
        auditService.record(
                "Quy đổi QĐ 287",
                saved.getLecturerCode(),
                "Cập nhật khai báo sản phẩm NCKH (" + saved.getConvertedHours() + " giờ).",
                current.getRole() == UserRole.PI ? "Giảng viên cập nhật & gửi thẩm định lại" : "Quản lý NCKH điều chỉnh bản ghi QĐ 287"
        );
        return ResearchOutputResponse.from(saved);
    }

    @Override
    @Transactional
    public ResearchOutputResponse approveOutput(Long id) {
        ResearchOutputEntity entity = outputRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm QĐ 287 ID=" + id));

        if (entity.getStatus() == OutputStatus.DA_THAM_DINH) {
            throw new BusinessRuleException("Sản phẩm này đã được thẩm định đạt trước đó.");
        }

        entity.setStatus(OutputStatus.DA_THAM_DINH);
        entity.setReviewNote(null);
        ResearchOutputEntity saved = outputRepository.save(entity);

        auditService.record(
                "Quy đổi QĐ 287",
                saved.getLecturerCode(),
                "Đề xuất quy đổi " + saved.getConvertedHours() + " giờ NCKH cho \"" + saved.getTitle() + "\".",
                "Xác nhận thẩm định đạt giờ NCKH QĐ 287"
        );
        return ResearchOutputResponse.from(saved);
    }

    @Override
    @Transactional
    public ResearchOutputResponse rejectOutput(Long id, CloseRecordRequest request) {
        ResearchOutputEntity entity = outputRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm QĐ 287 ID=" + id));
        if (entity.getStatus() == OutputStatus.DA_THAM_DINH) {
            throw new BusinessRuleException("Sản phẩm đã thẩm định đạt, không thể chuyển sang Yêu cầu bổ sung.");
        }
        String reason = request.getReason().trim();
        entity.setStatus(OutputStatus.TU_CHOI);
        entity.setReviewNote(reason);
        ResearchOutputEntity saved = outputRepository.save(entity);
        auditService.record(
                "Quy đổi QĐ 287",
                saved.getLecturerCode(),
                "Yêu cầu bổ sung / từ chối minh chứng cho \"" + saved.getTitle() + "\".",
                reason
        );
        return ResearchOutputResponse.from(saved);
    }

    @Override
    @Transactional
    public void deleteOutput(Long id) {
        UserPrincipal current = SecurityUtils.currentUser();
        ResearchOutputEntity entity = outputRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm QĐ 287 ID=" + id));
        if (current.getRole() == UserRole.PI) {
            if (!current.getUsername().equalsIgnoreCase(entity.getOwnerUsername())) {
                throw new AccessDeniedException("Giảng viên chỉ được xóa sản phẩm NCKH của chính mình.");
            }
            if (entity.getStatus() == OutputStatus.DA_THAM_DINH) {
                throw new BusinessRuleException("Sản phẩm đã thẩm định đạt, giảng viên không thể tự xóa.");
            }
        }
        entity.setDeleted(true);
        outputRepository.save(entity);
        auditService.record(
                "Quy đổi QĐ 287",
                entity.getLecturerCode(),
                "Xóa bản ghi khai báo sản phẩm \"" + entity.getTitle() + "\".",
                current.getRole() == UserRole.PI ? "Giảng viên hủy kê khai chưa duyệt" : "Quản lý NCKH xóa bản ghi QĐ 287"
        );
    }

    @Override
    @Transactional(readOnly = true)
    public byte[] exportHemisCsv(HemisSheet sheet, Integer year) {
        List<ResearchOutputEntity> records = outputRepository
                .findAllByHemisSheetAndStatusAndDeletedFalseOrderByIdDesc(sheet, OutputStatus.DA_THAM_DINH);
        if (year != null) {
            records = records.stream().filter(r -> r.getPublicationYear() == year).toList();
        }
        List<CsvExportUtil.HemisCsvRow> rows = records.stream()
                .map(r -> new CsvExportUtil.HemisCsvRow(
                        r.getLecturerCode(),
                        r.getLecturerName(),
                        r.getUnit(),
                        r.getTitle(),
                        r.getCategory().getLabel(),
                        r.getPublicationYear(),
                        r.getTotalAuthors(),
                        r.getAuthorRole().getLabel(),
                        r.getConvertedHours().toPlainString(),
                        r.getEvidenceCode(),
                        r.getStatus().getLabel()
                ))
                .toList();
        return CsvExportUtil.buildHemisCsv(sheet, rows);
    }
}
