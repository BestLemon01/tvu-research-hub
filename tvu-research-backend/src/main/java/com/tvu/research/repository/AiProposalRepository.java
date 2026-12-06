package com.tvu.research.repository;

import com.tvu.research.entity.AiProposalEntity;
import com.tvu.research.entity.enums.ProposalStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AiProposalRepository extends JpaRepository<AiProposalEntity, Long> {

    List<AiProposalEntity> findTop50ByOrderByCreatedAtDescIdDesc();

    Optional<AiProposalEntity> findFirstByAiRunIdOrderByIdDesc(Long aiRunId);

    long countByStatus(ProposalStatus status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM AiProposalEntity p WHERE p.id = :id")
    Optional<AiProposalEntity> findByIdForUpdate(@Param("id") Long id);
}
