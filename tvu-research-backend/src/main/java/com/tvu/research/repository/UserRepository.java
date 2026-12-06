package com.tvu.research.repository;

import com.tvu.research.entity.UserEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<UserEntity, Long> {

    Optional<UserEntity> findByUsernameIgnoreCaseAndDeletedFalse(String username);

    boolean existsByUsernameIgnoreCase(String username);

    boolean existsByLecturerCodeIgnoreCase(String lecturerCode);

    Optional<UserEntity> findFirstByFullNameIgnoreCaseAndDeletedFalse(String fullName);

    List<UserEntity> findAllByDeletedFalseOrderByIdAsc();
}
