package com.tvu.research.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Refreshes PostgreSQL/H2 enum CHECK constraints that Hibernate ddl-auto=update
 * does not alter automatically when new enum constants are introduced.
 * Intentionally non-transactional (auto-commit) so a caught DDL warning cannot
 * abort any enclosing PostgreSQL transaction.
 */
@Slf4j
@Component
@Order(0)
@RequiredArgsConstructor
public class SchemaConstraintMigrator implements ApplicationRunner {

    private final JdbcTemplate jdbcTemplate;

    @Override
    public void run(ApplicationArguments args) {
        try {
            jdbcTemplate.execute(
                    "ALTER TABLE research_outputs DROP CONSTRAINT IF EXISTS research_outputs_status_check"
            );
            jdbcTemplate.execute(
                    "ALTER TABLE research_outputs ADD CONSTRAINT research_outputs_status_check " +
                    "CHECK (status IN ('CHO_THAM_DINH', 'DA_THAM_DINH', 'TU_CHOI'))"
            );
            log.info("Synchronized research_outputs_status_check constraint (CHO_THAM_DINH, DA_THAM_DINH, TU_CHOI).");
        } catch (Exception ex) {
            log.warn("Skipped research_outputs_status_check sync: {}", ex.getMessage());
        }
    }
}
