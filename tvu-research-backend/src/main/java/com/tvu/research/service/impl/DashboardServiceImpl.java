package com.tvu.research.service.impl;

import com.tvu.research.dto.response.DashboardSummaryResponse;
import com.tvu.research.dto.response.JournalManuscriptResponse;
import com.tvu.research.dto.response.ResearchProjectResponse;
import com.tvu.research.entity.ResearchOutputEntity;
import com.tvu.research.entity.enums.AiRunStatus;
import com.tvu.research.entity.enums.OutputStatus;
import com.tvu.research.entity.enums.ProposalStatus;
import com.tvu.research.entity.enums.Qd402Stage;
import com.tvu.research.repository.AiProposalRepository;
import com.tvu.research.repository.AiRunRepository;
import com.tvu.research.repository.JournalManuscriptRepository;
import com.tvu.research.repository.ResearchOutputRepository;
import com.tvu.research.repository.ResearchProjectRepository;
import com.tvu.research.service.IDashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class DashboardServiceImpl implements IDashboardService {

    private final ResearchProjectRepository projectRepository;
    private final JournalManuscriptRepository manuscriptRepository;
    private final ResearchOutputRepository outputRepository;
    private final AiProposalRepository proposalRepository;
    private final AiRunRepository aiRunRepository;

    @Override
    @Transactional(readOnly = true)
    public DashboardSummaryResponse getSummary() {
        List<ResearchProjectResponse> projects = projectRepository.findAllByDeletedFalseOrderByIdDesc().stream()
                .map(ResearchProjectResponse::from)
                .toList();
        List<JournalManuscriptResponse> manuscripts = manuscriptRepository.findAllByDeletedFalseOrderByIdDesc().stream()
                .map(m -> JournalManuscriptResponse.from(m, false))
                .toList();
        List<ResearchOutputEntity> outputs = outputRepository.findAllByDeletedFalseOrderByIdDesc();

        List<ResearchProjectResponse> overdueOrSoon = projects.stream()
                .filter(p -> "ACTIVE".equals(p.getLifecycleStatus())
                        && p.getDaysUntilDeadline() <= 10
                        && !Qd402Stage.LUU_TRU.name().equals(p.getStageCode()))
                .toList();
        List<JournalManuscriptResponse> stalled = manuscripts.stream()
                .filter(m -> "ACTIVE".equals(m.getLifecycleStatus())
                        && m.getStep() == 6
                        && m.getDaysInCurrentStep() > 14)
                .toList();

        int linkedCount = (int) projects.stream().filter(p -> p.getLinkedManuscriptId() != null).count();
        BigDecimal totalHours = outputs.stream()
                .filter(o -> o.getStatus() == OutputStatus.DA_THAM_DINH)
                .map(ResearchOutputEntity::getConvertedHours)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Long> byStage = new LinkedHashMap<>();
        for (Qd402Stage st : Qd402Stage.values()) {
            long cnt = projects.stream()
                    .filter(p -> "ACTIVE".equals(p.getLifecycleStatus()) && st.name().equals(p.getStageCode()))
                    .count();
            byStage.put(st.getLabel(), cnt);
        }

        return DashboardSummaryResponse.builder()
                .totalProjects(projects.size())
                .overdueOrSoonProjectsCount(overdueOrSoon.size())
                .totalManuscripts(manuscripts.size())
                .stalledManuscriptsCount(stalled.size())
                .linkedProjectsCount(linkedCount)
                .totalOutputs(outputs.size())
                .totalConvertedHours(totalHours)
                .pendingProposalsCount(proposalRepository.countByStatus(ProposalStatus.PENDING))
                .totalAiRuns(aiRunRepository.count())
                .failedAiRuns(aiRunRepository.countByStatus(AiRunStatus.FAILED))
                .totalPiiMasked(aiRunRepository.sumPiiMaskedCount())
                .projectsByStage(byStage)
                .overdueOrSoonProjects(overdueOrSoon)
                .stalledManuscripts(stalled)
                .build();
    }
}
