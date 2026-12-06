import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  FlaskConical,
  FolderKanban,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  Play,
  RotateCcw,
  Scale,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ExecutiveDashboardView } from '../components/ExecutiveDashboardView';
import { QD402ModuleView } from '../components/QD402ModuleView';
import { JournalModuleView } from '../components/JournalModuleView';
import { QD287HemisView } from '../components/QD287HemisView';
import { AIGovernanceView } from '../components/AIGovernanceView';
import { UserGuideView } from '../components/UserGuideView';
import { registerSandboxHandlers } from '../services/sandboxBridge';
import type { AIAnalyzeResponse, AITaskType } from '../services/aiClient';
import {
  QD402_STAGES,
  type ActiveNavSection,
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
import { SandboxDemoBar } from './SandboxDemoBar';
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
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Điều hành & Cảnh báo', breadcrumb: 'Sandbox / Tổng quan KH&CN', icon: LayoutDashboard },
  { id: 'qd402', label: 'Đề tài KH&CN (QĐ 402)', breadcrumb: 'Sandbox / Vòng đời 07 giai đoạn', icon: FolderKanban },
  { id: 'journal', label: 'Tòa soạn Tạp chí (12 bước)', breadcrumb: 'Sandbox / Quy trình xuất bản & COI', icon: BookOpen },
  { id: 'qd287_hemis', label: 'Quy đổi QĐ 287 & HEMIS', breadcrumb: 'Sandbox / Quy đổi giờ chuẩn', icon: Scale },
  { id: 'ai_governance', label: 'Kiểm soát AI & MCP', breadcrumb: 'Sandbox / Proposals, MCP & Audit', icon: ShieldCheck },
  { id: 'user_guide', label: 'Hướng dẫn sử dụng', breadcrumb: 'Sandbox / Tài liệu vận hành', icon: HelpCircle },
];

function neutralizeCsv(val: string | number): string {
  const raw = String(val ?? '');
  const trimmed = raw.trimStart();
  const safe =
    raw.length > 0 && (/^[=+\-@\t\r\n]/.test(raw) || /^[=+\-@]/.test(trimmed))
      ? `'${raw}`
      : raw;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export default function SandboxWorkspace({ onExit }: SandboxWorkspaceProps) {
  const initial = useMemo(() => createInitialSandboxState(), []);

  const [activeAccount, setActiveAccount] = useState<SimulatedAccount>(SANDBOX_ACCOUNTS[0]);
  const [activeNav, setActiveNav] = useState<ActiveNavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [projects, setProjects] = useState<ResearchProject[]>(initial.projects);
  const [manuscripts, setManuscripts] = useState<JournalManuscript[]>(initial.manuscripts);
  const [reviewers, setReviewers] = useState<ReviewerProfile[]>(initial.reviewers);
  const [outputs, setOutputs] = useState<ResearchOutputRecord[]>(initial.outputs);
  const [auditLogs, setAuditLogs] = useState<HumanDecisionLog[]>(initial.auditLogs);
  const [aiRuns, setAiRuns] = useState<AiRunRecord[]>([]);
  const [aiProposals, setAiProposals] = useState<AiProposalRecord[]>([]);

  const [selectedProjectId, setSelectedProjectId] = useState<string>(initial.projects[0]?.id ?? '');
  const [selectedManuscriptId, setSelectedManuscriptId] = useState<string>(initial.manuscripts[0]?.id ?? '');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [demoTourActive, setDemoTourActive] = useState(false);
  const [demoStepIdx, setDemoStepIdx] = useState(0);

  const idCounterRef = useRef(100);
  const nextId = () => String(++idCounterRef.current);
  const sandboxAttachmentsRef = useRef<Map<string, { meta: AttachmentRecord; blob: Blob }>>(new Map());

  // Refs so registered sandbox handlers always read latest state
  const stateRef = useRef({ activeAccount, projects, manuscripts, reviewers, outputs });
  stateRef.current = { activeAccount, projects, manuscripts, reviewers, outputs };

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

  useEffect(() => {
    registerSandboxHandlers({
      runAIAnalysis: async (
        taskType: AITaskType,
        inputContent: string,
        options?: { targetId?: string; createProposal?: boolean },
      ): Promise<AIAnalyzeResponse> => {
        await new Promise((r) => window.setTimeout(r, 450));
        const { activeAccount: user, projects: prjs, manuscripts: mss } = stateRef.current;
        const piiMatches = inputContent.match(/(?:\b0\d{9}\b|[\w.+-]+@[\w.-]+\.\w{2,}|\b\d{12}\b)/g) ?? [];
        const runNum = ++idCounterRef.current;
        const targetPrj = options?.targetId ? prjs.find((p) => p.id === options.targetId) : undefined;
        const targetMs = options?.targetId ? mss.find((m) => m.id === options.targetId) : undefined;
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
- Toàn bộ sản phẩm trong bảng áp dụng đúng công thức chia giờ nhiều tác giả (**1/3 ưu tiên + 2/3 chia đều**).
- Các dòng \`Chờ thẩm định\` chưa được cộng vào tổng giờ chính thức của Ban Giám hiệu.

### 2. Kiểm tra minh chứng HEMIS
- Khuyến nghị kiểm tra mã DOI / Số Quyết định nghiệm thu trước khi xuất CSV Sheet **BBKH** và **NV**.`;
          structuredJson = { mode: 'sandbox_dry_run', formula: '1/3 lead + 2/3 shared', status: 'VERIFIED' };
        } else {
          summary = 'Tổng hợp Điều hành Sandbox: 03 đề tài cần bám hạn QĐ 402 và 01 bản thảo phản biện >14 ngày.';
          markdown = `### 1. Điểm nghẽn tiến độ nổi bật (Sandbox)
- **Đề tài QĐ 402:** TVU-2026-03 quá hạn báo cáo tiến độ 6 ngày; TVU-2026-02 và TVU-2026-04 sắp đến hạn.
- **Tòa soạn 12 bước:** MS-2026-016 đang ở Bước 6 quá 14 ngày (19 ngày).

### 2. Ba chỉ đạo ưu tiên tuần này
1. Phòng KHCN-ĐMST đôn đốc báo cáo tiến độ TVU-2026-03 và kích hoạt Liên thông Chiều 1 cho TVU-2026-04.
2. Tòa soạn Tạp chí nhắc phiếu phản biện MS-2026-016 và cấp DOI Chiều 2 cho MS-2026-014.
3. Rà soát thẩm định các dòng QĐ 287 còn ở trạng thái \`Chờ thẩm định\` trước kỳ xuất HEMIS.`;
          structuredJson = { mode: 'sandbox_dry_run', priorityActions: 3 };
        }

        if (options?.createProposal && (taskType === 'qd402_review' || taskType === 'journal_triage') && options.targetId) {
          proposalId = ++idCounterRef.current;
          proposalStatus = 'PENDING';
          const newProp: AiProposalRecord = {
            id: String(proposalId),
            aiRunId: String(runNum),
            proposalType: taskType === 'qd402_review' ? 'REQUEST_REVISION_TMP04' : 'JOURNAL_TRIAGE_NOTE',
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
          return { filename: file.name, fileType: lower.split('.').pop() || 'txt', characterCount: text.length, text };
        }
        const preview = `[SANDBOX EXTRACT] Đã nhận tệp "${file.name}" (${Math.round(file.size / 1024)} KB).\nTrong chế độ Sandbox cục bộ (không tải tệp lên server), nội dung mẫu được nạp sẵn để bạn thử AI rà soát ngay.\n(Chế độ đăng nhập thật sẽ dùng Apache POI / PDFBox trên backend Spring Boot để trích xuất nguyên văn .docx/.pdf.)`;
        return { filename: file.name, fileType: lower.endsWith('.pdf') ? 'pdf' : 'docx', characterCount: preview.length, text: preview };
      },

      verifyDoi: async (doi: string) => {
        const normalized = doi.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, '').replace(/^doi:\s*/i, '');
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
            ? 'Định dạng DOI hợp lệ (kết quả mô phỏng trong Sandbox — không gọi API ngoài).'
            : 'Mã DOI không đúng chuẩn quốc tế 10.xxxx/...',
        };
      },

      downloadHemisCsv: async (sheet: 'NV' | 'BBKH') => {
        const rows = stateRef.current.outputs.filter((o) => o.hemisSheet === sheet);
        const headers =
          sheet === 'NV'
            ? ['Mã cán bộ', 'Họ và tên', 'Đơn vị', 'Tên nhiệm vụ', 'Loại hình', 'Năm', 'Số tác giả', 'Vai trò', 'Giờ QĐ 287', 'Minh chứng', 'Trạng thái']
            : ['Mã cán bộ', 'Họ và tên', 'Đơn vị', 'Tên bài báo', 'Phân loại', 'Năm', 'Số tác giả', 'Vai trò', 'Giờ QĐ 287', 'Mã DOI', 'Trạng thái'];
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
        a.download = `SANDBOX_HEMIS_${sheet}_${new Date().getFullYear()}.csv`;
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
          const ms = stateRef.current.manuscripts.find((m) => Number(m.id) === Number(args.manuscriptId));
          const rev = stateRef.current.reviewers.find((r) => Number(r.id) === Number(args.reviewerId));
          if (!ms || !rev) {
            return { jsonrpc: '2.0', id, error: { code: -32602, message: 'Không tìm thấy bản thảo hoặc chuyên gia trong Sandbox.' } };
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
            result: { sandbox: true, normalizedDoi: String(args.doi ?? ''), validSyntax: true, statusNote: 'Xác thực mô phỏng trong Sandbox.' },
          };
        }
        return {
          jsonrpc: '2.0',
          id,
          result: { sandbox: true, dryRun: true, requiresConfirm: true, proposalStatus: 'PENDING', projectId: args.projectId },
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
    });

    return () => {
      registerSandboxHandlers(null);
    };
  }, []);

  const visibleProjects = useMemo(
    () => (activeAccount.role === 'pi' ? projects.filter((p) => p.ownerUsername === activeAccount.username) : projects),
    [activeAccount, projects],
  );

  const visibleManuscripts = useMemo(() => {
    if (activeAccount.role !== 'pi') return manuscripts;
    return manuscripts
      .filter((m) => m.ownerUsername === activeAccount.username)
      .map((m) => ({ ...m, assignedReviewers: [] }));
  }, [activeAccount, manuscripts]);

  const visibleOutputs = useMemo(
    () => (activeAccount.role === 'pi' ? outputs.filter((o) => o.lecturerCode === activeAccount.lecturerCode) : outputs),
    [activeAccount, outputs],
  );

  const dashboardSummary = useMemo<DashboardSummary>(() => {
    const overdueOrSoonProjects = projects.filter((p) => p.daysUntilDeadline <= 10 && p.stage !== 'Lưu trữ');
    const stalledManuscripts = manuscripts.filter((m) => m.step === 6 && m.daysInCurrentStep > 14);
    const totalConvertedHours = outputs
      .filter((o) => o.status === 'Đã thẩm định')
      .reduce((acc, o) => Math.round((acc + o.convertedHours) * 10) / 10, 0);
    const projectsByStage: Record<string, number> = {};
    for (const st of QD402_STAGES) {
      projectsByStage[st] = projects.filter((p) => p.stage === st).length;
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

  const switchSandboxRole = useCallback(
    (role: UserRoleKey, targetNav?: ActiveNavSection) => {
      const next = SANDBOX_ACCOUNTS.find((a) => a.role === role) ?? SANDBOX_ACCOUNTS[0];
      setActiveAccount(next);
      setActiveNav(targetNav && next.allowedNavs.includes(targetNav) ? targetNav : next.defaultNav);
      setMobileMenuOpen(false);
    },
    [],
  );

  const applyDemoStep = useCallback(
    (idx: number) => {
      const step = SANDBOX_DEMO_STEPS[idx];
      if (!step) return;
      setDemoStepIdx(idx);
      switchSandboxRole(step.role, step.targetNav);
      if (step.id === 'sb-step-2' || step.id === 'sb-step-3') setSelectedProjectId('1');
      if (step.id === 'sb-step-4') setSelectedProjectId('4');
      if (step.id === 'sb-step-5') setSelectedManuscriptId('1');
      if (step.id === 'sb-step-6') setSelectedManuscriptId('3');
    },
    [switchSandboxRole],
  );

  const handleResetSandbox = () => {
    const fresh = createInitialSandboxState();
    setProjects(fresh.projects);
    setManuscripts(fresh.manuscripts);
    setReviewers(fresh.reviewers);
    setOutputs(fresh.outputs);
    setAuditLogs(fresh.auditLogs);
    setAiRuns([]);
    setAiProposals([]);
    setSelectedProjectId(fresh.projects[0]?.id ?? '');
    setSelectedManuscriptId(fresh.manuscripts[0]?.id ?? '');
    setDemoTourActive(false);
    showToast('Đã đặt lại toàn bộ dữ liệu Sandbox về trạng thái ban đầu.');
  };

  // In-memory Sandbox action handlers
  const handleCreateProject = async (payload: {
    title: string;
    principalInvestigator: string;
    unit: string;
    field: string;
    budgetMillions: number;
    rawDossierText?: string;
  }): Promise<boolean> => {
    const id = nextId();
    const code = `TVU-2026-${String(projects.length + 1).padStart(2, '0')}`;
    const created: ResearchProject = {
      id,
      code,
      title: payload.title,
      principalInvestigator: activeAccount.role === 'pi' ? activeAccount.fullName : payload.principalInvestigator,
      ownerUsername: activeAccount.username,
      unit: activeAccount.role === 'pi' ? activeAccount.unit : payload.unit,
      field: payload.field,
      stage: 'Tiếp nhận',
      startDate: new Date().toISOString().slice(0, 10),
      deadlineDate: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10),
      daysUntilDeadline: 30,
      budgetMillions: payload.budgetMillions,
      expectedOutputs: ['01 Báo cáo tổng kết', '01 Bài báo Tạp chí KH ĐH Trưng Vương'],
      abstract: payload.title,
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
    };
    setProjects((prev) => [created, ...prev]);
    setSelectedProjectId(id);
    pushAudit('Đề tài QĐ 402', code, 'Tiếp nhận đề tài mới (Sandbox).', 'Tạo mới trong bộ nhớ Sandbox');
    showToast(`[Sandbox] Đã tạo đề tài ${code}.`);
    return true;
  };

  const handleUpdateProject = async (projectId: string, rawDossierText: string): Promise<boolean> => {
    setProjects((prev) => prev.map((p) => (p.id === projectId ? { ...p, rawDossierText } : p)));
    const code = projects.find((p) => p.id === projectId)?.code ?? projectId;
    pushAudit('Đề tài QĐ 402', code, 'Cập nhật thuyết minh (Sandbox).', 'Lưu chỉnh sửa thuyết minh');
    showToast(`[Sandbox] Đã lưu thuyết minh cho ${code}.`);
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
          ? { ...p, checklist: p.checklist.map((c) => (c.id === itemCode ? { ...c, status, note: note ?? c.note } : c)) }
          : p,
      ),
    );
    showToast('[Sandbox] Đã cập nhật trạng thái thành phần hồ sơ.');
    return true;
  };

  const handleAdvanceProjectStage = async (projectId: string, note: string): Promise<boolean> => {
    const target = projects.find((p) => p.id === projectId);
    if (!target) return false;
    const idx = QD402_STAGES.indexOf(target.stage);
    if (idx < 0 || idx >= QD402_STAGES.length - 1) return false;
    const nextStage = QD402_STAGES[idx + 1];
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              stage: nextStage,
              humanApprovalNote: note,
              eligibleForJournalSync: (nextStage === 'Nghiệm thu' || nextStage === 'Hoàn thiện' || nextStage === 'Lưu trữ') && !p.linkedManuscriptId,
            }
          : p,
      ),
    );
    pushAudit('Đề tài QĐ 402', target.code, `Phê duyệt chuyển sang ${nextStage}.`, note);
    showToast(`[Sandbox] Đã duyệt ${target.code} sang giai đoạn ${nextStage}.`);
    return true;
  };

  const handleRequestProjectRevision = async (projectId: string, note: string): Promise<boolean> => {
    const target = projects.find((p) => p.id === projectId);
    if (!target) return false;
    setProjects((prev) => prev.map((p) => (p.id === projectId ? { ...p, humanApprovalNote: note } : p)));
    pushAudit('Đề tài QĐ 402', target.code, 'Yêu cầu bổ sung Mẫu TMP-04 (Sandbox).', note);
    showToast(`[Sandbox] Đã ghi nhận yêu cầu bổ sung (TMP-04) cho ${target.code}.`);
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
    };
    setManuscripts((prev) => [createdMs, ...prev]);
    setProjects((prev) =>
      prev.map((p) => (p.id === projectId ? { ...p, linkedManuscriptId: msId, eligibleForJournalSync: false } : p)),
    );
    setSelectedManuscriptId(msId);
    pushAudit('Tạp chí 12 bước', `${prj.code} -> ${msCode}`, 'Liên thông Chiều 1 (Sandbox).', `Tạo bản thảo ${msCode} ở Bước 1`);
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
    };
    setManuscripts((prev) => [created, ...prev]);
    setSelectedManuscriptId(id);
    pushAudit('Tạp chí 12 bước', code, 'Tiếp nhận bản thảo mới (Sandbox).', 'Lưu ở Bước 1');
    showToast(`[Sandbox] Đã tiếp nhận bản thảo ${code}.`);
    return true;
  };

  const handleUpdateManuscript = async (
    id: string,
    payload: { titleEn?: string; rawManuscriptText?: string },
  ): Promise<boolean> => {
    setManuscripts((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              titleEn: payload.titleEn ?? m.titleEn,
              rawManuscriptText: payload.rawManuscriptText ?? m.rawManuscriptText,
            }
          : m,
      ),
    );
    showToast('[Sandbox] Đã lưu chỉnh sửa bản thảo.');
    return true;
  };

  const handleUpdateJournalStep = async (id: string, nextStep: JournalStepIndex): Promise<boolean> => {
    const target = manuscripts.find((m) => m.id === id);
    if (!target || target.step === 12) return false;
    setManuscripts((prev) => prev.map((m) => (m.id === id ? { ...m, step: nextStep, daysInCurrentStep: 0 } : m)));
    pushAudit('Tạp chí 12 bước', target.code, `Chuyển sang Bước ${nextStep} (Sandbox).`, `Xác nhận Bước ${nextStep}`);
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
    setReviewers((prev) => prev.map((r) => (r.id === reviewerId ? { ...r, activeReviews: r.activeReviews + 1 } : r)));
    pushAudit('Tạp chí 12 bước', ms.code, `Kiểm tra COI (${coi.level})`, `Đã mời phản biện: ${label}`);
    showToast(`[Sandbox] Đã phân công ${rev.name} phản biện ${ms.code}.`);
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
                checklist: p.checklist.map((c) => (c.id === 'c6' ? { ...c, status: 'Đạt', note: `Đã đồng bộ DOI ${doi}.` } : c)),
              }
            : p,
        ),
      );
    }
    const newOut: ResearchOutputRecord = {
      id: nextId(),
      lecturerName: ms.correspondingAuthor,
      lecturerCode: 'GV-TVU-SB',
      unit: ms.affiliation.split(',')[0].trim(),
      title: ms.titleVi,
      category: 'Bài báo Tạp chí KH ĐH Trưng Vương',
      baseHours: 180,
      totalAuthors: Math.max(1, ms.authors.split(/[,;]|\s+và\s+|\s+&\s+/i).length),
      role: 'Tác giả chính / Chủ nhiệm',
      convertedHours: calculateQD287Hours(
        'Bài báo Tạp chí KH ĐH Trưng Vương',
        Math.max(1, ms.authors.split(/[,;]|\s+và\s+|\s+&\s+/i).length),
        'Tác giả chính / Chủ nhiệm',
      ),
      year,
      evidenceCode: `DOI: ${doi}`,
      hemisSheet: 'BBKH',
      sourceOrigin: 'Liên thông Tạp chí (Chiều 2)',
      status: 'Chờ thẩm định',
    };
    setOutputs((prev) => [newOut, ...prev]);
    pushAudit('Tạp chí 12 bước', ms.code, `Cấp DOI ${doi} & đồng bộ Chiều 2 (Sandbox).`, 'Lưu trữ đề tài & tạo dòng HEMIS BBKH');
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
      cat === 'Đề tài KH&CN cấp Trường (Nghiệm thu)' || cat === 'Sáng kiến cải tiến kỹ thuật / Quản lý'
        ? 'NV'
        : 'BBKH';
    const created: ResearchOutputRecord = {
      id: nextId(),
      lecturerName: payload.lecturerName,
      lecturerCode: payload.lecturerCode || 'GV-TVU-SB',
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

  const handleApproveOutput = async (id: string): Promise<boolean> => {
    setOutputs((prev) => prev.map((o) => (o.id === id ? { ...o, status: 'Đã thẩm định' } : o)));
    showToast('[Sandbox] Đã thẩm định đạt sản phẩm QĐ 287.');
    return true;
  };

  const handleConfirmProposal = async (proposalId: string): Promise<boolean> => {
    setAiProposals((prev) =>
      prev.map((p) =>
        p.id === proposalId
          ? { ...p, status: 'CONFIRMED', decidedBy: activeAccount.username, decidedAt: new Date().toISOString() }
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
          ? { ...p, status: 'REJECTED', decidedBy: activeAccount.username, decidedAt: new Date().toISOString() }
          : p,
      ),
    );
    showToast(`[Sandbox] Đã từ chối Đề xuất AI #${proposalId}.`);
    return true;
  };

  const visibleNavItems = NAV_ITEMS.filter((item) => activeAccount.allowedNavs.includes(item.id));
  const currentNavMeta = visibleNavItems.find((n) => n.id === activeNav) ?? visibleNavItems[0] ?? NAV_ITEMS[0];

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#0F172A]">
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden" onClick={() => setMobileMenuOpen(false)} />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 flex-col transition-transform lg:sticky lg:top-0 lg:h-screen lg:flex lg:translate-x-0 ${
          mobileMenuOpen ? 'flex translate-x-0' : 'hidden -translate-x-full'
        }`}
      >
        <div className="h-16 px-4 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-md bg-amber-600 text-white flex items-center justify-center shrink-0">
              <FlaskConical className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[13px] font-bold text-slate-900 leading-tight truncate">TVU Sandbox</div>
              <div className="text-[11px] text-amber-700 font-medium truncate">Môi trường Demo cô lập</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="p-1.5 text-slate-500 hover:text-slate-900 lg:hidden"
            aria-label="Đóng thanh điều hướng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Điều hướng Sandbox">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveNav(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors text-left ${
                  active ? 'bg-[#1E3A8A] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 space-y-2 bg-amber-50/40">
          <div className="px-2 py-1">
            <div className="text-xs font-semibold text-slate-900 truncate">{activeAccount.fullName}</div>
            <div className="text-[11px] text-slate-500 truncate">{activeAccount.roleLabel}</div>
          </div>

          <div className="space-y-1 pt-1.5 border-t border-amber-200/70">
            <div className="px-2 text-[10px] font-semibold uppercase tracking-wide text-amber-800">
              Đổi vai trò Sandbox (4 vai trò)
            </div>
            {SANDBOX_ACCOUNTS.map((acc) => {
              const selected = acc.role === activeAccount.role;
              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => switchSandboxRole(acc.role)}
                  className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs transition-colors flex items-center justify-between gap-1 ${
                    selected
                      ? 'bg-[#1E3A8A]/10 text-[#1E3A8A] font-semibold'
                      : 'text-slate-600 hover:bg-white hover:text-slate-900'
                  }`}
                >
                  <span className="truncate">{acc.roleLabel}</span>
                  {selected && <span className="w-1.5 h-1.5 rounded-full bg-[#1E3A8A] shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
          <div className="flex items-center gap-2 min-w-0">
            <FlaskConical className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            <span className="font-semibold">CHẾ ĐỘ SANDBOX DEMO:</span>
            <span className="truncate text-amber-800">
              Dữ liệu chạy hoàn toàn cục bộ trong bộ nhớ trình duyệt — không ghi vào CSDL thật.
            </span>
          </div>
          <button
            type="button"
            onClick={handleResetSandbox}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 font-medium shrink-0"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Đặt lại dữ liệu</span>
          </button>
        </div>

        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 -ml-2 text-slate-600 hover:text-slate-900 lg:hidden"
              aria-label="Mở thanh điều hướng"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="text-[11px] text-slate-500 truncate">{currentNavMeta.breadcrumb}</div>
              <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate">{currentNavMeta.label}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setDemoTourActive(true);
                applyDemoStep(0);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] transition-colors whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{demoTourActive ? 'Chạy lại Demo 9 bước' : 'Demo 9 bước'}</span>
            </button>

            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Thoát Sandbox</span>
            </button>
          </div>
        </header>

        {toastMessage && (
          <div
            role="status"
            className="mx-4 sm:mx-6 mt-4 px-4 py-2.5 bg-slate-900 text-white text-xs font-medium rounded-lg flex items-center justify-between gap-3"
          >
            <span>{toastMessage}</span>
            <button type="button" onClick={() => setToastMessage(null)} className="text-slate-300 hover:text-white shrink-0">
              Đóng
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-6">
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
              onSyncToJournal={handleSyncProjectToJournal}
              onRejectProject={async (projectId, reason) => {
                setProjects((prev) =>
                  prev.map((p) =>
                    p.id === projectId
                      ? { ...p, lifecycleStatus: 'REJECTED', lifecycleStatusLabel: 'Từ chối / Không đạt', closureReason: reason, eligibleForJournalSync: false }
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
                      ? { ...p, lifecycleStatus: 'WITHDRAWN', lifecycleStatusLabel: 'Đã rút hồ sơ', closureReason: reason, eligibleForJournalSync: false }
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
              reviewers={reviewers}
              selectedManuscriptId={selectedManuscriptId}
              onSelectManuscript={setSelectedManuscriptId}
              onCreateManuscript={handleCreateManuscript}
              onUpdateManuscript={handleUpdateManuscript}
              onUpdateStep={handleUpdateJournalStep}
              onAssignReviewer={handleAssignReviewer}
              onSyncDoiToProject={handleSyncDoiToProject}
              onRejectManuscript={async (manuscriptId, reason) => {
                setManuscripts((prev) =>
                  prev.map((m) =>
                    m.id === manuscriptId
                      ? { ...m, lifecycleStatus: 'REJECTED', lifecycleStatusLabel: 'Từ chối / Không đạt', closureReason: reason }
                      : m,
                  ),
                );
                showToast('[Sandbox] Đã từ chối đăng bản thảo.');
                return true;
              }}
              onWithdrawManuscript={async (manuscriptId, reason) => {
                setManuscripts((prev) =>
                  prev.map((m) =>
                    m.id === manuscriptId
                      ? { ...m, lifecycleStatus: 'WITHDRAWN', lifecycleStatusLabel: 'Đã rút hồ sơ', closureReason: reason }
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
              onConfirmProposal={handleConfirmProposal}
              onRejectProposal={handleRejectProposal}
            />
          )}

          {activeNav === 'qd287_hemis' && (
            <QD287HemisView
              activeAccount={activeAccount}
              outputs={visibleOutputs}
              onAddOutput={handleAddOutput}
              onApproveOutput={handleApproveOutput}
            />
          )}

          {activeNav === 'ai_governance' && (
            <AIGovernanceView
              activeAccount={activeAccount}
              projects={visibleProjects}
              manuscripts={visibleManuscripts}
              reviewers={reviewers}
              auditLogs={auditLogs}
              aiRuns={aiRuns}
              aiProposals={aiProposals}
              onConfirmProposal={handleConfirmProposal}
              onRejectProposal={handleRejectProposal}
            />
          )}

          {activeNav === 'user_guide' && (
            <UserGuideView activeAccount={activeAccount} onNavigate={setActiveNav} />
          )}

          {demoTourActive && <div className="h-36 shrink-0" aria-hidden="true" />}
        </main>

        {demoTourActive && (
          <SandboxDemoBar
            steps={SANDBOX_DEMO_STEPS}
            currentIndex={demoStepIdx}
            onPrev={() => applyDemoStep(Math.max(0, demoStepIdx - 1))}
            onNext={() => applyDemoStep(Math.min(SANDBOX_DEMO_STEPS.length - 1, demoStepIdx + 1))}
            onExit={() => setDemoTourActive(false)}
          />
        )}
      </div>
    </div>
  );
}
