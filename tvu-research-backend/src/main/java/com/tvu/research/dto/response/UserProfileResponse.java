package com.tvu.research.dto.response;

import com.tvu.research.entity.UserEntity;
import com.tvu.research.entity.enums.UserRole;
import lombok.Builder;
import lombok.Getter;

import java.util.List;
import java.util.Map;

@Getter
@Builder
public class UserProfileResponse {

    private final Long id;
    private final String username;
    private final String role;
    private final String roleKey;
    private final String roleLabel;
    private final String fullName;
    private final String title;
    private final String unit;
    private final String lecturerCode;
    private final String defaultNav;
    private final List<String> allowedNavs;
    private final Map<String, Object> permissions;

    public static UserProfileResponse from(UserEntity user) {
        UserRole role = user.getRole();
        return UserProfileResponse.builder()
                .id(user.getId())
                .username(user.getUsername())
                .role(role.name())
                .roleKey(role.getFrontendKey())
                .roleLabel(role.getRoleLabel())
                .fullName(user.getFullName())
                .title(user.getTitle())
                .unit(user.getUnit())
                .lecturerCode(user.getLecturerCode())
                .defaultNav(role.getDefaultNav())
                .allowedNavs(role.getAllowedNavs())
                .permissions(role.toPermissionMap())
                .build();
    }
}
