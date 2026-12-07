package com.tvu.research.security;

public final class RoleConstants {

    private RoleConstants() {
        throw new UnsupportedOperationException("Constants class");
    }

    public static final String PI = "PI";
    public static final String RESEARCH_SPECIALIST = "RESEARCH_SPECIALIST";
    public static final String RESEARCH_MANAGER = "RESEARCH_MANAGER";
    public static final String JOURNAL_SPECIALIST = "JOURNAL_SPECIALIST";
    public static final String JOURNAL_MANAGER = "JOURNAL_MANAGER";
    public static final String EXECUTIVE_BOARD = "EXECUTIVE_BOARD";
    public static final String SYSTEM_ADMIN = "SYSTEM_ADMIN";

    public static final String HAS_ANY_ROLE =
            "hasAnyRole('PI', 'RESEARCH_SPECIALIST', 'RESEARCH_MANAGER', 'JOURNAL_SPECIALIST', 'JOURNAL_MANAGER', 'EXECUTIVE_BOARD', 'SYSTEM_ADMIN')";
    public static final String HAS_STAFF_OR_EXEC =
            "hasAnyRole('RESEARCH_SPECIALIST', 'RESEARCH_MANAGER', 'JOURNAL_SPECIALIST', 'JOURNAL_MANAGER', 'EXECUTIVE_BOARD', 'SYSTEM_ADMIN')";
    public static final String HAS_SYSTEM_ADMIN =
            "hasRole('SYSTEM_ADMIN')";
    public static final String HAS_RESEARCH_SPECIALIST =
            "hasRole('RESEARCH_SPECIALIST')";
    public static final String HAS_RESEARCH_MANAGER =
            "hasRole('RESEARCH_MANAGER')";
    public static final String HAS_RESEARCH_STAFF =
            "hasAnyRole('RESEARCH_SPECIALIST', 'RESEARCH_MANAGER')";
    public static final String HAS_PI_OR_RESEARCH_SPECIALIST =
            "hasAnyRole('PI', 'RESEARCH_SPECIALIST')";
    public static final String HAS_PI_OR_RESEARCH_MANAGER =
            "hasAnyRole('PI', 'RESEARCH_MANAGER')";
    public static final String HAS_JOURNAL_SPECIALIST =
            "hasRole('JOURNAL_SPECIALIST')";
    public static final String HAS_JOURNAL_MANAGER =
            "hasRole('JOURNAL_MANAGER')";
    public static final String HAS_JOURNAL_STAFF =
            "hasAnyRole('JOURNAL_SPECIALIST', 'JOURNAL_MANAGER')";
    public static final String HAS_PI_OR_JOURNAL_SPECIALIST =
            "hasAnyRole('PI', 'JOURNAL_SPECIALIST')";
    public static final String HAS_PI_OR_JOURNAL_MANAGER =
            "hasAnyRole('PI', 'JOURNAL_MANAGER')";
    public static final String HAS_HEMIS_EXPORTER =
            "hasAnyRole('RESEARCH_SPECIALIST', 'RESEARCH_MANAGER', 'EXECUTIVE_BOARD')";
    public static final String HAS_EXECUTIVE_BOARD =
            "hasRole('EXECUTIVE_BOARD')";
    /** Đề tài QĐ 402 + QĐ 287 records belong to Phòng KH,CN&ĐMST; PI reads only own records (service-level). */
    public static final String HAS_PROJECT_READER =
            "hasAnyRole('PI', 'RESEARCH_SPECIALIST', 'RESEARCH_MANAGER', 'EXECUTIVE_BOARD')";
    /** Tạp chí Khoa học records; PI reads only own manuscripts (service-level). */
    public static final String HAS_JOURNAL_READER =
            "hasAnyRole('PI', 'JOURNAL_SPECIALIST', 'JOURNAL_MANAGER', 'EXECUTIVE_BOARD')";
    public static final String HAS_APPROVER_ROLE =
            "hasAnyRole('RESEARCH_MANAGER', 'JOURNAL_MANAGER')";
}
