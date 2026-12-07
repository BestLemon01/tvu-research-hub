package com.tvu.research.service.impl;

import com.tvu.research.dto.request.AdminCreateUserRequest;
import com.tvu.research.dto.request.AdminResetPasswordRequest;
import com.tvu.research.dto.request.AdminUpdateUserRequest;
import com.tvu.research.dto.response.AdminUserResponse;
import com.tvu.research.entity.UserEntity;
import com.tvu.research.entity.enums.UserRole;
import com.tvu.research.exception.BusinessRuleException;
import com.tvu.research.exception.ResourceNotFoundException;
import com.tvu.research.repository.UserRepository;
import com.tvu.research.security.SecurityUtils;
import com.tvu.research.security.UserPrincipal;
import com.tvu.research.service.IAdminUserService;
import com.tvu.research.service.IAuditService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.Arrays;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class AdminUserServiceImpl implements IAdminUserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final IAuditService auditService;
    private final RealtimeEventService realtimeEventService;

    @Override
    @Transactional(readOnly = true)
    public List<AdminUserResponse> listUsers() {
        return userRepository.findAllByDeletedFalseOrderByIdAsc().stream()
                .map(AdminUserResponse::from)
                .toList();
    }

    @Override
    @Transactional
    public AdminUserResponse createUser(AdminCreateUserRequest request) {
        String normalizedUsername = request.getUsername().trim().toLowerCase();
        if (userRepository.existsByUsernameIgnoreCase(normalizedUsername)) {
            throw new BusinessRuleException("Tên đăng nhập '" + normalizedUsername + "' đã tồn tại.");
        }

        UserRole role = parseRole(request.getRole());

        String lecturerCode;
        if (StringUtils.hasText(request.getLecturerCode())) {
            lecturerCode = request.getLecturerCode().trim().toUpperCase();
            if (userRepository.existsByLecturerCodeIgnoreCase(lecturerCode)) {
                throw new BusinessRuleException("Mã cán bộ / giảng viên '" + lecturerCode + "' đã tồn tại.");
            }
        } else {
            long seq = 200 + userRepository.count();
            do {
                lecturerCode = "CB-TVU-" + seq++;
            } while (userRepository.existsByLecturerCodeIgnoreCase(lecturerCode));
        }

        String defaultTitle = switch (role) {
            case PI -> "Giảng viên · Chủ nhiệm Đề tài";
            case RESEARCH_SPECIALIST -> "Chuyên viên Phòng KH,CN&ĐMST";
            case RESEARCH_MANAGER -> "Trưởng phòng KH,CN&ĐMST";
            case JOURNAL_SPECIALIST -> "Chuyên viên Tạp chí Khoa học";
            case JOURNAL_MANAGER -> "Tổng Biên tập Tạp chí Khoa học";
            case EXECUTIVE_BOARD -> "Ban Giám hiệu Trường ĐH Trưng Vương";
            case SYSTEM_ADMIN -> "Quản trị Hệ thống";
        };

        UserEntity created = UserEntity.builder()
                .username(normalizedUsername)
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .fullName(request.getFullName().trim())
                .title(StringUtils.hasText(request.getTitle()) ? request.getTitle().trim() : defaultTitle)
                .unit(request.getUnit().trim())
                .lecturerCode(lecturerCode)
                .role(role)
                .build();

        UserEntity saved = userRepository.save(created);
        auditService.record(
                "Quản trị hệ thống",
                saved.getUsername(),
                "Cấp tài khoản mới với vai trò " + role.getRoleLabel(),
                "Họ tên: " + saved.getFullName() + " (" + saved.getUnit() + ")"
        );
        log.info("Admin created user '{}' with role {}", saved.getUsername(), saved.getRole());
        return AdminUserResponse.from(saved);
    }

    @Override
    @Transactional
    public AdminUserResponse updateUser(Long id, AdminUpdateUserRequest request) {
        UserPrincipal current = SecurityUtils.currentUser();
        UserEntity user = userRepository.findById(id)
                .filter(u -> !u.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản ID=" + id));

        boolean isSelf = current.getId().equals(user.getId());
        boolean revokeSessions = false;

        if (request.getActive() != null) {
            if (isSelf && !request.getActive()) {
                throw new BusinessRuleException("Không thể tự khóa tài khoản Quản trị đang đăng nhập.");
            }
            if (user.isActive() && !request.getActive()) {
                revokeSessions = true;
            }
            user.setActive(request.getActive());
        }

        if (StringUtils.hasText(request.getRole())) {
            UserRole nextRole = parseRole(request.getRole());
            if (isSelf && nextRole != UserRole.SYSTEM_ADMIN) {
                throw new BusinessRuleException("Không thể tự hạ quyền tài khoản Quản trị hệ thống đang đăng nhập.");
            }
            if (user.getRole() != nextRole) {
                user.setRole(nextRole);
                revokeSessions = true;
            }
        }

        if (StringUtils.hasText(request.getFullName())) {
            user.setFullName(request.getFullName().trim());
        }
        if (StringUtils.hasText(request.getTitle())) {
            user.setTitle(request.getTitle().trim());
        }
        if (StringUtils.hasText(request.getUnit())) {
            user.setUnit(request.getUnit().trim());
        }

        if (revokeSessions) {
            user.setTokenVersion(user.getTokenVersion() + 1);
        }

        UserEntity saved = userRepository.save(user);
        if (revokeSessions) {
            realtimeEventService.revokeUserSessionsAfterCommit(
                    saved.getUsername(),
                    saved.getTokenVersion(),
                    saved.isActive()
                            ? "Vai trò phân quyền tài khoản vừa được Quản trị hệ thống cập nhật. Vui lòng đăng nhập lại."
                            : "Tài khoản đã bị Quản trị hệ thống khóa. Phiên làm việc đã kết thúc."
            );
        }
        auditService.record(
                "Quản trị hệ thống",
                saved.getUsername(),
                "Cập nhật thông tin / phân quyền tài khoản",
                "Vai trò: " + saved.getRole().getRoleLabel()
                        + " · Trạng thái: " + (saved.isActive() ? "Hoạt động" : "Đã khóa")
                        + (revokeSessions ? " (đã thu hồi JWT cũ)" : "")
        );
        return AdminUserResponse.from(saved);
    }

    @Override
    @Transactional
    public AdminUserResponse resetPassword(Long id, AdminResetPasswordRequest request) {
        UserEntity user = userRepository.findById(id)
                .filter(u -> !u.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản ID=" + id));

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        user.setTokenVersion(user.getTokenVersion() + 1);
        UserEntity saved = userRepository.save(user);
        realtimeEventService.revokeUserSessionsAfterCommit(
                saved.getUsername(),
                saved.getTokenVersion(),
                "Quản trị hệ thống vừa cấp lại mật khẩu tài khoản. Vui lòng đăng nhập lại."
        );

        auditService.record(
                "Quản trị hệ thống",
                saved.getUsername(),
                "Quản trị viên cấp lại mật khẩu cho tài khoản",
                "Đã đặt lại mật khẩu và tăng tokenVersion=" + saved.getTokenVersion() + " (thu hồi phiên cũ)"
        );
        log.info("Admin reset password for user '{}'", saved.getUsername());
        return AdminUserResponse.from(saved);
    }

    private UserRole parseRole(String raw) {
        String trimmed = raw == null ? "" : raw.trim();
        return Arrays.stream(UserRole.values())
                .filter(r -> r.name().equalsIgnoreCase(trimmed) || r.getFrontendKey().equalsIgnoreCase(trimmed))
                .findFirst()
                .orElseThrow(() -> new BusinessRuleException(
                        "Vai trò không hợp lệ (PI, RESEARCH_SPECIALIST, RESEARCH_MANAGER, JOURNAL_SPECIALIST, JOURNAL_MANAGER, EXECUTIVE_BOARD, SYSTEM_ADMIN): " + raw));
    }
}
