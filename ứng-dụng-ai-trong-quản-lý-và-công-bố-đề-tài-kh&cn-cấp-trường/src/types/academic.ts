export type QD402Stage =
  | 'Tiếp nhận'
  | 'Xét duyệt'
  | 'Giao nhiệm vụ'
  | 'Theo dõi tiến độ'
  | 'Nghiệm thu'
  | 'Hoàn thiện'
  | 'Lưu trữ';

export const QD402_STAGES: QD402Stage[] = [
  'Tiếp nhận',
  'Xét duyệt',
  'Giao nhiệm vụ',
  'Theo dõi tiến độ',
  'Nghiệm thu',
  'Hoàn thiện',
  'Lưu trữ',
];

export type DossierItemStatus = 'Đạt' | 'Chưa đạt' | 'Cần làm rõ';

export interface DossierChecklistItem {
  id: string;
  label: string;
  status: DossierItemStatus;
  note: string;
}

export type RecordLifecycleStatus = 'ACTIVE' | 'REJECTED' | 'WITHDRAWN';

export interface ResearchProject {
  id: string;
  code: string;
  title: string;
  principalInvestigator: string;
  ownerUsername?: string;
  unit: string;
  field: string;
  stage: QD402Stage;
  startDate: string;
  deadlineDate: string;
  daysUntilDeadline: number;
  budgetMillions: number;
  expectedOutputs: string[];
  abstract: string;
  keywords: string[];
  rawDossierText: string;
  checklist: DossierChecklistItem[];
  linkedManuscriptId?: string;
  eligibleForJournalSync?: boolean;
  publishedDoi?: string;
  publishedCitation?: string;
  humanApprovalNote?: string;
  lifecycleStatus?: RecordLifecycleStatus;
  lifecycleStatusLabel?: string;
  closureReason?: string;
  extensionRequestedDate?: string;
  extensionReason?: string;
  extensionStatus?: 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED';
  extensionCount?: number;
  acceptanceGrade?: string;
  councilDecisionCode?: string;
}

export const JOURNAL_12_STEPS = [
  '1. Tiếp nhận bản thảo',
  '2. Sơ loại thể thức',
  '3. Kiểm tra trùng lặp',
  '4. Phân công Biên tập viên',
  '5. Mời phản biện',
  '6. Đang phản biện kín',
  '7. Tổng hợp ý kiến phản biện',
  '8. Tác giả chỉnh sửa',
  '9. Thẩm định sau sửa',
  '10. Duyệt đăng số',
  '11. Biên tập & Dàn trang',
  '12. Xuất bản & Cấp DOI',
] as const;

export type JournalStepIndex = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export interface JournalManuscript {
  id: string;
  code: string;
  titleVi: string;
  titleEn: string;
  authors: string;
  correspondingAuthor: string;
  ownerUsername?: string;
  affiliation: string;
  field: string;
  step: JournalStepIndex;
  submittedDate: string;
  daysInCurrentStep: number;
  similarityPercent: number | null;
  abstractVi: string;
  keywords: string[];
  rawManuscriptText: string;
  assignedReviewers: string[];
  linkedProjectCode?: string;
  doi?: string;
  volumeIssue?: string;
  publicationYear?: number;
  syncedToProject?: boolean;
  lifecycleStatus?: RecordLifecycleStatus;
  lifecycleStatusLabel?: string;
  closureReason?: string;
  reviewRound?: number;
  reviewRecommendation?: 'ACCEPT' | 'MINOR_REVISION' | 'MAJOR_REVISION' | 'REJECT' | string;
  blindedReviewSummary?: string;
  authorRevisionResponse?: string;
}

export interface ReviewerProfile {
  id: string;
  name: string;
  academicTitle: string;
  affiliation: string;
  isInternalTVU: boolean;
  unit: string;
  narrowSpecialties: string[];
  keywords: string[];
  activeReviews: number;
}

export type ProductCategoryQD287 =
  | 'Bài báo quốc tế (WoS/Scopus)'
  | 'Bài báo Tạp chí HĐGSNN (>= 0.75đ)'
  | 'Bài báo Tạp chí KH ĐH Trưng Vương'
  | 'Đề tài KH&CN cấp Trường (Nghiệm thu)'
  | 'Sách chuyên khảo / Giáo trình'
  | 'Sáng kiến cải tiến kỹ thuật / Quản lý';

export interface ResearchOutputRecord {
  id: string;
  lecturerName: string;
  lecturerCode: string;
  ownerUsername?: string;
  unit: string;
  title: string;
  category: ProductCategoryQD287;
  baseHours: number;
  totalAuthors: number;
  role: 'Tác giả chính / Chủ nhiệm' | 'Tác giả liên hệ' | 'Đồng tác giả';
  convertedHours: number;
  year: number;
  evidenceCode: string;
  hemisSheet: 'NV' | 'BBKH';
  sourceOrigin: 'Nhập trực tiếp' | 'Liên thông Tạp chí (Chiều 2)' | 'Đề tài QĐ 402' | (string & {});
  status: 'Đã thẩm định' | 'Chờ thẩm định' | 'Yêu cầu bổ sung';
  reviewNote?: string;
}

export interface HumanDecisionLog {
  id: string;
  timestamp: string;
  module: string;
  recordCode: string;
  aiProposalSummary: string;
  humanAction: string;
  actor: string;
  requestId?: string;
}

export interface AiRunRecord {
  id: string;
  taskType: string;
  promptVersion: string;
  targetRecordCode?: string;
  actorUsername: string;
  providerMode: string;
  modelId: string;
  piiMaskedCount: number;
  promptInjectionDetected: boolean;
  status: 'SUCCESS' | 'FAILED';
  latencyMs: number;
  errorMessage?: string;
  requestId?: string;
  createdAt: string;
}

export interface AiProposalRecord {
  id: string;
  aiRunId: string;
  proposalType: string;
  targetModule: string;
  targetId: string;
  targetCode: string;
  summary: string;
  payloadJson: string;
  status: 'PENDING' | 'CONFIRMED' | 'REJECTED';
  createdBy: string;
  decidedBy?: string;
  decidedAt?: string;
  decisionNote?: string;
  createdAt: string;
}

export interface CrossrefVerificationResult {
  normalizedDoi: string;
  validSyntax: boolean;
  liveChecked: boolean;
  foundInCrossref: boolean;
  title?: string;
  publisher?: string;
  publishedYear?: number;
  statusNote: string;
}

export type ActiveNavSection =
  | 'dashboard'
  | 'qd402'
  | 'journal'
  | 'qd287_hemis'
  | 'ai_governance'
  | 'admin_console'
  | 'user_guide';

export type UserRoleKey =
  | 'pi'
  | 'research_specialist'
  | 'research_manager'
  | 'journal_specialist'
  | 'journal_manager'
  | 'executive_board'
  | 'system_admin';

export interface RolePermissions {
  canViewDashboard: boolean;
  canRunExecutiveAI: boolean;
  canCreateProject: boolean;
  canEditProjectDossier?: boolean;
  canEditChecklist?: boolean;
  canRequestRevisionTmp04?: boolean;
  canApproveProjectStage: boolean;
  canSyncProjectToJournal: boolean;
  canSubmitManuscript: boolean;
  canEditManuscript?: boolean;
  canManageJournalSteps: boolean;
  canApproveJournalPublication?: boolean;
  canViewReviewers?: boolean;
  canAssignReviewers: boolean;
  canPublishAndSyncDoi: boolean;
  canAddOutputQD287: boolean;
  canEditOutputQD287?: boolean;
  canApproveOutputQD287: boolean;
  canExportHemis: boolean;
  canViewGovernance: boolean;
  canManageUsers?: boolean;
  canManageReviewers?: boolean;
  canRejectProject?: boolean;
  canRejectManuscript?: boolean;
  canConfirmProposalQD402?: boolean;
  canConfirmProposalJournal?: boolean;
  scopeNote: string;
}

export interface SimulatedAccount {
  id: string;
  username?: string;
  lecturerCode?: string;
  role: UserRoleKey;
  roleLabel: string;
  fullName: string;
  title: string;
  unit: string;
  defaultNav: ActiveNavSection;
  allowedNavs: ActiveNavSection[];
  permissions: RolePermissions;
}

export interface HealthStatus {
  service: string;
  status: string;
  database?: string;
  aiProvider?: string;
  aiModel?: string;
}

export interface DashboardSummary {
  totalProjects: number;
  overdueOrSoonProjectsCount: number;
  totalManuscripts: number;
  stalledManuscriptsCount: number;
  linkedProjectsCount: number;
  totalOutputs: number;
  totalConvertedHours: number;
  pendingProposalsCount: number;
  totalAiRuns: number;
  failedAiRuns: number;
  totalPiiMasked: number;
  projectsByStage: Record<string, number>;
  overdueOrSoonProjects: ResearchProject[];
  stalledManuscripts: JournalManuscript[];
}

export interface McpRpcResponse {
  jsonrpc: string;
  id: string;
  result?: Record<string, unknown>;
  error?: { code: number; message: string };
}

export interface AdminUserRecord {
  id: string;
  username: string;
  fullName: string;
  title: string;
  unit: string;
  lecturerCode: string;
  role:
    | 'PI'
    | 'RESEARCH_SPECIALIST'
    | 'RESEARCH_MANAGER'
    | 'JOURNAL_SPECIALIST'
    | 'JOURNAL_MANAGER'
    | 'EXECUTIVE_BOARD'
    | 'SYSTEM_ADMIN';
  roleLabel: string;
  active: boolean;
  tokenVersion: number;
  createdAt?: string;
}

export type AttachmentEntityType = 'PROJECT' | 'MANUSCRIPT' | 'OUTPUT';

export interface AttachmentRecord {
  id: string;
  entityType: AttachmentEntityType;
  entityId: string;
  originalFilename: string;
  contentType: string;
  sizeBytes: number;
  storageProvider: string;
  uploadedBy: string;
  uploadedAt?: string;
}
