package com.tvu.research.repository;

import com.tvu.research.entity.AttachmentEntity;
import com.tvu.research.entity.enums.AttachmentEntityType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AttachmentRepository extends JpaRepository<AttachmentEntity, Long> {

    List<AttachmentEntity> findAllByEntityTypeAndEntityIdAndDeletedFalseOrderByIdDesc(
            AttachmentEntityType entityType,
            Long entityId
    );

    Optional<AttachmentEntity> findByIdAndDeletedFalse(Long id);
}
