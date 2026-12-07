import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Menu, Search, X } from 'lucide-react';
import { ExecutiveDashboardView } from '../components/ExecutiveDashboardView';
import { QD402ModuleView } from '../components/QD402ModuleView';
import { JournalModuleView } from '../components/JournalModuleView';
import { QD287HemisView } from '../components/QD287HemisView';
import { AIGovernanceView } from '../components/AIGovernanceView';
import { AdminConsoleView } from '../components/AdminConsoleView';
import { UserGuideView } from '../components/UserGuideView';
import { CommandPalette } from '../components/ui/CommandPalette';
import { registerSandboxHandlers } from '../services/sandboxBridge';
import type { AIAnalyzeResponse, AITaskType } from '../services/aiClient';
import {
  QD402_STAGES,
  type ActiveNavSection,
  type AdminUserRecord,
  type AiProposalRecord,
  type AiRunRecord,
  type AttachmentEntityType,
  type AttachmentRecord,
  type DashboardSummary,
  type DossierItemStatus,
  type HumanDecisionLog,
  type JournalManuscript,
  type JournalStepIndex,
  type ProductCategoryQD287,
  type ResearchOutputRecord,
  type ResearchProject,
  type ReviewerProfile,
  type SimulatedAccount,
  type UserRoleKey,
} from '../types/academic';
import { checkConflictOfInterest, isReviewerAlreadyAssigned } from '../utils/coiChecker';
import { calculateQD287Hours, QD287_BASE_HOURS } from '../utils/qd287Calculator';
import {
  canReadAiTask,
  canReadModuleTrail,
  canReadProposal,
  classifyModuleLabel,
} from '../utils/moduleAccess';
import { SandboxDemoBar } from './SandboxDemoBar';
import { RoleSwitcher } from './RoleSwitcher';
import {
  createInitialSandboxState,
  SANDBOX_ACCOUNTS,
  SANDBOX_DEMO_STEPS,
} from './sandboxData';

interface SandboxWorkspaceProps {
  onExit: () => void;
}

const NAV_ITEMS: Array<{
  id: ActiveNavSection;
  label: string;
  breadcrumb: string;
}> = [
  { id: 'dashboard', label: 'Điều hành & Cảnh báo', breadcrumb: 'Trải nghiệm / Tổng quan KH&CN' },
  { id: 'qd402', label: 'Đề tài KH&CN', breadcrumb: 'Trải nghiệm / Vòng đời 07 giai đoạn' },
  { id: 'journal', label: 'Tạp chí Khoa học', breadcrumb: 'Trải nghiệm / Quy trình xuất bản & COI' },
  { id: 'qd287_hemis', label: 'Quy đổi giờ NCKH & xuất HEMIS', breadcrumb: 'Trải nghiệm / Quy đổi giờ chuẩn' },
  { id: 'ai_governance', label: 'Trợ lý AI', breadcrumb: 'Trải nghiệm / Đề xuất chờ duyệt & Nhật ký' },
  { id: 'admin_console', label: 'Quản trị hệ thống', breadcrumb: 'Trải nghiệm / Tài khoản & Phân quyền' },
  { id: 'user_guide', label: 'Hướng dẫn sử dụng', breadcrumb: 'Trải nghiệm / Tài liệu vận hành' },
];

const SANDBOX_ROLE_LABELS: Record<AdminUserRecord['role'], string> = {
  PI: 'Chủ nhiệm đề tài',
  RESEARCH_SPECIALIST: 'Chuyên viên Phòng KH,CN&ĐMST',
  RESEARCH_MANAGER: 'Quản lý KH&CN (Trưởng phòng)',
  JOURNAL_SPECIALIST: 'Chuyên viên Tạp chí Khoa học',
  JOURNAL_MANAGER: 'Quản lý Tạp chí (Tổng Biên tập)',
  EXECUTIVE_BOARD: 'Ban Giám hiệu',
  SYSTEM_ADMIN: 'Quản trị hệ thống',
};

function createInitialSandboxUsers(): AdminUserRecord[] {
  const roleMap: Record<UserRoleKey, AdminUserRecord['role']> = {
    pi: 'PI',
    research_specialist: 'RESEARCH_SPECIALIST',
    research_manager: 'RESEARCH_MANAGER',
    journal_specialist: 'JOURNAL_SPECIALIST',
    journal_manager: 'JOURNAL_MANAGER',
    executive_board: 'EXECUTIVE_BOARD',
    system_admin: 'SYSTEM_ADMIN',
  };
  return SANDBOX_ACCOUNTS.map((acc, idx) => ({
    id: `sb-u-${idx + 1}`,
    username: acc.username ?? acc.id,
    fullName: acc.fullName,
    title: acc.title,
    unit: acc.unit,
    lecturerCode: acc.lecturerCode ?? `GV-SB-00${idx + 1}`,
    role: roleMap[acc.role],
    roleLabel: SANDBOX_ROLE_LABELS[roleMap[acc.role]],
    active: true,
    tokenVersion: 0,
  }));
}

function neutralizeCsv(val: string | number): string {
  const raw = String(val ?? '');
  const trimmed = raw.trimStart();
  const safe =
    raw.length > 0 && (/^[=+\-@\t\r\n]/.test(raw) || /^[=+\-@]/.test(trimmed))
      ? `'${raw}`
      : raw;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

const SANDBOX_STATE_STORAGE_KEY = 'tvu_research_sandbox_state_v1';

interface PersistedSandboxState {
  version: 1;
  activeRole: UserRoleKey;
  activeNav: ActiveNavSection;
  projects: ResearchProject[];
  manuscripts: JournalManuscript[];
  reviewers: ReviewerProfile[];
  outputs: ResearchOutputRecord[];
  auditLogs: HumanDecisionLog[];
  aiRuns: AiRunRecord[];
  aiProposals: AiProposalRecord[];
  sandboxUsers: AdminUserRecord[];
  selectedProjectId: string;
  selectedManuscriptId: string;
  idCounter: number;
}

function loadInitialSandboxBundle() {
  const fresh = createInitialSandboxState();
  const defaultAccount = SANDBOX_ACCOUNTS[0];
  const fallback = {
    activeAccount: defaultAccount,
    activeNav: defaultAccount.defaultNav as ActiveNavSection,
    projects: fresh.projects,
    manuscripts: fresh.manuscripts,
    reviewers: fresh.reviewers,
    outputs: fresh.outputs,
    auditLogs: fresh.auditLogs,
    aiRuns: fresh.aiRuns,
    aiProposals: fresh.aiProposals,
    sandboxUsers: createInitialSandboxUsers(),
    selectedProjectId: fresh.projects[0]?.id ?? '',
    selectedManuscriptId: fresh.manuscripts[0]?.id ?? '',
    idCounter: 1000,
  };

  try {
    const raw = window.localStorage.getItem(SANDBOX_STATE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedSandboxState>;
    if (
      !parsed ||
      parsed.version !== 1 ||
      !Array.isArray(parsed.projects) ||
      !Array.isArray(parsed.manuscripts) ||
      !Array.isArray(parsed.reviewers) ||
      !Array.isArray(parsed.outputs) ||
      !Array.isArray(parsed.auditLogs) ||
      !Array.isArray(parsed.aiRuns) ||
      !Array.isArray(parsed.aiProposals) ||
      !Array.isArray(parsed.sandboxUsers)
    ) {
      return fallback;
    }

    const resolvedAccount =
      SANDBOX_ACCOUNTS.find((a) => a.role === parsed.activeRole) ?? defaultAccount;
    const resolvedNav: ActiveNavSection =
      parsed.activeNav && resolvedAccount.allowedNavs.includes(parsed.activeNav)
        ? parsed.activeNav
        : resolvedAccount.defaultNav;
    const resolvedSelectedProjectId =
      typeof parsed.selectedProjectId === 'string' &&
      parsed.projects.some((p) => p.id === parsed.selectedProjectId)
        ? parsed.selectedProjectId
        : (parsed.projects[0]?.id ?? '');
    const resolvedSelectedManuscriptId =
      typeof parsed.selectedManuscriptId === 'string' &&
      parsed.manuscripts.some((m) => m.id === parsed.selectedManuscriptId)
        ? parsed.selectedManuscriptId
        : (parsed.manuscripts[0]?.id ?? '');

    return {
      activeAccount: resolvedAccount,
      activeNav: resolvedNav,
      projects: parsed.projects,
      manuscripts: parsed.manuscripts,
      reviewers: parsed.reviewers,
      outputs: parsed.outputs,
      auditLogs: parsed.auditLogs,
      aiRuns: parsed.aiRuns,
      aiProposals: parsed.aiProposals,
      sandboxUsers: parsed.sandboxUsers,
      selectedProjectId: resolvedSelectedProjectId,
      selectedManuscriptId: resolvedSelectedManuscriptId,
      idCounter:
        typeof parsed.idCounter === 'number' && parsed.idCounter >= 1000 ? parsed.idCounter : 1000,
    };
  } catch {
    return fallback;
  }
}

export default function SandboxWorkspace({ onExit }: SandboxWorkspaceProps) {
  const initial = useMemo(() => loadInitialSandboxBundle(), []);

  const [activeAccount, setActiveAccount] = useState<SimulatedAccount>(initial.activeAccount);
  const [activeNav, setActiveNav] = useState<ActiveNavSection>(initial.activeNav);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const [projects, setProjects] = useState<ResearchProject[]>(initial.projects);
  const [manuscripts, setManuscripts] = useState<JournalManuscript[]>(initial.manuscripts);
  const [reviewers, setReviewers] = useState<ReviewerProfile[]>(initial.reviewers);
  const [outputs, setOutputs] = useState<ResearchOutputRecord[]>(initial.outputs);
  const [auditLogs, setAuditLogs] = useState<HumanDecisionLog[]>(initial.auditLogs);
  const [aiRuns, setAiRuns] = useState<AiRunRecord[]>(initial.aiRuns);
  const [aiProposals, setAiProposals] = useState<AiProposalRecord[]>(initial.aiProposals);
  const [sandboxUsers, setSandboxUsers] = useState<AdminUserRecord[]>(initial.sandboxUsers);

  const [selectedProjectId, setSelectedProjectId] = useState<string>(initial.selectedProjectId);
  const [selectedManuscriptId, setSelectedManuscriptId] = useState<string>(
    initial.selectedManuscriptId,
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [demoTourActive, setDemoTourActive] = useState(false);
  const [demoStepIdx, setDemoStepIdx] = useState(0);

  const idCounterRef = useRef(initial.idCounter);
  const nextId = () => String(++idCounterRef.current);
  const sandboxAttachmentsRef = useRef<Map<string, { meta: AttachmentRecord; blob: Blob }>>(
    new Map(),
  );

  const stateRef = useRef({
    activeAccount,
    projects,
    manuscripts,
    reviewers,
    outputs,
    auditLogs,
    sandboxUsers,
  });
  stateRef.current = {
    activeAccount,
    projects,
    manuscripts,
    reviewers,
    outputs,
    auditLogs,
    sandboxUsers,
  };

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4500);
  }, []);

  const pushAudit = useCallback(
    (module: string, recordCode: string, aiProposalSummary: string, humanAction: string) => {
      const actor = stateRef.current.activeAccount;
      setAuditLogs((prev) => [
        {
          id: `sb-log-${nextId()}`,
          timestamp: new Date().toLocaleString('vi-VN'),
          module,
          recordCode,
          aiProposalSummary,
          humanAction,
          actor: `${actor.fullName} (${actor.roleLabel})`,
        },
        ...prev,
      ]);
    },
    [],
  );

  // Release reviewers helper for Sandbox
  const releaseReviewersForManuscript = useCallback((assignedLabels: string[]) => {
    if (!assignedLabels.length) return;
    setReviewers((prev) =>
      prev.map((r) => {
        const wasAssigned = assignedLabels.some((lbl) =>
          lbl.toLowerCase().includes(r.name.toLowerCase()),
        );
        return wasAssigned ? { ...r, activeReviews: Math.max(0, r.activeReviews - 1) } : r;
      }),
    );
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    registerSandboxHandlers({
      runAIAnalysis: async (
        taskType: AITaskType,
        inputContent: string,
        options?: { targetId?: string; createProposal?: boolean },
      ): Promise<AIAnalyzeResponse> => {
        await new Promise((r) => window.setTimeout(r, 450));
        const { activeAccount: user, projects: prjs, manuscripts: mss } = stateRef.current;
        if (taskType === 'exec_dashboard' && user.role !== 'executive_board') {
          throw new Error('Chỉ Ban Giám hiệu được chạy Báo cáo Điều hành AI.');
        }
        if (
          (taskType === 'qd402_review' || taskType === 'qd287_hemis') &&
          user.role !== 'pi' &&
          user.role !== 'research_specialist' &&
          user.role !== 'research_manager'
        ) {
          throw new Error('Vai trò hiện tại không có quyền chạy tác vụ AI này.');
        }
        if (
          taskType === 'journal_triage' &&
          user.role !== 'pi' &&
          user.role !== 'journal_specialist' &&
          user.role !== 'journal_manager'
        ) {
          throw new Error('Vai trò hiện tại không có quyền chạy AI Sơ loại Bản thảo.');
        }
        const piiMatches =
          inputContent.match(/(?:\b0\d{9}\b|[\w.+-]+@[\w.-]+\.\w{2,}|\b\d{12}\b)/g) ?? [];
        const runNum = ++idCounterRef.current;
        const targetPrj = options?.targetId
          ? prjs.find((p) => p.id === options.targetId)
          : undefined;
        const targetMs = options?.targetId
          ? mss.find((m) => m.id === options.targetId)
          : undefined;
        const recordCode = targetPrj?.code ?? targetMs?.code ?? taskType.toUpperCase();

        let markdown = '';
        let structuredJson: Record<string, unknown> = {};
        let summary = '';
        let proposalId: number | null = null;
        let proposalStatus: string | null = null;

        if (taskType === 'qd402_review') {
          summary = `Rà soát Sandbox QĐ 402 cho ${recordCode}: phát hiện thành phần cần bổ sung theo Mẫu TMP-04.`;
          markdown = `### 1. Đánh giá 07 thành phần hồ sơ QĐ 402 (${recordCode})
- **Đơn đăng ký & Biên bản đơn vị:** Đạt yêu cầu cơ bản.
- **Lý lịch khoa học & Cam kết liêm chính:** Cần bổ sung xác nhận của Trưởng đơn vị và bản cam kết không trùng lặp.
- **Dự toán kinh phí:** Cần tách rõ định mức chi thuê chuyên gia theo quy chế nội bộ.

### 2. Cảnh báo logic Mục tiêu – Sản phẩm
- Đối chiếu nội dung thuyết minh cho thấy cần thống nhất cam kết công bố bài báo giữa mục tiêu và sản phẩm dự kiến.

### 3. Dự thảo Thông báo Yêu cầu Bổ sung (Mẫu TMP-04)
> Kính gửi Chủ nhiệm đề tài **${targetPrj?.principalInvestigator ?? user.fullName}**, đề nghị hoàn thiện các mục còn thiếu trong vòng 05 ngày làm việc (Dự thảo Sandbox — chờ cán bộ xác nhận).`;
          structuredJson = {
            mode: 'sandbox_dry_run',
            recordCode,
            missingItems: ['Lý lịch khoa học có xác nhận', 'Cam kết không trùng lặp/đạo văn'],
            recommendation: 'REQUEST_REVISION_TMP04',
          };
        } else if (taskType === 'journal_triage') {
          summary = `Sơ loại Sandbox 12 bước cho ${recordCode}: kiểm tra cấu trúc Việt/Anh & gợi ý chuyên ngành phản biện.`;
          markdown = `### 1. Kiểm tra thể thức & cấu trúc 08 mục (${recordCode})
- **Tiêu đề & Tóm tắt tiếng Việt:** Đầy đủ, rõ phạm vi nghiên cứu.
- **Title EN / Abstract EN & Tài liệu tham khảo:** Cần rà soát bổ sung bản tiếng Anh và chuẩn hóa trích dẫn APA/IEEE.

### 2. Tóm tắt điều hành (<= 150 từ)
Bản thảo **${targetMs?.titleVi ?? recordCode}** giải quyết vấn đề thực tiễn có dữ liệu khảo sát cụ thể, phù hợp phạm vi Tạp chí Khoa học ĐH Trưng Vương sau khi hoàn thiện thể thức.

### 3. Gợi ý chuyên ngành hẹp (đã kiểm COI độc lập)
- \`${targetMs?.field ?? 'Khoa học ứng dụng'}\`, ưu tiên chuyên gia ngoài đơn vị tác giả.`;
          structuredJson = {
            mode: 'sandbox_dry_run',
            recordCode,
            hasEnglishAbstract: Boolean(targetMs?.titleEn),
            suggestedNextStep: 3,
          };
        } else if (taskType === 'qd287_hemis') {
          summary = 'Đối soát Sandbox QĐ 287 & HEMIS: khớp công thức 1/3 ưu tiên + 2/3 chia đều.';
          markdown = `### 1. Kết quả đối soát giờ chuẩn QĐ 287 (Sandbox)
- Toàn bộ sản phẩm áp dụng đúng công thức chia giờ nhiều tác giả (**1/3 ưu tiên + 2/3 chia đều**).
- Các dòng \`Chờ thẩm định\` chưa được cộng vào tổng giờ chính thức và không xuất ra CSV HEMIS.

### 2. Kiểm tra minh chứng HEMIS
- Khuyến nghị kiểm tra mã DOI / Số Quyết định nghiệm thu trước khi xuất CSV Sheet **BBKH** và **NV**.`;
          structuredJson = {
            mode: 'sandbox_dry_run',
            formula: '1/3 lead + 2/3 shared',
            status: 'VERIFIED',
          };
        } else {
          summary =
            'Tổng hợp Điều hành Sandbox: 03 đề tài cần bám hạn QĐ 402 và 01 bản thảo phản biện >14 ngày.';
          markdown = `### 1. Điểm nghẽn tiến độ nổi bật (Sandbox)
- **Đề tài QĐ 402:** TVU-2026-03 quá hạn báo cáo tiến độ 6 ngày; TVU-2026-02 và TVU-2026-04 sắp đến hạn.
- **Tòa soạn 12 bước:** MS-2026-016 đang ở Bước 6 quá 14 ngày (19 ngày).

### 2. Ba chỉ đạo ưu tiên tuần này
1. Phòng KH,CN&ĐMST đôn đốc báo cáo tiến độ TVU-2026-03 và kích hoạt Liên thông Chiều 1 cho TVU-2026-04.
2. Tòa soạn Tạp chí nhắc phiếu phản biện MS-2026-016 và cấp DOI Chiều 2 cho MS-2026-014.
3. Rà soát thẩm định các dòng QĐ 287 còn ở trạng thái \`Chờ thẩm định\` trước kỳ xuất HEMIS.`;
          structuredJson = { mode: 'sandbox_dry_run', priorityActions: 3 };
        }

        if (
          options?.createProposal &&
          user.role !== 'pi' &&
          (taskType === 'qd402_review' || taskType === 'journal_triage') &&
          options.targetId
        ) {
          proposalId = ++idCounterRef.current;
          proposalStatus = 'PENDING';
          const newProp: AiProposalRecord = {
            id: String(proposalId),
            aiRunId: String(runNum),
            proposalType:
              taskType === 'qd402_review' ? 'REQUEST_REVISION_TMP04' : 'JOURNAL_TRIAGE_NOTE',
            targetModule: taskType === 'qd402_review' ? 'QD402' : 'JOURNAL',
            targetId: options.targetId,
            targetCode: recordCode,
            summary,
            payloadJson: JSON.stringify(structuredJson),
            status: 'PENDING',
            createdBy: user.username ?? 'sandbox',
            createdAt: new Date().toISOString(),
          };
          setAiProposals((prev) => [newProp, ...prev]);
        }

        setAiRuns((prev) => [
          {
            id: String(runNum),
            taskType,
            promptVersion: 'sandbox-v1',
            targetRecordCode: recordCode,
            actorUsername: user.username ?? 'sandbox',
            providerMode: 'sandbox-deterministic',
            modelId: 'tvu-sandbox-ai',
            piiMaskedCount: piiMatches.length,
            promptInjectionDetected: false,
            status: 'SUCCESS',
            latencyMs: 450,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);

        return {
          aiRunId: runNum,
          markdown,
          structuredJson,
          taskType,
          promptVersion: 'sandbox-v1',
          providerMode: 'sandbox-deterministic',
          modelDisplayName: 'Sandbox AI (Mô phỏng cục bộ)',
          generatedAt: new Date().toISOString(),
          piiMaskedCount: piiMatches.length,
          promptInjectionDetected: false,
          proposalId,
          proposalStatus,
        };
      },

      extractDocument: async (file: File) => {
        const lower = file.name.toLowerCase();
        if (lower.endsWith('.txt') || lower.endsWith('.md') || lower.endsWith('.csv')) {
          const text = (await file.text()).trim();
          return {
            filename: file.name,
            fileType: lower.split('.').pop() || 'txt',
            characterCount: text.length,
            text,
          };
        }
        const preview = `[SANDBOX EXTRACT] Đã nhận tệp "${file.name}" (${Math.round(file.size / 1024)} KB).\nTrong chế độ Sandbox cục bộ, nội dung mẫu được nạp sẵn để thử rà soát AI ngay.`;
        return {
          filename: file.name,
          fileType: lower.endsWith('.pdf') ? 'pdf' : 'docx',
          characterCount: preview.length,
          text: preview,
        };
      },

      verifyDoi: async (doi: string) => {
        const normalized = doi
          .trim()
          .replace(/^https?:\/\/(dx\.)?doi\.org\//i, '')
          .replace(/^doi:\s*/i, '');
        const validSyntax = /^10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+$/.test(normalized);
        return {
          normalizedDoi: normalized,
          validSyntax,
          liveChecked: false,
          foundInCrossref: validSyntax,
          title: validSyntax ? 'Bài báo khoa học xác thực trong chế độ Sandbox' : undefined,
          publisher: validSyntax ? 'Tạp chí Khoa học Trường ĐH Trưng Vương (Sandbox)' : undefined,
          publishedYear: validSyntax ? new Date().getFullYear() : undefined,
          statusNote: validSyntax
            ? 'Định dạng DOI hợp lệ (kết quả mô phỏng trong Sandbox).'
            : 'Mã DOI không đúng chuẩn quốc tế 10.xxxx/...',
        };
      },

      // Exports ONLY 'Đã thẩm định' + optional year filter (parity with backend!)
      downloadHemisCsv: async (sheet: 'NV' | 'BBKH', year?: number) => {
        const rows = stateRef.current.outputs.filter(
          (o) =>
            o.hemisSheet === sheet &&
            o.status === 'Đã thẩm định' &&
            (year == null || o.year === year),
        );
        const headers =
          sheet === 'NV'
            ? [
                'Mã cán bộ',
                'Họ và tên',
                'Đơn vị',
                'Tên nhiệm vụ',
                'Loại hình',
                'Năm',
                'Số tác giả',
                'Vai trò',
                'Giờ QĐ 287',
                'Minh chứng',
                'Trạng thái',
              ]
            : [
                'Mã cán bộ',
                'Họ và tên',
                'Đơn vị',
                'Tên bài báo',
                'Phân loại',
                'Năm',
                'Số tác giả',
                'Vai trò',
                'Giờ QĐ 287',
                'Mã DOI',
                'Trạng thái',
              ];
        const csvLines = [
          headers,
          ...rows.map((r) => [
            r.lecturerCode,
            r.lecturerName,
            r.unit,
            r.title,
            r.category,
            r.year,
            r.totalAuthors,
            r.role,
            r.convertedHours,
            r.evidenceCode,
            r.status,
          ]),
        ]
          .map((row) => row.map(neutralizeCsv).join(','))
          .join('\r\n');

        const blob = new Blob(['\uFEFF' + csvLines], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `SANDBOX_HEMIS_${sheet}_${year ?? new Date().getFullYear()}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      },

      callMcp: async (method: string, params: Record<string, unknown> = {}) => {
        const id = `sb-mcp-${Date.now()}`;
        if (method === 'tools/list') {
          return {
            jsonrpc: '2.0',
            id,
            result: {
              sandbox: true,
              tools: [
                { name: 'crossref.verify_doi', readOnly: true },
                { name: 'journal.check_coi', readOnly: true },
                { name: 'qd402.precheck_dry_run', readOnly: true, requiresHumanConfirm: true },
              ],
            },
          };
        }
        const name = String(params.name ?? '');
        const args = (params.arguments as Record<string, unknown> | undefined) ?? {};
        if (name === 'journal.check_coi') {
          const role = stateRef.current.activeAccount.role;
          if (role !== 'journal_specialist' && role !== 'journal_manager') {
            throw new Error('Chỉ Chuyên viên hoặc Quản lý Tạp chí mới được gọi công cụ kiểm tra COI.');
          }
          const ms = stateRef.current.manuscripts.find(
            (m) => Number(m.id) === Number(args.manuscriptId),
          );
          const rev = stateRef.current.reviewers.find(
            (r) => Number(r.id) === Number(args.reviewerId),
          );
          if (!ms || !rev) {
            return {
              jsonrpc: '2.0',
              id,
              error: { code: -32602, message: 'Không tìm thấy bản thảo hoặc chuyên gia trong Sandbox.' },
            };
          }
          const coi = checkConflictOfInterest(ms, rev);
          return {
            jsonrpc: '2.0',
            id,
            result: {
              sandbox: true,
              manuscriptCode: ms.code,
              reviewerName: rev.name,
              severity: coi.level,
              hardBlock: coi.level === 'HARD',
              message: coi.text ?? 'Độc lập (Hợp lệ)',
            },
          };
        }
        if (name === 'crossref.verify_doi') {
          return {
            jsonrpc: '2.0',
            id,
            result: {
              sandbox: true,
              normalizedDoi: String(args.doi ?? ''),
              validSyntax: true,
              statusNote: 'Xác thực mô phỏng trong Sandbox.',
            },
          };
        }
        if (name === 'qd402.precheck_dry_run') {
          const role = stateRef.current.activeAccount.role;
          if (role !== 'research_specialist' && role !== 'research_manager') {
            throw new Error('Chỉ Chuyên viên hoặc Quản lý KH&CN mới được gọi công cụ kiểm tra thử QĐ 402.');
          }
        }
        return {
          jsonrpc: '2.0',
          id,
          result: {
            sandbox: true,
            dryRun: true,
            requiresConfirm: true,
            proposalStatus: 'PENDING',
            projectId: args.projectId,
          },
        };
      },

      listAttachments: async (entityType: AttachmentEntityType, entityId: string) => {
        return Array.from(sandboxAttachmentsRef.current.values())
          .map((x) => x.meta)
          .filter((a) => a.entityType === entityType && a.entityId === entityId);
      },
      uploadAttachment: async (entityType: AttachmentEntityType, entityId: string, file: File) => {
        const id = `sbx-att-${nextId()}`;
        const meta: AttachmentRecord = {
          id,
          entityType,
          entityId,
          originalFilename: file.name,
          contentType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          storageProvider: 'SANDBOX_RAM',
          uploadedBy: stateRef.current.activeAccount.username ?? 'sandbox',
          uploadedAt: new Date().toISOString(),
        };
        sandboxAttachmentsRef.current.set(id, { meta, blob: file });
        return meta;
      },
      downloadAttachment: async (attachmentId: string, filename: string) => {
        const found = sandboxAttachmentsRef.current.get(attachmentId);
        if (!found) throw new Error('Không tìm thấy tệp trong Sandbox.');
        const url = URL.createObjectURL(found.blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      deleteAttachment: async (attachmentId: string) => {
        sandboxAttachmentsRef.current.delete(attachmentId);
      },
      getTimeline: async (entityType: 'PROJECT' | 'MANUSCRIPT', entityId: string) => {
        const { projects: prjs, manuscripts: mss, auditLogs: logs, activeAccount: user } =
          stateRef.current;
        const code =
          entityType === 'PROJECT'
            ? prjs.find((p) => p.id === entityId)?.code
            : mss.find((m) => m.id === entityId)?.code;
        if (!code) return [];
        const matched = logs.filter((l) => l.recordCode.includes(code));
        if (
          entityType === 'MANUSCRIPT' &&
          user.role !== 'journal_specialist' &&
          user.role !== 'journal_manager'
        ) {
          return matched.map((l) => {
            const combined = `${l.aiProposalSummary} ${l.humanAction}`.toLowerCase();
            if (combined.includes('phản biện') || combined.includes('coi')) {
              return {
                ...l,
                aiProposalSummary: 'Cập nhật quy trình phản biện kín',
                humanAction: 'Đã cập nhật bởi Tòa soạn (ẩn danh chuyên gia phản biện)',
              };
            }
            return l;
          });
        }
        return matched;
      },
      listAdminUsers: async () => stateRef.current.sandboxUsers,
      createAdminUser: async (payload) => {
        const uname = payload.username.trim().toLowerCase();
        if (stateRef.current.sandboxUsers.some((u) => u.username.toLowerCase() === uname)) {
          throw new Error(`Tên đăng nhập "${uname}" đã tồn tại.`);
        }
        const created: AdminUserRecord = {
          id: `sb-u-${nextId()}`,
          username: uname,
          fullName: payload.fullName.trim(),
          title: payload.title?.trim() || SANDBOX_ROLE_LABELS[payload.role],
          unit: payload.unit.trim(),
          lecturerCode:
            payload.lecturerCode?.trim().toUpperCase() ||
            `GV-SB-${String(stateRef.current.sandboxUsers.length + 1).padStart(3, '0')}`,
          role: payload.role,
          roleLabel: SANDBOX_ROLE_LABELS[payload.role],
          active: true,
          tokenVersion: 0,
        };
        setSandboxUsers((prev) => [...prev, created]);
        return created;
      },
      updateAdminUser: async (userId, payload) => {
        const existing = stateRef.current.sandboxUsers.find((u) => u.id === userId);
        if (!existing) throw new Error('Không tìm thấy tài khoản trong Sandbox.');
        const nextRole = payload.role ?? existing.role;
        const securityChanged =
          (payload.role !== undefined && payload.role !== existing.role) ||
          (payload.active !== undefined && payload.active !== existing.active);
        const updated: AdminUserRecord = {
          ...existing,
          fullName: payload.fullName !== undefined ? payload.fullName : existing.fullName,
          title: payload.title !== undefined ? payload.title : existing.title,
          unit: payload.unit !== undefined ? payload.unit : existing.unit,
          role: nextRole,
          roleLabel: SANDBOX_ROLE_LABELS[nextRole],
          active: payload.active !== undefined ? payload.active : existing.active,
          tokenVersion: securityChanged ? existing.tokenVersion + 1 : existing.tokenVersion,
        };
        setSandboxUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
        return updated;
      },
      resetAdminUserPassword: async (userId) => {
        const existing = stateRef.current.sandboxUsers.find((u) => u.id === userId);
        if (!existing) throw new Error('Không tìm thấy tài khoản trong Sandbox.');
        const updated: AdminUserRecord = { ...existing, tokenVersion: existing.tokenVersion + 1 };
        setSandboxUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
        return updated;
      },
    });

    return () => {
      registerSandboxHandlers(null);
    };
  }, []);

  const visibleProjects = useMemo(
    () =>
      !activeAccount.allowedNavs.includes('qd402')
        ? []
        : activeAccount.role === 'pi'
          ? projects.filter((p) => p.ownerUsername === activeAccount.username)
          : projects,
    [activeAccount, projects],
  );

  const visibleManuscripts = useMemo(() => {
    if (!activeAccount.allowedNavs.includes('journal')) return [];
    const canSeeReviewers =
      activeAccount.role === 'journal_specialist' || activeAccount.role === 'journal_manager';
    const base =
      activeAccount.role === 'pi'
        ? manuscripts.filter((m) => m.ownerUsername === activeAccount.username)
        : manuscripts;
    return canSeeReviewers ? base : base.map((m) => ({ ...m, assignedReviewers: [] }));
  }, [activeAccount, manuscripts]);

  const visibleOutputs = useMemo(
    () =>
      !activeAccount.allowedNavs.includes('qd287_hemis')
        ? []
        : activeAccount.role === 'pi'
          ? outputs.filter((o) => o.lecturerCode === activeAccount.lecturerCode)
          : outputs,
    [activeAccount, outputs],
  );

  // Governance data scoped to the unit that owns each module (mirrors backend ModuleAccess).
  const scopedAuditLogs = useMemo(
    () => auditLogs.filter((l) => canReadModuleTrail(activeAccount.role, classifyModuleLabel(l.module))),
    [activeAccount, auditLogs],
  );
  const scopedAiRuns = useMemo(
    () => aiRuns.filter((r) => canReadAiTask(activeAccount.role, r.taskType)),
    [activeAccount, aiRuns],
  );
  const scopedAiProposals = useMemo(
    () => aiProposals.filter((p) => canReadProposal(activeAccount.role, p.targetModule)),
    [activeAccount, aiProposals],
  );

  const dashboardSummary = useMemo<DashboardSummary>(() => {
    const isActive = (s?: string) => s !== 'REJECTED' && s !== 'WITHDRAWN';
    const overdueOrSoonProjects = projects.filter(
      (p) => p.daysUntilDeadline <= 10 && p.stage !== 'Lưu trữ' && isActive(p.lifecycleStatus),
    );
    const stalledManuscripts = manuscripts
      .filter((m) => m.step === 6 && m.daysInCurrentStep > 14 && isActive(m.lifecycleStatus))
      .map((m) => ({ ...m, assignedReviewers: [] }));
    const totalConvertedHours = outputs
      .filter((o) => o.status === 'Đã thẩm định')
      .reduce((acc, o) => Math.round((acc + o.convertedHours) * 10) / 10, 0);
    const projectsByStage: Record<string, number> = {};
    for (const st of QD402_STAGES) {
      projectsByStage[st] = projects.filter((p) => p.stage === st && isActive(p.lifecycleStatus)).length;
    }
    return {
      totalProjects: projects.length,
      overdueOrSoonProjectsCount: overdueOrSoonProjects.length,
      totalManuscripts: manuscripts.length,
      stalledManuscriptsCount: stalledManuscripts.length,
      linkedProjectsCount: projects.filter((p) => Boolean(p.linkedManuscriptId)).length,
      totalOutputs: outputs.length,
      totalConvertedHours,
      pendingProposalsCount: aiProposals.filter((p) => p.status === 'PENDING').length,
      totalAiRuns: aiRuns.length,
      failedAiRuns: aiRuns.filter((r) => r.status === 'FAILED').length,
      totalPiiMasked: aiRuns.reduce((s, r) => s + r.piiMaskedCount, 0),
      projectsByStage,
      overdueOrSoonProjects,
      stalledManuscripts,
    };
  }, [projects, manuscripts, outputs, aiProposals, aiRuns]);

  const switchSandboxRole = useCallback((role: UserRoleKey, targetNav?: ActiveNavSection) => {
    const next = SANDBOX_ACCOUNTS.find((a) => a.role === role) ?? SANDBOX_ACCOUNTS[0];
    setActiveAccount(next);
    setActiveNav(targetNav && next.allowedNavs.includes(targetNav) ? targetNav : next.defaultNav);
    setMobileMenuOpen(false);
  }, []);

  const applyDemoStep = useCallback(
    (idx: number) => {
      const step = SANDBOX_DEMO_STEPS[idx];
      if (!step) return;
      setDemoStepIdx(idx);
      switchSandboxRole(step.role, step.targetNav);
      const { projects: curProjects, manuscripts: curManuscripts } = stateRef.current;
      if (step.id === 'sb-step-2' || step.id === 'sb-step-3') {
        const target = curProjects.find((p) => p.code === 'TVU-2026-01') ?? curProjects[0];
        if (target) setSelectedProjectId(target.id);
      }
      if (step.id === 'sb-step-4') {
        const target = curProjects.find((p) => p.code === 'TVU-2026-04') ?? curProjects[0];
        if (target) setSelectedProjectId(target.id);
      }
      if (step.id === 'sb-step-5') {
        const target = curManuscripts.find((m) => m.code === 'MS-2026-018') ?? curManuscripts[0];
        if (target) setSelectedManuscriptId(target.id);
      }
      if (step.id === 'sb-step-6') {
        const target = curManuscripts.find((m) => m.code === 'MS-2026-014') ?? curManuscripts[0];
        if (target) setSelectedManuscriptId(target.id);
      }
    },
    [switchSandboxRole],
  );

  useEffect(() => {
    try {
      const snapshot: PersistedSandboxState = {
        version: 1,
        activeRole: activeAccount.role,
        activeNav,
        projects,
        manuscripts,
        reviewers,
        outputs,
        auditLogs,
        aiRuns,
        aiProposals,
        sandboxUsers,
        selectedProjectId,
        selectedManuscriptId,
        idCounter: idCounterRef.current,
      };
      window.localStorage.setItem(SANDBOX_STATE_STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // ignore storage quota or privacy-mode errors
    }
  }, [
    activeAccount.role,
    activeNav,
    projects,
    manuscripts,
    reviewers,
    outputs,
    auditLogs,
    aiRuns,
    aiProposals,
    sandboxUsers,
    selectedProjectId,
    selectedManuscriptId,
  ]);

  const handleResetSandbox = () => {
    try {
      window.localStorage.removeItem(SANDBOX_STATE_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    const fresh = createInitialSandboxState();
    setProjects(fresh.projects);
    setManuscripts(fresh.manuscripts);
    setReviewers(fresh.reviewers);
    setOutputs(fresh.outputs);
    setAuditLogs(fresh.auditLogs);
    setAiRuns(fresh.aiRuns);
    setAiProposals(fresh.aiProposals);
    idCounterRef.current = 1000;
    sandboxAttachmentsRef.current.clear();
    setSandboxUsers(createInitialSandboxUsers());
    setSelectedProjectId(fresh.projects[0]?.id ?? '');
    setSelectedManuscriptId(fresh.manuscripts[0]?.id ?? '');
    setDemoTourActive(false);
    showToast('Đã đặt lại toàn bộ dữ liệu Sandbox về trạng thái ban đầu.');
  };

  // In-memory Sandbox Handlers (matching backend business rules)
  const handleCreateProject = async (payload: {
    title: string;
    principalInvestigator: string;
    unit: string;
    field: string;
    budgetMillions: number;
    startDate?: string;
    deadlineDate?: string;
    abstractText?: string;
    rawDossierText?: string;
  }): Promise<boolean> => {
    const id = nextId();
    const code = `TVU-2026-${String(projects.length + 1).padStart(2, '0')}`;
    const start = payload.startDate || new Date().toISOString().slice(0, 10);
    const deadline =
      payload.deadlineDate || new Date(Date.now() + 180 * 86_400_000).toISOString().slice(0, 10);
    const daysLeft = Math.round(
      (new Date(`${deadline}T00:00:00`).getTime() - Date.now()) / 86_400_000,
    );
    const created: ResearchProject = {
      id,
      code,
      title: payload.title,
      principalInvestigator:
        activeAccount.role === 'pi' ? activeAccount.fullName : payload.principalInvestigator,
      ownerUsername: activeAccount.username,
      unit: activeAccount.role === 'pi' ? activeAccount.unit : payload.unit,
      field: payload.field,
      stage: 'Tiếp nhận',
      startDate: start,
      deadlineDate: deadline,
      daysUntilDeadline: daysLeft,
      budgetMillions: payload.budgetMillions,
      expectedOutputs: ['01 Báo cáo tổng kết', '01 Bài báo Tạp chí KH ĐH Trưng Vương'],
      abstract: payload.abstractText || payload.title,
      keywords: [payload.field],
      rawDossierText: payload.rawDossierText || `Hồ sơ Sandbox ${code}: ${payload.title}`,
      checklist: [
        { id: 'c1', label: '1. Đơn đăng ký thực hiện đề tài', status: 'Đạt', note: 'Mới tiếp nhận.' },
        { id: 'c2', label: '2. Thuyết minh đề cương chi tiết', status: 'Cần làm rõ', note: 'Chờ rà soát.' },
        { id: 'c3', label: '3. Lý lịch khoa học có xác nhận', status: 'Cần làm rõ', note: 'Chờ kiểm tra.' },
        { id: 'c4', label: '4. Dự toán kinh phí chi tiết', status: 'Cần làm rõ', note: 'Chờ đối chiếu.' },
        { id: 'c5', label: '5. Biên bản họp đề xuất đơn vị', status: 'Cần làm rõ', note: 'Chờ kiểm tra.' },
        { id: 'c6', label: '6. Cam kết không trùng lặp/đạo văn', status: 'Cần làm rõ', note: 'Chờ xác minh.' },
        { id: 'c7', label: '7. Minh chứng sản phẩm tiền đề', status: 'Cần làm rõ', note: 'Chờ kiểm tra.' },
      ],
      eligibleForJournalSync: false,
      extensionStatus: 'NONE',
      extensionCount: 0,
    };
    setProjects((prev) => [created, ...prev]);
    setSelectedProjectId(id);
    pushAudit('Đề tài QĐ 402', code, 'Tiếp nhận đề tài mới (Sandbox).', 'Tạo mới trong bộ nhớ Sandbox');
    showToast(`[Sandbox] Đã tạo đề tài ${code}.`);
    return true;
  };

  const handleUpdateProject = async (
    projectId: string,
    payload: {
      title?: string;
      field?: string;
      budgetMillions?: number;
      deadlineDate?: string;
      rawDossierText?: string;
    },
  ): Promise<boolean> => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        const nextDeadline = payload.deadlineDate ?? p.deadlineDate;
        const daysLeft = payload.deadlineDate
          ? Math.round((new Date(`${nextDeadline}T00:00:00`).getTime() - Date.now()) / 86_400_000)
          : p.daysUntilDeadline;
        return {
          ...p,
          title: payload.title ?? p.title,
          field: payload.field ?? p.field,
          budgetMillions: payload.budgetMillions ?? p.budgetMillions,
          deadlineDate: nextDeadline,
          daysUntilDeadline: daysLeft,
          rawDossierText: payload.rawDossierText ?? p.rawDossierText,
        };
      }),
    );
    const code = projects.find((p) => p.id === projectId)?.code ?? projectId;
    pushAudit('Đề tài QĐ 402', code, 'Cập nhật hồ sơ (Sandbox).', 'Lưu chỉnh sửa thuyết minh/thông tin');
    showToast(`[Sandbox] Đã lưu cập nhật cho ${code}.`);
    return true;
  };

  const handleUpdateChecklistItem = async (
    projectId: string,
    itemCode: string,
    status: DossierItemStatus,
    note?: string,
  ): Promise<boolean> => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              checklist: p.checklist.map((c) =>
                c.id === itemCode ? { ...c, status, note: note ?? c.note } : c,
              ),
            }
          : p,
      ),
    );
    showToast('[Sandbox] Đã cập nhật trạng thái thành phần hồ sơ.');
    return true;
  };

  const handleAdvanceProjectStage = async (
    projectId: string,
    note: string,
    options?: { acceptanceGrade?: string; councilDecisionCode?: string },
  ): Promise<boolean> => {
    const target = projects.find((p) => p.id === projectId);
    if (!target) return false;
    const idx = QD402_STAGES.indexOf(target.stage);
    if (idx < 0 || idx >= QD402_STAGES.length - 1) return false;
    const nextStage = QD402_STAGES[idx + 1];

    if (
      nextStage === 'Nghiệm thu' &&
      target.checklist
        .filter((c) => ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'].includes(c.id))
        .some((c) => c.status === 'Chưa đạt')
    ) {
      showToast('[Sandbox] Không thể duyệt sang Nghiệm thu khi mục 1–6 còn Chưa đạt.');
      return false;
    }
    if (nextStage === 'Lưu trữ' && target.checklist.some((c) => c.status !== 'Đạt')) {
      showToast('[Sandbox] Cần hoàn tất đủ 7/7 thành phần Đạt trước khi Lưu trữ.');
      return false;
    }

    const grade = nextStage === 'Nghiệm thu' ? options?.acceptanceGrade || 'Đạt' : target.acceptanceGrade;
    const decCode =
      nextStage === 'Nghiệm thu'
        ? options?.councilDecisionCode || target.councilDecisionCode
        : target.councilDecisionCode;

    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              stage: nextStage,
              humanApprovalNote: note,
              acceptanceGrade: grade,
              councilDecisionCode: decCode,
              eligibleForJournalSync:
                (nextStage === 'Nghiệm thu' || nextStage === 'Hoàn thiện' || nextStage === 'Lưu trữ') &&
                !p.linkedManuscriptId,
            }
          : p,
      ),
    );

    if (nextStage === 'Nghiệm thu') {
      const evidence = decCode || `QĐ-NT-${target.code}`;
      setOutputs((prev) => {
        const exists = prev.some((o) => o.evidenceCode === evidence || o.title === target.title);
        if (exists) return prev;
        return [
          {
            id: nextId(),
            lecturerName: target.principalInvestigator,
            lecturerCode: 'GV-TVU-SB',
            ownerUsername: target.ownerUsername,
            unit: target.unit,
            title: target.title,
            category: 'Đề tài KH&CN cấp Trường (Nghiệm thu)',
            baseHours: 240,
            totalAuthors: 1,
            role: 'Tác giả chính / Chủ nhiệm',
            convertedHours: 240,
            year: new Date().getFullYear(),
            evidenceCode: evidence,
            hemisSheet: 'NV',
            sourceOrigin: 'Đề tài QĐ 402',
            status: 'Chờ thẩm định',
          },
          ...prev,
        ];
      });
    }

    pushAudit('Đề tài QĐ 402', target.code, `Phê duyệt chuyển sang ${nextStage}.`, note);
    showToast(`[Sandbox] Đã duyệt ${target.code} sang giai đoạn ${nextStage}.`);
    return true;
  };

  const handleRequestProjectRevision = async (projectId: string, note: string): Promise<boolean> => {
    const target = projects.find((p) => p.id === projectId);
    if (!target) return false;
    setProjects((prev) =>
      prev.map((p) => (p.id === projectId ? { ...p, humanApprovalNote: note } : p)),
    );
    pushAudit('Đề tài QĐ 402', target.code, 'Yêu cầu bổ sung Mẫu TMP-04 (Sandbox).', note);
    showToast(`[Sandbox] Đã ghi nhận yêu cầu bổ sung (TMP-04) cho ${target.code}.`);
    return true;
  };

  const handleRequestExtension = async (
    projectId: string,
    requestedDeadlineDate: string,
    reason: string,
  ): Promise<boolean> => {
    const target = projects.find((p) => p.id === projectId);
    if (!target) return false;
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              extensionRequestedDate: requestedDeadlineDate,
              extensionReason: reason,
              extensionStatus: 'PENDING',
            }
          : p,
      ),
    );
    pushAudit(
      'Đề tài QĐ 402',
      target.code,
      `Đề nghị gia hạn đến ${requestedDeadlineDate}`,
      reason,
    );
    showToast(`[Sandbox] Đã gửi đề nghị gia hạn cho ${target.code}.`);
    return true;
  };

  const handleDecideExtension = async (
    projectId: string,
    approve: boolean,
    note?: string,
  ): Promise<boolean> => {
    const target = projects.find((p) => p.id === projectId);
    if (!target) return false;
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        const newDeadline =
          approve && p.extensionRequestedDate ? p.extensionRequestedDate : p.deadlineDate;
        const daysLeft = Math.round(
          (new Date(`${newDeadline}T00:00:00`).getTime() - Date.now()) / 86_400_000,
        );
        return {
          ...p,
          deadlineDate: newDeadline,
          daysUntilDeadline: daysLeft,
          extensionStatus: approve ? 'APPROVED' : 'REJECTED',
          extensionCount: approve ? (p.extensionCount ?? 0) + 1 : (p.extensionCount ?? 0),
          humanApprovalNote:
            note || (approve ? `Đã duyệt gia hạn đến ${newDeadline}.` : 'Từ chối gia hạn.'),
        };
      }),
    );
    pushAudit(
      'Đề tài QĐ 402',
      target.code,
      approve ? 'Phê duyệt gia hạn đề tài' : 'Từ chối đề nghị gia hạn',
      note || (approve ? 'Đã cập nhật hạn mốc mới' : 'Giữ nguyên hạn mốc hiện tại'),
    );
    showToast(
      approve
        ? `[Sandbox] Đã duyệt gia hạn cho ${target.code}.`
        : `[Sandbox] Đã từ chối gia hạn cho ${target.code}.`,
    );
    return true;
  };

  const handleSyncProjectToJournal = async (projectId: string): Promise<boolean> => {
    const prj = projects.find((p) => p.id === projectId);
    if (!prj || prj.linkedManuscriptId) return false;
    const msId = nextId();
    const msCode = `MS-2026-${String(20 + manuscripts.length).padStart(3, '0')}`;
    const createdMs: JournalManuscript = {
      id: msId,
      code: msCode,
      titleVi: prj.title,
      titleEn: '',
      authors: prj.principalInvestigator,
      correspondingAuthor: prj.principalInvestigator,
      ownerUsername: prj.ownerUsername,
      affiliation: `${prj.unit}, Trường Đại học Trưng Vương`,
      field: prj.field,
      step: 1,
      submittedDate: new Date().toISOString().slice(0, 10),
      daysInCurrentStep: 0,
      similarityPercent: 8.5,
      abstractVi: prj.abstract,
      keywords: prj.keywords,
      rawManuscriptText: `BẢN THẢO LIÊN THÔNG TỪ ${prj.code} (SANDBOX CHIỀU 1)\nTIÊU ĐỀ: ${prj.title}`,
      assignedReviewers: [],
      linkedProjectCode: prj.code,
      syncedToProject: false,
      reviewRound: 1,
    };
    setManuscripts((prev) => [createdMs, ...prev]);
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId ? { ...p, linkedManuscriptId: msId, eligibleForJournalSync: false } : p,
      ),
    );
    setSelectedManuscriptId(msId);
    pushAudit(
      'Tạp chí 12 bước',
      `${prj.code} -> ${msCode}`,
      'Liên thông Chiều 1 (Sandbox).',
      `Tạo bản thảo ${msCode} ở Bước 1`,
    );
    showToast(`[Sandbox] Liên thông Chiều 1 thành công: ${prj.code} -> ${msCode}.`);
    return true;
  };

  const handleCreateManuscript = async (payload: {
    titleVi: string;
    titleEn?: string;
    authors: string;
    affiliation: string;
    field?: string;
    rawManuscriptText?: string;
  }): Promise<boolean> => {
    const id = nextId();
    const code = `MS-2026-${String(20 + manuscripts.length).padStart(3, '0')}`;
    const created: JournalManuscript = {
      id,
      code,
      titleVi: payload.titleVi,
      titleEn: payload.titleEn || '',
      authors: payload.authors,
      correspondingAuthor: payload.authors.split(/[,;]|\s+và\s+|\s+&\s+/i)[0].trim(),
      ownerUsername: activeAccount.username,
      affiliation: payload.affiliation,
      field: payload.field || 'Khoa học ứng dụng',
      step: 1,
      submittedDate: new Date().toISOString().slice(0, 10),
      daysInCurrentStep: 0,
      similarityPercent: 9.0,
      abstractVi: payload.titleVi,
      keywords: [payload.field || 'Nghiên cứu'],
      rawManuscriptText: payload.rawManuscriptText || `Bản thảo Sandbox ${code}: ${payload.titleVi}`,
      assignedReviewers: [],
      syncedToProject: false,
      reviewRound: 1,
    };
    setManuscripts((prev) => [created, ...prev]);
    setSelectedManuscriptId(id);
    pushAudit('Tạp chí 12 bước', code, 'Tiếp nhận bản thảo mới (Sandbox).', 'Lưu ở Bước 1');
    showToast(`[Sandbox] Đã tiếp nhận bản thảo ${code}.`);
    return true;
  };

  const handleUpdateManuscript = async (
    id: string,
    payload: {
      titleVi?: string;
      titleEn?: string;
      authors?: string;
      affiliation?: string;
      field?: string;
      abstractVi?: string;
      similarityPercent?: number;
      rawManuscriptText?: string;
      authorRevisionResponse?: string;
    },
  ): Promise<boolean> => {
    const target = manuscripts.find((m) => m.id === id);
    const shouldAutoAdvance = Boolean(
      target && target.step === 8 && payload.authorRevisionResponse?.trim(),
    );
    setManuscripts((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              titleVi: payload.titleVi ?? m.titleVi,
              titleEn: payload.titleEn ?? m.titleEn,
              authors: payload.authors ?? m.authors,
              affiliation: payload.affiliation ?? m.affiliation,
              field: payload.field ?? m.field,
              abstractVi: payload.abstractVi ?? m.abstractVi,
              similarityPercent:
                payload.similarityPercent !== undefined
                  ? payload.similarityPercent
                  : m.similarityPercent,
              rawManuscriptText: payload.rawManuscriptText ?? m.rawManuscriptText,
              authorRevisionResponse: payload.authorRevisionResponse ?? m.authorRevisionResponse,
              step: shouldAutoAdvance ? 9 : m.step,
            }
          : m,
      ),
    );
    if (shouldAutoAdvance && target) {
      pushAudit(
        'Tạp chí 12 bước',
        target.code,
        'Tác giả nộp bản chỉnh sửa & giải trình (Bước 8 → 9)',
        payload.authorRevisionResponse!.slice(0, 120),
      );
      showToast(`[Sandbox] Đã gửi giải trình chỉnh sửa — ${target.code} chuyển sang Bước 9.`);
    } else {
      showToast('[Sandbox] Đã lưu chỉnh sửa bản thảo.');
    }
    return true;
  };

  const handleUpdateJournalStep = async (
    id: string,
    nextStep: JournalStepIndex,
  ): Promise<boolean> => {
    const target = manuscripts.find((m) => m.id === id);
    if (!target || target.step === 12) return false;
    if (nextStep === 12) {
      showToast('[Sandbox] Bước 12 phải thực hiện qua chức năng Cấp DOI & Đồng bộ Chiều 2 của Tổng Biên tập.');
      return false;
    }
    if ((target.step === 9 && nextStep === 10) || (target.step === 10 && nextStep === 9)) {
      if (!activeAccount.permissions.canApproveJournalPublication) {
        showToast('[Sandbox] Chỉ Tổng Biên tập mới có quyền duyệt hoặc thu hồi Duyệt đăng số (Bước 10).');
        return false;
      }
    } else if (!activeAccount.permissions.canManageJournalSteps) {
      showToast('[Sandbox] Thao tác chuyển bước biên tập hằng ngày thuộc Chuyên viên Tạp chí Khoa học.');
      return false;
    }
    setManuscripts((prev) =>
      prev.map((m) => (m.id === id ? { ...m, step: nextStep, daysInCurrentStep: 0 } : m)),
    );
    pushAudit(
      'Tạp chí 12 bước',
      target.code,
      `Chuyển sang Bước ${nextStep} (Sandbox).`,
      `Xác nhận Bước ${nextStep}`,
    );
    showToast(`[Sandbox] Đã chuyển ${target.code} sang Bước ${nextStep}.`);
    return true;
  };

  const handleAssignReviewer = async (
    manuscriptId: string,
    reviewerId: string,
    acknowledgeWarning = false,
  ): Promise<boolean> => {
    const ms = manuscripts.find((m) => m.id === manuscriptId);
    const rev = reviewers.find((r) => r.id === reviewerId);
    if (!ms || !rev) return false;
    const coi = checkConflictOfInterest(ms, rev);
    if (coi.level === 'HARD') {
      showToast(coi.text || 'Bị chặn COI.');
      return false;
    }
    if (coi.level === 'HIGH' && !acknowledgeWarning) {
      showToast('Cần xác nhận ngoại lệ COI trước khi mời.');
      return false;
    }
    if (isReviewerAlreadyAssigned(ms.assignedReviewers, rev)) return false;

    const label = `${rev.name} (${rev.affiliation})`;
    setManuscripts((prev) =>
      prev.map((m) =>
        m.id === manuscriptId
          ? { ...m, assignedReviewers: [...m.assignedReviewers, label], step: m.step < 5 ? 5 : m.step }
          : m,
      ),
    );
    setReviewers((prev) =>
      prev.map((r) => (r.id === reviewerId ? { ...r, activeReviews: r.activeReviews + 1 } : r)),
    );
    pushAudit('Tạp chí 12 bước', ms.code, `Kiểm tra COI (${coi.level})`, `Đã mời phản biện: ${label}`);
    showToast(`[Sandbox] Đã phân công ${rev.name} phản biện ${ms.code}.`);
    return true;
  };

  const handleUnassignReviewer = async (
    manuscriptId: string,
    reviewerId: string,
  ): Promise<boolean> => {
    const ms = manuscripts.find((m) => m.id === manuscriptId);
    const rev = reviewers.find((r) => r.id === reviewerId);
    if (!ms || !rev) return false;
    setManuscripts((prev) =>
      prev.map((m) =>
        m.id === manuscriptId
          ? {
              ...m,
              assignedReviewers: m.assignedReviewers.filter(
                (lbl) => !lbl.toLowerCase().includes(rev.name.toLowerCase()),
              ),
            }
          : m,
      ),
    );
    setReviewers((prev) =>
      prev.map((r) =>
        r.id === reviewerId ? { ...r, activeReviews: Math.max(0, r.activeReviews - 1) } : r,
      ),
    );
    pushAudit('Tạp chí 12 bước', ms.code, 'Gỡ phân công phản biện', `Gỡ ${rev.name}`);
    showToast(`[Sandbox] Đã gỡ ${rev.name} khỏi ${ms.code}.`);
    return true;
  };

  const handleSaveReviewSynthesis = async (
    manuscriptId: string,
    payload: { recommendation: string; blindedSummary: string; startNextRound?: boolean },
  ): Promise<boolean> => {
    const ms = manuscripts.find((m) => m.id === manuscriptId);
    if (!ms) return false;
    let scrubbed = payload.blindedSummary;
    for (const r of reviewers) {
      if (r.name) {
        const escaped = r.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        scrubbed = scrubbed.replace(new RegExp(escaped, 'gi'), '[Phản biện ẩn danh]');
      }
    }
    const nextRound = payload.startNextRound ? (ms.reviewRound ?? 1) + 1 : (ms.reviewRound ?? 1);
    setManuscripts((prev) =>
      prev.map((m) =>
        m.id === manuscriptId
          ? {
              ...m,
              reviewRound: nextRound,
              reviewRecommendation: payload.recommendation,
              blindedReviewSummary: scrubbed,
            }
          : m,
      ),
    );
    pushAudit(
      'Tạp chí 12 bước',
      ms.code,
      `Lưu tổng hợp phản biện Vòng R${nextRound}`,
      `Khuyến nghị: ${payload.recommendation}`,
    );
    showToast(`[Sandbox] Đã lưu phiếu tổng hợp phản biện ẩn danh (Vòng R${nextRound}).`);
    return true;
  };

  const handleSyncDoiToProject = async (
    manuscriptId: string,
    doi: string,
    volumeIssue: string,
    year: number,
  ): Promise<boolean> => {
    const ms = manuscripts.find((m) => m.id === manuscriptId);
    if (!ms) return false;
    if (ms.step < 12) {
      releaseReviewersForManuscript(ms.assignedReviewers);
    }
    setManuscripts((prev) =>
      prev.map((m) =>
        m.id === manuscriptId
          ? { ...m, step: 12, doi, volumeIssue, publicationYear: year, syncedToProject: true }
          : m,
      ),
    );
    if (ms.linkedProjectCode) {
      setProjects((prev) =>
        prev.map((p) =>
          p.code === ms.linkedProjectCode
            ? {
                ...p,
                stage: 'Lưu trữ',
                publishedDoi: doi,
                publishedCitation: `${ms.correspondingAuthor} (${year}), Tạp chí KH ĐH Trưng Vương, ${volumeIssue}.`,
                checklist: p.checklist.map((c) =>
                  c.id === 'c7' ? { ...c, status: 'Đạt', note: `Đã đồng bộ DOI ${doi}.` } : c,
                ),
              }
            : p,
        ),
      );
    }
    const evidence = `DOI: ${doi}`;
    setOutputs((prev) => {
      if (prev.some((o) => o.evidenceCode === evidence)) return prev;
      const authorCount = Math.max(1, ms.authors.split(/[,;]|\s+và\s+|\s+&\s+/i).length);
      return [
        {
          id: nextId(),
          lecturerName: ms.correspondingAuthor,
          lecturerCode: 'GV-TVU-SB',
          ownerUsername: ms.ownerUsername,
          unit: ms.affiliation.split(',')[0].trim(),
          title: ms.titleVi,
          category: 'Bài báo Tạp chí KH ĐH Trưng Vương',
          baseHours: 180,
          totalAuthors: authorCount,
          role: 'Tác giả chính / Chủ nhiệm',
          convertedHours: calculateQD287Hours(
            'Bài báo Tạp chí KH ĐH Trưng Vương',
            authorCount,
            'Tác giả chính / Chủ nhiệm',
          ),
          year,
          evidenceCode: evidence,
          hemisSheet: 'BBKH',
          sourceOrigin: 'Liên thông Tạp chí (Chiều 2)',
          status: 'Chờ thẩm định',
        },
        ...prev,
      ];
    });
    pushAudit(
      'Tạp chí 12 bước',
      ms.code,
      `Cấp DOI ${doi} & đồng bộ Chiều 2 (Sandbox).`,
      'Lưu trữ đề tài & tạo dòng HEMIS BBKH',
    );
    showToast(`[Sandbox] Đã cấp DOI ${doi} và đồng bộ Chiều 2 thành công.`);
    return true;
  };

  const handleAddOutput = async (payload: {
    lecturerName: string;
    lecturerCode: string;
    unit: string;
    title: string;
    category: string;
    totalAuthors: number;
    role: string;
    year: number;
    evidenceCode: string;
  }): Promise<boolean> => {
    const cat = payload.category as ProductCategoryQD287;
    const role = payload.role as ResearchOutputRecord['role'];
    const baseHours = QD287_BASE_HOURS[cat] ?? 180;
    const convertedHours = calculateQD287Hours(cat, payload.totalAuthors, role, baseHours);
    const hemisSheet: 'NV' | 'BBKH' =
      cat === 'Đề tài KH&CN cấp Trường (Nghiệm thu)' ||
      cat === 'Sáng kiến cải tiến kỹ thuật / Quản lý'
        ? 'NV'
        : 'BBKH';
    const created: ResearchOutputRecord = {
      id: nextId(),
      lecturerName: payload.lecturerName,
      lecturerCode: payload.lecturerCode || 'GV-TVU-SB',
      ownerUsername: activeAccount.username,
      unit: payload.unit,
      title: payload.title,
      category: cat,
      baseHours,
      totalAuthors: payload.totalAuthors,
      role,
      convertedHours,
      year: payload.year,
      evidenceCode: payload.evidenceCode,
      hemisSheet,
      sourceOrigin: 'Nhập trực tiếp',
      status: 'Chờ thẩm định',
    };
    setOutputs((prev) => [created, ...prev]);
    showToast(`[Sandbox] Đã ghi nhận ${convertedHours} giờ NCKH chờ thẩm định.`);
    return true;
  };

  const handleUpdateOutput = async (
    id: string,
    payload: {
      title?: string;
      category?: string;
      totalAuthors?: number;
      role?: string;
      year?: number;
      evidenceCode?: string;
    },
  ): Promise<boolean> => {
    setOutputs((prev) =>
      prev.map((o) => {
        if (o.id !== id) return o;
        const cat = (payload.category as ProductCategoryQD287 | undefined) ?? o.category;
        const role = (payload.role as ResearchOutputRecord['role'] | undefined) ?? o.role;
        const totalAuthors = payload.totalAuthors ?? o.totalAuthors;
        const baseHours = QD287_BASE_HOURS[cat] ?? o.baseHours;
        const convertedHours = calculateQD287Hours(cat, totalAuthors, role, baseHours);
        const hemisSheet: 'NV' | 'BBKH' =
          cat === 'Đề tài KH&CN cấp Trường (Nghiệm thu)' ||
          cat === 'Sáng kiến cải tiến kỹ thuật / Quản lý'
            ? 'NV'
            : 'BBKH';
        return {
          ...o,
          title: payload.title ?? o.title,
          category: cat,
          role,
          totalAuthors,
          baseHours,
          convertedHours,
          year: payload.year ?? o.year,
          evidenceCode: payload.evidenceCode ?? o.evidenceCode,
          hemisSheet,
          status: o.status === 'Yêu cầu bổ sung' ? 'Chờ thẩm định' : o.status,
          reviewNote: o.status === 'Yêu cầu bổ sung' ? undefined : o.reviewNote,
        };
      }),
    );
    showToast('[Sandbox] Đã cập nhật sản phẩm QĐ 287.');
    return true;
  };

  const handleApproveOutput = async (id: string): Promise<boolean> => {
    setOutputs((prev) =>
      prev.map((o) => (o.id === id ? { ...o, status: 'Đã thẩm định', reviewNote: undefined } : o)),
    );
    showToast('[Sandbox] Đã thẩm định đạt sản phẩm QĐ 287.');
    return true;
  };

  const handleRejectOutput = async (id: string, reason: string): Promise<boolean> => {
    setOutputs((prev) =>
      prev.map((o) => (o.id === id ? { ...o, status: 'Yêu cầu bổ sung', reviewNote: reason } : o)),
    );
    showToast('[Sandbox] Đã gửi yêu cầu bổ sung minh chứng QĐ 287.');
    return true;
  };

  const handleDeleteOutput = async (id: string): Promise<boolean> => {
    setOutputs((prev) => prev.filter((o) => o.id !== id));
    showToast('[Sandbox] Đã xóa sản phẩm QĐ 287.');
    return true;
  };

  const handleConfirmProposal = async (proposalId: string): Promise<boolean> => {
    setAiProposals((prev) =>
      prev.map((p) =>
        p.id === proposalId
          ? {
              ...p,
              status: 'CONFIRMED',
              decidedBy: activeAccount.username,
              decidedAt: new Date().toISOString(),
            }
          : p,
      ),
    );
    showToast(`[Sandbox] Đã xác nhận áp dụng Đề xuất AI #${proposalId}.`);
    return true;
  };

  const handleRejectProposal = async (proposalId: string): Promise<boolean> => {
    setAiProposals((prev) =>
      prev.map((p) =>
        p.id === proposalId
          ? {
              ...p,
              status: 'REJECTED',
              decidedBy: activeAccount.username,
              decidedAt: new Date().toISOString(),
            }
          : p,
      ),
    );
    showToast(`[Sandbox] Đã từ chối Đề xuất AI #${proposalId}.`);
    return true;
  };

  const visibleNavItems = NAV_ITEMS.filter((item) => activeAccount.allowedNavs.includes(item.id));
  const currentNavMeta =
    visibleNavItems.find((n) => n.id === activeNav) ?? visibleNavItems[0] ?? NAV_ITEMS[0];

  return (
    <div className="min-h-screen flex bg-[var(--g-main)] text-[var(--ink)]">
      <a href="#workspace-main" className="skip-link">
        Chuyển đến nội dung chính
      </a>

      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-[var(--ink)]/35 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[292px] app-sidebar bg-[#397ECF] border-r border-[var(--brand-600)] flex-col transition-transform lg:sticky lg:top-0 lg:h-screen lg:flex lg:translate-x-0 shrink-0 ${
          mobileMenuOpen ? 'flex translate-x-0' : 'hidden -translate-x-full'
        }`}
      >
        <div className="h-14 px-5 border-b border-white/15 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              aria-hidden="true"
              className="shrink-0 text-[var(--ink)]"
            >
              <path d="M3.5 6.5C3.5 5.67 4.17 5 5 5h6.5v14H5c-.83 0-1.5-.67-1.5-1.5v-11Z" />
              <path d="M20.5 6.5C20.5 5.67 19.83 5 19 5h-6.5v14H19c.83 0 1.5-.67 1.5-1.5v-11Z" />
            </svg>
            <div className="truncate text-[14px]">
              <span className="font-medium text-[var(--ink)]">TVU</span>
              <span className="font-mono text-[13px] text-[var(--muted)]"> · KH&amp;CN AI</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="w-10 h-10 -mr-2 inline-flex items-center justify-center text-[var(--muted)] hover:text-[var(--ink)] lg:hidden cursor-pointer"
            aria-label="Đóng thanh điều hướng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto" aria-label="Điều hướng trải nghiệm">
          {visibleNavItems.map((item) => {
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  setActiveNav(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`relative w-full min-h-[40px] flex items-center px-3.5 rounded-[6px] text-[12.5px] uppercase tracking-[0.015em] text-left cursor-pointer ${
                  active
                    ? 'bg-white border border-[var(--brand-200)] text-[var(--brand-800)] font-medium before:content-[""] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:bg-[var(--brand-500)]'
                    : 'border border-transparent text-[var(--muted)] hover:text-[var(--ink)] hover:bg-white/10'
                }`}
              >
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="px-5 py-4 border-t border-white/15 space-y-3 shrink-0">
          <div className="min-w-0">
            <div className="text-[14px] font-medium text-[var(--ink)] truncate">
              {activeAccount.fullName}
            </div>
            <div className="text-[13px] text-[var(--muted)] truncate">{activeAccount.roleLabel}</div>
          </div>

          <div>
            <label htmlFor="sb-role-select" className="block text-[13px] font-medium text-[var(--muted)] mb-1">
              Chuyển vai trò
            </label>
            <RoleSwitcher
              accounts={SANDBOX_ACCOUNTS}
              value={activeAccount.role}
              onChange={switchSandboxRole}
            />
          </div>

          <div className="flex items-center gap-3 text-[13px]">
            <button
              type="button"
              onClick={handleResetSandbox}
              className="link-draw text-[var(--ink)]"
            >
              Đặt lại dữ liệu
            </button>
            <span className="text-[var(--muted)]" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={onExit}
              className="link-draw text-[var(--muted)] hover:text-[var(--ink)]"
            >
              Thoát
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 border-b border-[var(--line)] bg-[var(--g-main)] shrink-0">
          <div className="wrap-page h-full flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="w-11 h-11 -ml-2.5 inline-flex items-center justify-center text-[var(--muted)] hover:text-[var(--ink)] lg:hidden cursor-pointer shrink-0"
                aria-label="Mở thanh điều hướng"
                aria-expanded={mobileMenuOpen}
              >
                <Menu className="w-5 h-5" />
              </button>
              <span className="text-[13px] text-[var(--muted)] truncate">
                {currentNavMeta.breadcrumb}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="inline-flex items-center gap-2 min-h-[36px] px-3 rounded-[6px] bg-[#397ECF] border border-[#397ECF] text-[13px] font-semibold text-white hover:bg-[#2F6BB3] cursor-pointer"
                title="Tìm nhanh (Ctrl+K)"
              >
                <Search className="w-3.5 h-3.5" aria-hidden="true" />
                <kbd className="hidden md:inline font-mono text-[13px] text-white">Ctrl K</kbd>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDemoTourActive(true);
                  applyDemoStep(0);
                }}
                className="inline-flex items-center min-h-[36px] px-3 rounded-[6px] bg-[#397ECF] border border-[#397ECF] text-[13px] font-semibold text-white hover:bg-[#2F6BB3] cursor-pointer"
              >
                {demoTourActive ? 'Chạy lại 9 bước' : 'Hướng dẫn 9 bước'}
              </button>
            </div>
          </div>
        </header>

        {toastMessage && (
          <div className="wrap-page pt-4">
            <div
              role="status"
              className="px-4 py-2.5 bg-[var(--ink)] text-[var(--g-main)] text-[14px] rounded-[6px] flex items-center justify-between gap-3"
            >
              <span>{toastMessage}</span>
              <button
                type="button"
                onClick={() => setToastMessage(null)}
                className="text-[13px] text-[var(--g-alt)]/80 hover:text-white shrink-0 cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        )}

        <main id="workspace-main" className="flex-1 min-w-0 wrap-page py-6 sm:py-8 space-y-6">
          {activeNav === 'dashboard' && (
            <ExecutiveDashboardView
              activeAccount={activeAccount}
              dashboardSummary={dashboardSummary}
              projects={visibleProjects}
              manuscripts={visibleManuscripts}
              outputs={visibleOutputs}
              onNavigate={setActiveNav}
              onSelectProject={setSelectedProjectId}
              onSelectManuscript={setSelectedManuscriptId}
            />
          )}

          {activeNav === 'qd402' && (
            <QD402ModuleView
              activeAccount={activeAccount}
              projects={visibleProjects}
              selectedProjectId={selectedProjectId}
              onSelectProject={setSelectedProjectId}
              onCreateProject={handleCreateProject}
              onUpdateProject={handleUpdateProject}
              onUpdateChecklistItem={handleUpdateChecklistItem}
              onAdvanceStage={handleAdvanceProjectStage}
              onRequestRevision={handleRequestProjectRevision}
              onRequestExtension={handleRequestExtension}
              onDecideExtension={handleDecideExtension}
              onSyncToJournal={handleSyncProjectToJournal}
              onRejectProject={async (projectId, reason) => {
                setProjects((prev) =>
                  prev.map((p) =>
                    p.id === projectId
                      ? {
                          ...p,
                          lifecycleStatus: 'REJECTED',
                          lifecycleStatusLabel: 'Từ chối / Không đạt',
                          closureReason: reason,
                          eligibleForJournalSync: false,
                        }
                      : p,
                  ),
                );
                showToast('[Sandbox] Đã từ chối hồ sơ đề tài.');
                return true;
              }}
              onWithdrawProject={async (projectId, reason) => {
                setProjects((prev) =>
                  prev.map((p) =>
                    p.id === projectId
                      ? {
                          ...p,
                          lifecycleStatus: 'WITHDRAWN',
                          lifecycleStatusLabel: 'Đã rút hồ sơ',
                          closureReason: reason,
                          eligibleForJournalSync: false,
                        }
                      : p,
                  ),
                );
                showToast('[Sandbox] Đã rút hồ sơ đề tài.');
                return true;
              }}
              onOpenLinkedManuscript={(msId) => {
                setSelectedManuscriptId(msId);
                setActiveNav('journal');
              }}
              onConfirmProposal={handleConfirmProposal}
              onRejectProposal={handleRejectProposal}
            />
          )}

          {activeNav === 'journal' && (
            <JournalModuleView
              activeAccount={activeAccount}
              manuscripts={visibleManuscripts}
              reviewers={activeAccount.permissions.canViewReviewers ? reviewers : []}
              selectedManuscriptId={selectedManuscriptId}
              onSelectManuscript={setSelectedManuscriptId}
              onCreateManuscript={handleCreateManuscript}
              onUpdateManuscript={handleUpdateManuscript}
              onUpdateStep={handleUpdateJournalStep}
              onAssignReviewer={handleAssignReviewer}
              onUnassignReviewer={handleUnassignReviewer}
              onSaveReviewSynthesis={handleSaveReviewSynthesis}
              onSyncDoiToProject={handleSyncDoiToProject}
              onRejectManuscript={async (manuscriptId, reason) => {
                const ms = manuscripts.find((m) => m.id === manuscriptId);
                if (ms) releaseReviewersForManuscript(ms.assignedReviewers);
                setManuscripts((prev) =>
                  prev.map((m) =>
                    m.id === manuscriptId
                      ? {
                          ...m,
                          lifecycleStatus: 'REJECTED',
                          lifecycleStatusLabel: 'Từ chối / Không đạt',
                          closureReason: reason,
                        }
                      : m,
                  ),
                );
                showToast('[Sandbox] Đã từ chối đăng bản thảo.');
                return true;
              }}
              onWithdrawManuscript={async (manuscriptId, reason) => {
                const ms = manuscripts.find((m) => m.id === manuscriptId);
                if (ms) releaseReviewersForManuscript(ms.assignedReviewers);
                setManuscripts((prev) =>
                  prev.map((m) =>
                    m.id === manuscriptId
                      ? {
                          ...m,
                          lifecycleStatus: 'WITHDRAWN',
                          lifecycleStatusLabel: 'Đã rút hồ sơ',
                          closureReason: reason,
                        }
                      : m,
                  ),
                );
                showToast('[Sandbox] Đã rút bản thảo bài báo.');
                return true;
              }}
              onCreateReviewer={async (payload) => {
                setReviewers((prev) => [
                  ...prev,
                  {
                    id: nextId(),
                    name: payload.name,
                    academicTitle: payload.academicTitle,
                    affiliation: payload.affiliation,
                    isInternalTVU: payload.internalTvu,
                    unit: payload.unit,
                    narrowSpecialties: payload.narrowSpecialties,
                    keywords: payload.keywords,
                    activeReviews: 0,
                  },
                ]);
                showToast(`[Sandbox] Đã thêm chuyên gia "${payload.name}".`);
                return true;
              }}
              onUpdateReviewer={async (reviewerId, payload) => {
                setReviewers((prev) =>
                  prev.map((r) =>
                    r.id === reviewerId
                      ? {
                          ...r,
                          name: payload.name,
                          academicTitle: payload.academicTitle,
                          affiliation: payload.affiliation,
                          isInternalTVU: payload.internalTvu,
                          unit: payload.unit,
                          narrowSpecialties: payload.narrowSpecialties,
                          keywords: payload.keywords,
                        }
                      : r,
                  ),
                );
                showToast(`[Sandbox] Đã cập nhật chuyên gia "${payload.name}".`);
                return true;
              }}
              onDeleteReviewer={async (reviewerId) => {
                setReviewers((prev) => prev.filter((r) => r.id !== reviewerId));
                showToast('[Sandbox] Đã xóa chuyên gia khỏi danh mục.');
                return true;
              }}
              onConfirmProposal={handleConfirmProposal}
              onRejectProposal={handleRejectProposal}
            />
          )}

          {activeNav === 'qd287_hemis' && (
            <QD287HemisView
              activeAccount={activeAccount}
              outputs={visibleOutputs}
              onAddOutput={handleAddOutput}
              onUpdateOutput={handleUpdateOutput}
              onApproveOutput={handleApproveOutput}
              onRejectOutput={handleRejectOutput}
              onDeleteOutput={handleDeleteOutput}
            />
          )}

          {activeNav === 'ai_governance' && (
            <AIGovernanceView
              activeAccount={activeAccount}
              projects={visibleProjects}
              manuscripts={visibleManuscripts}
              reviewers={activeAccount.permissions.canViewReviewers ? reviewers : []}
              auditLogs={scopedAuditLogs}
              aiRuns={scopedAiRuns}
              aiProposals={scopedAiProposals}
              onConfirmProposal={handleConfirmProposal}
              onRejectProposal={handleRejectProposal}
            />
          )}

          {activeNav === 'admin_console' && (
            <AdminConsoleView
              activeAccount={activeAccount}
              reviewers={reviewers}
              onCreateReviewer={async (payload) => {
                setReviewers((prev) => [
                  ...prev,
                  {
                    id: nextId(),
                    name: payload.name,
                    academicTitle: payload.academicTitle,
                    affiliation: payload.affiliation,
                    isInternalTVU: payload.internalTvu,
                    unit: payload.unit,
                    narrowSpecialties: payload.narrowSpecialties,
                    keywords: payload.keywords,
                    activeReviews: 0,
                  },
                ]);
                showToast(`[Sandbox] Đã thêm chuyên gia "${payload.name}".`);
                return true;
              }}
              onUpdateReviewer={async (reviewerId, payload) => {
                setReviewers((prev) =>
                  prev.map((r) =>
                    r.id === reviewerId
                      ? {
                          ...r,
                          name: payload.name,
                          academicTitle: payload.academicTitle,
                          affiliation: payload.affiliation,
                          isInternalTVU: payload.internalTvu,
                          unit: payload.unit,
                          narrowSpecialties: payload.narrowSpecialties,
                          keywords: payload.keywords,
                        }
                      : r,
                  ),
                );
                showToast(`[Sandbox] Đã cập nhật chuyên gia "${payload.name}".`);
                return true;
              }}
              onDeleteReviewer={async (reviewerId) => {
                setReviewers((prev) => prev.filter((r) => r.id !== reviewerId));
                showToast('[Sandbox] Đã xóa chuyên gia khỏi danh mục.');
                return true;
              }}
              onNotify={showToast}
            />
          )}

          {activeNav === 'user_guide' && (
            <UserGuideView activeAccount={activeAccount} onNavigate={setActiveNav} />
          )}

          {demoTourActive && <div className="h-36 shrink-0" aria-hidden="true" />}
        </main>

        <CommandPalette
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          allowedNavs={activeAccount.allowedNavs}
          projects={visibleProjects}
          manuscripts={visibleManuscripts}
          outputs={visibleOutputs}
          onNavigate={setActiveNav}
          onSelectProject={setSelectedProjectId}
          onSelectManuscript={setSelectedManuscriptId}
        />

        {demoTourActive && (
          <SandboxDemoBar
            steps={SANDBOX_DEMO_STEPS}
            currentIndex={demoStepIdx}
            onPrev={() => applyDemoStep(Math.max(0, demoStepIdx - 1))}
            onNext={() =>
              applyDemoStep(Math.min(SANDBOX_DEMO_STEPS.length - 1, demoStepIdx + 1))
            }
            onExit={() => setDemoTourActive(false)}
          />
        )}
      </div>
    </div>
  );
}
