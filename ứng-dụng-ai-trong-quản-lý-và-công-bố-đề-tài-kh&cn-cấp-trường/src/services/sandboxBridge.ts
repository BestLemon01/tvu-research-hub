import type {
  AdminUserRecord,
  AttachmentEntityType,
  AttachmentRecord,
  CrossrefVerificationResult,
  HumanDecisionLog,
  McpRpcResponse,
} from '../types/academic';
import type { AIAnalyzeResponse, AITaskType } from './aiClient';

export interface SandboxRuntimeHandlers {
  runAIAnalysis: (
    taskType: AITaskType,
    inputContent: string,
    options?: { targetId?: string; createProposal?: boolean },
  ) => Promise<AIAnalyzeResponse>;
  extractDocument: (
    file: File,
  ) => Promise<{ filename: string; fileType: string; characterCount: number; text: string }>;
  verifyDoi: (doi: string) => Promise<CrossrefVerificationResult>;
  downloadHemisCsv: (sheet: 'NV' | 'BBKH', year?: number) => Promise<void>;
  callMcp: (method: string, params?: Record<string, unknown>) => Promise<McpRpcResponse>;
  listAttachments?: (entityType: AttachmentEntityType, entityId: string) => Promise<AttachmentRecord[]>;
  uploadAttachment?: (entityType: AttachmentEntityType, entityId: string, file: File) => Promise<AttachmentRecord>;
  downloadAttachment?: (attachmentId: string, filename: string) => Promise<void>;
  deleteAttachment?: (attachmentId: string) => Promise<void>;
  getTimeline?: (entityType: 'PROJECT' | 'MANUSCRIPT', entityId: string) => Promise<HumanDecisionLog[]>;
  listAdminUsers?: () => Promise<AdminUserRecord[]>;
  createAdminUser?: (payload: {
    username: string;
    password: string;
    fullName: string;
    title?: string;
    unit: string;
    lecturerCode?: string;
    role: AdminUserRecord['role'];
  }) => Promise<AdminUserRecord>;
  updateAdminUser?: (
    userId: string,
    payload: {
      fullName?: string;
      title?: string;
      unit?: string;
      role?: AdminUserRecord['role'];
      active?: boolean;
    },
  ) => Promise<AdminUserRecord>;
  resetAdminUserPassword?: (userId: string, newPassword: string) => Promise<AdminUserRecord>;
}

let activeHandlers: SandboxRuntimeHandlers | null = null;

export function registerSandboxHandlers(handlers: SandboxRuntimeHandlers | null): void {
  activeHandlers = handlers;
}

export function getSandboxHandlers(): SandboxRuntimeHandlers | null {
  return activeHandlers;
}
