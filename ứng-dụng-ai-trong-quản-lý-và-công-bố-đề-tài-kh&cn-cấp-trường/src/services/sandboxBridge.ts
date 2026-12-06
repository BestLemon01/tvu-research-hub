import type {
  AttachmentEntityType,
  AttachmentRecord,
  CrossrefVerificationResult,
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
  downloadHemisCsv: (sheet: 'NV' | 'BBKH') => Promise<void>;
  callMcp: (method: string, params?: Record<string, unknown>) => Promise<McpRpcResponse>;
  listAttachments?: (entityType: AttachmentEntityType, entityId: string) => Promise<AttachmentRecord[]>;
  uploadAttachment?: (entityType: AttachmentEntityType, entityId: string, file: File) => Promise<AttachmentRecord>;
  downloadAttachment?: (attachmentId: string, filename: string) => Promise<void>;
  deleteAttachment?: (attachmentId: string) => Promise<void>;
}

let activeHandlers: SandboxRuntimeHandlers | null = null;

export function registerSandboxHandlers(handlers: SandboxRuntimeHandlers | null): void {
  activeHandlers = handlers;
}

export function getSandboxHandlers(): SandboxRuntimeHandlers | null {
  return activeHandlers;
}
