package com.tvu.research.security;

public final class RoleConstants {

    private RoleConstants() {
        throw new UnsupportedOperationException("Constants class");
    }

    public static final String PI = "PI";
    public static final String RESEARCH_MANAGER = "RESEARCH_MANAGER";
    public static final String JOURNAL_MANAGER = "JOURNAL_MANAGER";
    public static final String EXECUTIVE_BOARD = "EXECUTIVE_BOARD";

    public static final String HAS_ANY_ROLE =
            "hasAnyRole('PI', 'RESEARCH_MANAGER', 'JOURNAL_MANAGER', 'EXECUTIVE_BOARD')";
    public static final String HAS_STAFF_OR_EXEC =
            "hasAnyRole('RESEARCH_MANAGER', 'JOURNAL_MANAGER', 'EXECUTIVE_BOARD')";
    public static final String HAS_RESEARCH_MANAGER =
            "hasRole('RESEARCH_MANAGER')";
    public static final String HAS_JOURNAL_MANAGER =
            "hasRole('JOURNAL_MANAGER')";
    public static final String HAS_RESEARCH_OR_EXEC =
            "hasAnyRole('RESEARCH_MANAGER', 'EXECUTIVE_BOARD')";
    public static final String HAS_JOURNAL_OR_EXEC =
            "hasAnyRole('JOURNAL_MANAGER', 'EXECUTIVE_BOARD')";
    public static final String HAS_EXECUTIVE_BOARD =
            "hasRole('EXECUTIVE_BOARD')";
    public static final String HAS_PI_OR_RESEARCH =
            "hasAnyRole('PI', 'RESEARCH_MANAGER')";
    public static final String HAS_PI_OR_JOURNAL =
            "hasAnyRole('PI', 'JOURNAL_MANAGER')";
    public static final String HAS_APPROVER_ROLE =
            "hasAnyRole('RESEARCH_MANAGER', 'JOURNAL_MANAGER')";
}
