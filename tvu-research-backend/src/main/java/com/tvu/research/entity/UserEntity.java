package com.tvu.research.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.tvu.research.entity.enums.UserRole;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserEntity extends BaseAuditEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "username", nullable = false, unique = true, length = 64)
    private String username;

    @JsonIgnore
    @Column(name = "password_hash", nullable = false, length = 128)
    private String passwordHash;

    @Column(name = "full_name", nullable = false, length = 120)
    private String fullName;

    @Column(name = "title", nullable = false, length = 120)
    private String title;

    @Column(name = "unit", nullable = false, length = 120)
    private String unit;

    @Column(name = "lecturer_code", nullable = false, unique = true, length = 32)
    private String lecturerCode;

    @Enumerated(EnumType.STRING)
    @Column(name = "role", nullable = false, length = 32)
    private UserRole role;

    @Builder.Default
    @Column(name = "token_version", nullable = false)
    private int tokenVersion = 0;
}
