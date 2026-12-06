package com.tvu.research.controller;

import com.tvu.research.dto.ApiResponse;
import com.tvu.research.dto.request.ChangePasswordRequest;
import com.tvu.research.dto.request.LoginRequest;
import com.tvu.research.dto.request.RegisterRequest;
import com.tvu.research.dto.response.AuthResponse;
import com.tvu.research.dto.response.UserProfileResponse;
import com.tvu.research.security.RoleConstants;
import com.tvu.research.service.IAuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication", description = "JWT authentication, registration, and profile endpoints")
public class AuthController {

    private final IAuthService authService;

    @Operation(summary = "Authenticate with username and password to obtain a JWT Bearer token")
    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Đăng nhập thành công", authService.login(request)));
    }

    @Operation(summary = "Register a new lecturer (PI) account")
    @PostMapping("/register")
    public ResponseEntity<ApiResponse<UserProfileResponse>> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Đăng ký tài khoản thành công", authService.register(request)));
    }

    @Operation(summary = "Change password for the currently authenticated user")
    @PreAuthorize(RoleConstants.HAS_ANY_ROLE)
    @PostMapping("/change-password")
    public ResponseEntity<ApiResponse<Void>> changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        authService.changePassword(request);
        return ResponseEntity.ok(ApiResponse.ok("Đổi mật khẩu thành công", null));
    }

    @Operation(summary = "Get current authenticated user profile and server-side role permissions")
    @PreAuthorize(RoleConstants.HAS_ANY_ROLE)
    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserProfileResponse>> me() {
        return ResponseEntity.ok(ApiResponse.ok(authService.getCurrentProfile()));
    }
}
