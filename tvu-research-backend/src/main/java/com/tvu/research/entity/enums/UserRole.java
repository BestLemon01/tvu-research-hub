package com.tvu.research.entity.enums;

import lombok.Getter;

import java.util.List;
import java.util.Map;

@Getter
public enum UserRole {
    PI(
            "pi",
            "Chủ nhiệm đề tài",
            "qd402",
            List.of("qd402", "journal", "qd287_hemis", "user_guide"),
            "Chế độ Chủ nhiệm đề tài: Chỉ thao tác nộp hồ sơ/bản thảo, tự rà soát AI trên hồ sơ của mình và theo dõi giờ NCKH cá nhân. Không có quyền phê duyệt giai đoạn hay thẩm định."
    ),
    RESEARCH_MANAGER(
            "research_manager",
            "Quản lý NCKH",
            "qd402",
            List.of("dashboard", "qd402", "journal", "qd287_hemis", "ai_governance", "user_guide"),
            "Chế độ Quản lý NCKH: Toàn quyền phê duyệt 07 giai đoạn QĐ 402, gửi thông báo Mẫu TMP-04, liên thông Chiều 1 sau Nghiệm thu, thẩm định QĐ 287 và xuất dữ liệu HEMIS."
    ),
    JOURNAL_MANAGER(
            "journal_manager",
            "Quản lý Tạp chí",
            "journal",
            List.of("dashboard", "journal", "qd402", "qd287_hemis", "ai_governance", "user_guide"),
            "Chế độ Quản lý Tạp chí: Toàn quyền điều phối 12 bước tòa soạn, sơ loại AI, mời chuyên gia phản biện (COI) và cấp DOI đồng bộ Chiều 2 về Đề tài/HEMIS."
    ),
    EXECUTIVE_BOARD(
            "executive_board",
            "Ban Giám hiệu",
            "dashboard",
            List.of("dashboard", "qd402", "journal", "qd287_hemis", "ai_governance", "admin_console", "user_guide"),
            "Chế độ Báo cáo Ban Giám hiệu: Toàn quyền tổng hợp điều hành AI (Prompt 2.4), giám sát cảnh báo rủi ro tiến độ, kiểm tra nhật ký phê duyệt và xuất báo cáo HEMIS."
    );

    private final String frontendKey;
    private final String roleLabel;
    private final String defaultNav;
    private final List<String> allowedNavs;
    private final String scopeNote;

    UserRole(String frontendKey, String roleLabel, String defaultNav, List<String> allowedNavs, String scopeNote) {
        this.frontendKey = frontendKey;
        this.roleLabel = roleLabel;
        this.defaultNav = defaultNav;
        this.allowedNavs = allowedNavs;
        this.scopeNote = scopeNote;
    }

    public Map<String, Object> toPermissionMap() {
        return Map.ofEntries(
                Map.entry("canViewDashboard", this != PI),
                Map.entry("canRunExecutiveAI", this == RESEARCH_MANAGER || this == EXECUTIVE_BOARD),
                Map.entry("canCreateProject", this == PI || this == RESEARCH_MANAGER),
                Map.entry("canApproveProjectStage", this == RESEARCH_MANAGER),
                Map.entry("canSyncProjectToJournal", this == RESEARCH_MANAGER),
                Map.entry("canSubmitManuscript", this == PI || this == JOURNAL_MANAGER),
                Map.entry("canManageJournalSteps", this == JOURNAL_MANAGER),
                Map.entry("canAssignReviewers", this == JOURNAL_MANAGER),
                Map.entry("canPublishAndSyncDoi", this == JOURNAL_MANAGER),
                Map.entry("canAddOutputQD287", this == PI || this == RESEARCH_MANAGER),
                Map.entry("canApproveOutputQD287", this == RESEARCH_MANAGER),
                Map.entry("canExportHemis", this == RESEARCH_MANAGER || this == EXECUTIVE_BOARD),
                Map.entry("canViewGovernance", this != PI),
                Map.entry("canManageUsers", this == EXECUTIVE_BOARD),
                Map.entry("canManageReviewers", this == JOURNAL_MANAGER || this == EXECUTIVE_BOARD),
                Map.entry("canRejectProject", this == RESEARCH_MANAGER || this == EXECUTIVE_BOARD),
                Map.entry("canRejectManuscript", this == JOURNAL_MANAGER || this == EXECUTIVE_BOARD),
                Map.entry("scopeNote", scopeNote)
        );
    }
}
