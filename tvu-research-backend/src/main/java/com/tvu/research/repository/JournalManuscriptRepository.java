package com.tvu.research.repository;

import com.tvu.research.entity.JournalManuscriptEntity;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface JournalManuscriptRepository extends JpaRepository<JournalManuscriptEntity, Long> {

    List<JournalManuscriptEntity> findAllByDeletedFalseOrderByIdDesc();

    List<JournalManuscriptEntity> findAllByOwnerUsernameIgnoreCaseAndDeletedFalseOrderByIdDesc(String ownerUsername);

    Optional<JournalManuscriptEntity> findByIdAndDeletedFalse(Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT m FROM JournalManuscriptEntity m WHERE m.id = :id AND m.deleted = false")
    Optional<JournalManuscriptEntity> findByIdForUpdate(@Param("id") Long id);

    Optional<JournalManuscriptEntity> findByCodeIgnoreCaseAndDeletedFalse(String code);

    boolean existsByCodeIgnoreCase(String code);

    boolean existsByLinkedProjectCodeIgnoreCaseAndDeletedFalse(String linkedProjectCode);
}
