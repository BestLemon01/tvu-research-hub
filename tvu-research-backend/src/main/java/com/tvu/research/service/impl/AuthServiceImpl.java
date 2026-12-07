package com.tvu.research.service.impl;

import com.tvu.research.dto.request.ChangePasswordRequest;
import com.tvu.research.dto.request.LoginRequest;
import com.tvu.research.dto.request.RegisterRequest;
import com.tvu.research.dto.response.AuthResponse;
import com.tvu.research.dto.response.UserProfileResponse;
import com.tvu.research.entity.UserEntity;
import com.tvu.research.entity.enums.UserRole;
import com.tvu.research.exception.BusinessRuleException;
import com.tvu.research.exception.ResourceNotFoundException;
import com.tvu.research.repository.UserRepository;
import com.tvu.research.security.JwtTokenProvider;
import com.tvu.research.security.SecurityUtils;
import com.tvu.research.security.UserPrincipal;
import com.tvu.research.service.IAuthService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements IAuthService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final RealtimeEventService realtimeEventService;

    @Override
    @Transactional
    public AuthResponse login(LoginRequest request) {
        Authentication auth = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getUsername().trim(), request.getPassword())
        );
        UserPrincipal principal = (UserPrincipal) auth.getPrincipal();
        UserEntity user = userRepository.findByIdForUpdate(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy hồ sơ người dùng."));
        // Single active session: rotate tokenVersion on every fresh login and immediately kick prior devices.
        user.setTokenVersion(user.getTokenVersion() + 1);
        UserEntity saved = userRepository.save(user);
        UserPrincipal freshPrincipal = new UserPrincipal(saved);
        String token = jwtTokenProvider.generateToken(freshPrincipal);
        realtimeEventService.revokeUserSessionsAfterCommit(
                saved.getUsername(),
                saved.getTokenVersion(),
                "Tài khoản vừa được đăng nhập trên một thiết bị hoặc trình duyệt khác. Phiên hiện tại đã tự động đăng xuất."
        );
        log.info("User '{}' logged in with role {} (session tv={})", saved.getUsername(), saved.getRole(), saved.getTokenVersion());

        return AuthResponse.builder()
                .token(token)
                .tokenType("Bearer")
                .expiresInMs(jwtTokenProvider.getJwtExpirationMs())
                .user(UserProfileResponse.from(saved))
                .build();
    }

    @Override
    @Transactional
    public UserProfileResponse register(RegisterRequest request) {
        String requestedRole = request.getRole();
        if (StringUtils.hasText(requestedRole) && !"PI".equalsIgnoreCase(requestedRole.trim())) {
            throw new BusinessRuleException(
                    "Đăng ký công khai chỉ được phép cấp vai trò Chủ nhiệm đề tài (PI). Các vai trò quản lý do Quản trị hệ thống cấp."
            );
        }

        String normalizedUsername = request.getUsername().trim().toLowerCase();
        if (userRepository.existsByUsernameIgnoreCase(normalizedUsername)) {
            throw new BusinessRuleException("Tên đăng nhập '" + normalizedUsername + "' đã tồn tại.");
        }

        String lecturerCode;
        if (StringUtils.hasText(request.getLecturerCode())) {
            lecturerCode = request.getLecturerCode().trim().toUpperCase();
            if (userRepository.existsByLecturerCodeIgnoreCase(lecturerCode)) {
                throw new BusinessRuleException("Mã giảng viên '" + lecturerCode + "' đã tồn tại trong hệ thống.");
            }
        } else {
            long seq = 100 + userRepository.count();
            do {
                lecturerCode = "GV-TVU-" + seq++;
            } while (userRepository.existsByLecturerCodeIgnoreCase(lecturerCode));
        }

        UserEntity created = UserEntity.builder()
                .username(normalizedUsername)
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .fullName(request.getFullName().trim())
                .title(StringUtils.hasText(request.getTitle()) ? request.getTitle().trim() : "Giảng viên · Chủ nhiệm Đề tài")
                .unit(request.getUnit().trim())
                .lecturerCode(lecturerCode)
                .role(UserRole.PI)
                .build();

        UserEntity saved = userRepository.save(created);
        log.info("Registered public PI account '{}'", saved.getUsername());
        return UserProfileResponse.from(saved);
    }

    @Override
    @Transactional
    public void changePassword(ChangePasswordRequest request) {
        UserPrincipal principal = SecurityUtils.currentUser();
        UserEntity user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng."));
        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPasswordHash())) {
            throw new BusinessRuleException("Mật khẩu hiện tại không chính xác.");
        }
        if (passwordEncoder.matches(request.getNewPassword(), user.getPasswordHash())) {
            throw new BusinessRuleException("Mật khẩu mới phải khác mật khẩu hiện tại.");
        }
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        user.setTokenVersion(user.getTokenVersion() + 1);
        UserEntity saved = userRepository.save(user);
        realtimeEventService.revokeUserSessionsAfterCommit(
                saved.getUsername(),
                saved.getTokenVersion(),
                "Mật khẩu tài khoản vừa được thay đổi. Vui lòng đăng nhập lại."
        );
        log.info("User '{}' updated password successfully", saved.getUsername());
    }

    @Override
    @Transactional(readOnly = true)
    public UserProfileResponse getCurrentProfile() {
        UserPrincipal principal = SecurityUtils.currentUser();
        UserEntity user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng."));
        return UserProfileResponse.from(user);
    }
}
