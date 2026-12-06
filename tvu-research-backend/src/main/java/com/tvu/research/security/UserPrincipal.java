package com.tvu.research.security;

import com.tvu.research.entity.UserEntity;
import com.tvu.research.entity.enums.UserRole;
import lombok.Getter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;

@Getter
public class UserPrincipal implements UserDetails {

    private final Long id;
    private final String username;
    private final String password;
    private final String fullName;
    private final String title;
    private final String unit;
    private final String lecturerCode;
    private final UserRole role;
    private final int tokenVersion;
    private final boolean enabled;
    private final Collection<? extends GrantedAuthority> authorities;

    public UserPrincipal(UserEntity user) {
        this.id = user.getId();
        this.username = user.getUsername();
        this.password = user.getPasswordHash();
        this.fullName = user.getFullName();
        this.title = user.getTitle();
        this.unit = user.getUnit();
        this.lecturerCode = user.getLecturerCode();
        this.role = user.getRole();
        this.tokenVersion = user.getTokenVersion();
        this.enabled = user.isActive() && !user.isDeleted();
        this.authorities = List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name()));
    }

    public String actorLabel() {
        return fullName + " (" + role.getRoleLabel() + ")";
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }
}
