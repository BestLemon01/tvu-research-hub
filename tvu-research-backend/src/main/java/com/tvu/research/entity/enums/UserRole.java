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
            "Chế độ Chủ nhiệm đề tài: Chỉ xem và thao tác trên hồ sơ đề tài, bản thảo, sản phẩm NCKH của cá nhân và theo dõi trạng thái tiến độ liên quan."
    ),
    RESEARCH_SPECIALIST(
            "research_specialist",
            "Chuyên viên Phòng KH,CN&ĐMST",
            "qd402",
            List.of("qd402", "qd287_hemis", "ai_governance", "user_guide"),
            "Chế độ Chuyên viên Phòng KH,CN&ĐMST: Tiếp nhận, cập nhật hồ sơ đề tài, kiểm tra 7 thành phần QĐ 402, dự thảo TMP-04, liên thông Chiều 1, kê khai/chỉnh sửa QĐ 287 chưa duyệt và xuất CSV HEMIS. Không truy cập nghiệp vụ Tạp chí Khoa học."
    ),
    RESEARCH_MANAGER(
            "research_manager",
            "Quản lý KH&CN (Trưởng phòng)",
            "qd402",
            List.of("qd402", "qd287_hemis", "ai_governance", "user_guide"),
            "Chế độ Quản lý KH&CN (Trưởng phòng): Phê duyệt chuyển 7 giai đoạn QĐ 402, duyệt gia hạn, chốt nghiệm thu & liên thông Chiều 1, duyệt đề xuất AI QĐ 402 và thẩm định QĐ 287 (không sửa thao tác chi tiết hằng ngày, không truy cập nghiệp vụ Tạp chí Khoa học)."
    ),
    JOURNAL_SPECIALIST(
            "journal_specialist",
            "Chuyên viên Tạp chí Khoa học",
            "journal",
            List.of("journal", "ai_governance", "user_guide"),
            "Chế độ Chuyên viên Tạp chí Khoa học: Tiếp nhận và chỉnh sửa bản thảo, ghi nhận tỷ lệ trùng lặp Bước 3, quản lý Danh mục chuyên gia, mời/gỡ phản biện (COI), tổng hợp phiếu phản biện ẩn danh và điều phối các bước tác nghiệp biên tập. Không truy cập nghiệp vụ đề tài và quy đổi giờ của Phòng KH,CN&ĐMST."
    ),
    JOURNAL_MANAGER(
            "journal_manager",
            "Quản lý Tạp chí (Tổng Biên tập)",
            "journal",
            List.of("journal", "ai_governance", "user_guide"),
            "Chế độ Quản lý Tạp chí (Tổng Biên tập): Xem tổng thể quy trình 12 bước, phê duyệt Duyệt đăng số (Bước 10), từ chối/rút bài, duyệt đề xuất AI Tạp chí và chốt Xuất bản & Cấp DOI đồng bộ Chiều 2 (không sửa thao tác chi tiết hằng ngày, không truy cập nghiệp vụ của Phòng KH,CN&ĐMST)."
    ),
    EXECUTIVE_BOARD(
            "executive_board",
            "Ban Giám hiệu",
            "dashboard",
            List.of("dashboard", "qd402", "journal", "qd287_hemis", "ai_governance", "user_guide"),
            "Chế độ Ban Giám hiệu: Xem tổng quan điều hành, cảnh báo tiến độ, chạy Báo cáo Điều hành AI, xem giám sát toàn hệ thống và xuất báo cáo HEMIS (không can thiệp chỉnh sửa dữ liệu nghiệp vụ hay quản trị tài khoản)."
    ),
    SYSTEM_ADMIN(
            "system_admin",
            "Quản trị hệ thống",
            "admin_console",
            List.of("admin_console", "ai_governance", "user_guide"),
            "Chế độ Quản trị hệ thống: Cấp phát tài khoản, phân quyền vai trò, khóa/mở khóa tài khoản, đặt lại mật khẩu kèm thu hồi phiên JWT ngay lập tức và giám sát nhật ký truy vết (không xem hay sửa dữ liệu nghiệp vụ)."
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
                Map.entry("canViewDashboard", this == EXECUTIVE_BOARD),
                Map.entry("canRunExecutiveAI", this == EXECUTIVE_BOARD),
                Map.entry("canCreateProject", this == PI || this == RESEARCH_SPECIALIST),
                Map.entry("canEditProjectDossier", this == RESEARCH_SPECIALIST),
                Map.entry("canEditChecklist", this == RESEARCH_SPECIALIST),
                Map.entry("canRequestRevisionTmp04", this == RESEARCH_SPECIALIST || this == RESEARCH_MANAGER),
                Map.entry("canApproveProjectStage", this == RESEARCH_MANAGER),
                Map.entry("canSyncProjectToJournal", this == RESEARCH_SPECIALIST || this == RESEARCH_MANAGER),
                Map.entry("canSubmitManuscript", this == PI || this == JOURNAL_SPECIALIST),
                Map.entry("canEditManuscript", this == JOURNAL_SPECIALIST),
                Map.entry("canManageJournalSteps", this == JOURNAL_SPECIALIST),
                Map.entry("canApproveJournalPublication", this == JOURNAL_MANAGER),
                Map.entry("canViewReviewers", this == JOURNAL_SPECIALIST || this == JOURNAL_MANAGER),
                Map.entry("canManageReviewers", this == JOURNAL_SPECIALIST),
                Map.entry("canAssignReviewers", this == JOURNAL_SPECIALIST),
                Map.entry("canPublishAndSyncDoi", this == JOURNAL_MANAGER),
                Map.entry("canAddOutputQD287", this == PI || this == RESEARCH_SPECIALIST),
                Map.entry("canEditOutputQD287", this == RESEARCH_SPECIALIST),
                Map.entry("canApproveOutputQD287", this == RESEARCH_MANAGER),
                Map.entry("canExportHemis", this == RESEARCH_SPECIALIST || this == RESEARCH_MANAGER || this == EXECUTIVE_BOARD),
                Map.entry("canViewGovernance", this != PI),
                Map.entry("canManageUsers", this == SYSTEM_ADMIN),
                Map.entry("canRejectProject", this == RESEARCH_MANAGER),
                Map.entry("canRejectManuscript", this == JOURNAL_MANAGER),
                Map.entry("canConfirmProposalQD402", this == RESEARCH_MANAGER),
                Map.entry("canConfirmProposalJournal", this == JOURNAL_MANAGER),
                Map.entry("scopeNote", scopeNote)
        );
    }
}
