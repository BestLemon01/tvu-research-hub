package com.tvu.research.security;

import com.tvu.research.entity.enums.AiTaskType;
import com.tvu.research.entity.enums.UserRole;

/**
 * Single source of truth for which business module each role may read.
 * Phòng KH,CN&ĐMST (đề tài + QĐ 287) and Tạp chí Khoa học are separate units: their staff never read
 * each other's records. Ban Giám hiệu reads everything; Quản trị hệ thống reads only accounts and audit logs.
 */
public final class ModuleAccess {

    public enum Module { PROJECT, JOURNAL, QD287, ADMIN, OTHER }

    private ModuleAccess() {
        throw new UnsupportedOperationException("Utility class");
    }

    public static boolean canReadProjects(UserRole role) {
        return role == UserRole.PI
                || role == UserRole.RESEARCH_SPECIALIST
                || role == UserRole.RESEARCH_MANAGER
                || role == UserRole.EXECUTIVE_BOARD;
    }

    public static boolean canReadJournal(UserRole role) {
        return role == UserRole.PI
                || role == UserRole.JOURNAL_SPECIALIST
                || role == UserRole.JOURNAL_MANAGER
                || role == UserRole.EXECUTIVE_BOARD;
    }

    /** Audit-log / realtime module labels ("Đề tài QĐ 402", "Tạp chí 12 bước", "QĐ 287 & HEMIS", ...). */
    public static Module classifyLabel(String moduleLabel) {
        if (moduleLabel == null) {
            return Module.OTHER;
        }
        if (moduleLabel.contains("402")) {
            return Module.PROJECT;
        }
        if (moduleLabel.contains("287")) {
            return Module.QD287;
        }
        if (moduleLabel.contains("Tạp chí")) {
            return Module.JOURNAL;
        }
        if (moduleLabel.contains("Quản trị")) {
            return Module.ADMIN;
        }
        return Module.OTHER;
    }

    /** Staff-level visibility of a module's audit trail and change summaries (PI never sees the shared trail). */
    public static boolean canReadModuleTrail(UserRole role, Module module) {
        return switch (role) {
            case EXECUTIVE_BOARD, SYSTEM_ADMIN -> true;
            case RESEARCH_SPECIALIST, RESEARCH_MANAGER -> module == Module.PROJECT || module == Module.QD287;
            case JOURNAL_SPECIALIST, JOURNAL_MANAGER -> module == Module.JOURNAL;
            case PI -> false;
        };
    }

    public static boolean canReadModuleTrail(UserRole role, String moduleLabel) {
        return canReadModuleTrail(role, classifyLabel(moduleLabel));
    }

    /** AI proposal target modules are "QD402" or "JOURNAL"; admins see none (business content). */
    public static boolean canReadProposalModule(UserRole role, String targetModule) {
        Module module = "QD402".equals(targetModule) ? Module.PROJECT
                : "JOURNAL".equals(targetModule) ? Module.JOURNAL
                : Module.OTHER;
        return role != UserRole.SYSTEM_ADMIN && canReadModuleTrail(role, module);
    }

    public static boolean canReadAiTask(UserRole role, AiTaskType taskType) {
        return switch (taskType) {
            case QD402_REVIEW -> canReadModuleTrail(role, Module.PROJECT);
            case QD287_HEMIS -> canReadModuleTrail(role, Module.QD287);
            case JOURNAL_TRIAGE -> canReadModuleTrail(role, Module.JOURNAL);
            case EXEC_DASHBOARD -> role == UserRole.EXECUTIVE_BOARD || role == UserRole.SYSTEM_ADMIN;
        };
    }
}
