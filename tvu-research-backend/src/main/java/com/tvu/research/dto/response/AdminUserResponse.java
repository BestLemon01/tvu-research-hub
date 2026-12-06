package com.tvu.research.dto.response;

import com.tvu.research.entity.UserEntity;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class AdminUserResponse {

    private final Long id;
    private final String username;
    private final String fullName;
    private final String title;
    private final String unit;
    private final String lecturerCode;
    private final String role;
    private final String roleLabel;
    private final boolean active;
    private final int tokenVersion;
    private final String createdAt;

    public static AdminUserResponse from(UserEntity user) {
        return AdminUserResponse.builder()
                .id(user.getId())
                .username(user.getUsername())
                .fullName(user.getFullName())
                .title(user.getTitle())
                .unit(user.getUnit())
                .lecturerCode(user.getLecturerCode())
                .role(user.getRole().name())
                .roleLabel(user.getRole().getRoleLabel())
                .active(user.isActive())
                .tokenVersion(user.getTokenVersion())
                .createdAt(user.getCreatedAt() != null ? user.getCreatedAt().toString() : null)
                .build();
    }
}
