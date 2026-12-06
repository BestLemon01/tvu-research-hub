package com.tvu.research.repository;

import com.tvu.research.entity.ResearchOutputEntity;
import com.tvu.research.entity.enums.HemisSheet;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ResearchOutputRepository extends JpaRepository<ResearchOutputEntity, Long> {

    List<ResearchOutputEntity> findAllByDeletedFalseOrderByIdDesc();

    List<ResearchOutputEntity> findAllByHemisSheetAndDeletedFalseOrderByIdDesc(HemisSheet sheet);

    Optional<ResearchOutputEntity> findByIdAndDeletedFalse(Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM ResearchOutputEntity o WHERE o.id = :id AND o.deleted = false")
    Optional<ResearchOutputEntity> findByIdForUpdate(@Param("id") Long id);

    Optional<ResearchOutputEntity> findBySourceManuscriptIdAndDeletedFalse(Long sourceManuscriptId);
}
