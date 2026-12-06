package com.tvu.research.controller;

import com.tvu.research.dto.ApiResponse;
import com.tvu.research.dto.request.AdminCreateUserRequest;
import com.tvu.research.dto.request.AdminResetPasswordRequest;
import com.tvu.research.dto.request.AdminUpdateUserRequest;
import com.tvu.research.dto.response.AdminUserResponse;
import com.tvu.research.security.RoleConstants;
import com.tvu.research.service.IAdminUserService;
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
@RequestMapping("/api/v1/admin/users")
@RequiredArgsConstructor
@PreAuthorize(RoleConstants.HAS_SYSTEM_ADMIN)
@Tag(name = "Admin User Management", description = "System Administrator user provisioning, role assignment, lock/unlock, and password reset")
public class AdminUserController {

    private final IAdminUserService adminUserService;

    @Operation(summary = "List all user accounts")
    @GetMapping
    public ResponseEntity<ApiResponse<List<AdminUserResponse>>> listUsers() {
        return ResponseEntity.ok(ApiResponse.ok(adminUserService.listUsers()));
    }

    @Operation(summary = "Create a new staff or lecturer account with specified role")
    @PostMapping
    public ResponseEntity<ApiResponse<AdminUserResponse>> createUser(
            @Valid @RequestBody AdminCreateUserRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Đã tạo tài khoản người dùng mới", adminUserService.createUser(request)));
    }

    @Operation(summary = "Update user profile, role, or active lock state")
    @PatchMapping("/{id}")
    public ResponseEntity<ApiResponse<AdminUserResponse>> updateUser(
            @PathVariable Long id,
            @Valid @RequestBody AdminUpdateUserRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Đã cập nhật thông tin tài khoản", adminUserService.updateUser(id, request)));
    }

    @Operation(summary = "Reset password for a user and immediately revoke active JWT sessions")
    @PostMapping("/{id}/reset-password")
    public ResponseEntity<ApiResponse<AdminUserResponse>> resetPassword(
            @PathVariable Long id,
            @Valid @RequestBody AdminResetPasswordRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Đã cấp lại mật khẩu và thu hồi phiên cũ", adminUserService.resetPassword(id, request)));
    }
}
