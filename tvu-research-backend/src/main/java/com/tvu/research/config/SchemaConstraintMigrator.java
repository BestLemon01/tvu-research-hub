package com.tvu.research.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.Locale;
import java.util.Objects;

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
        String dbProduct = "";
        try (var conn = Objects.requireNonNull(jdbcTemplate.getDataSource()).getConnection()) {
            dbProduct = conn.getMetaData().getDatabaseProductName().toLowerCase(Locale.ROOT);
        } catch (Exception ex) {
            log.warn("Could not detect database product name: {}", ex.getMessage());
        }

        try {
            if (dbProduct.contains("h2")) {
                jdbcTemplate.execute("ALTER TABLE research_outputs ALTER COLUMN status VARCHAR(40) NOT NULL");
            }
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

        try {
            if (dbProduct.contains("h2")) {
                jdbcTemplate.execute("ALTER TABLE users ALTER COLUMN role VARCHAR(40) NOT NULL");
            }
            jdbcTemplate.execute(
                    "ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check"
            );
            jdbcTemplate.execute(
                    "ALTER TABLE users ADD CONSTRAINT users_role_check " +
                    "CHECK (role IN ('PI', 'RESEARCH_SPECIALIST', 'RESEARCH_MANAGER', " +
                    "'JOURNAL_SPECIALIST', 'JOURNAL_MANAGER', 'EXECUTIVE_BOARD', 'SYSTEM_ADMIN'))"
            );
            log.info("Synchronized users_role_check constraint for 6 business roles + SYSTEM_ADMIN.");
        } catch (Exception ex) {
            log.warn("Skipped users_role_check sync: {}", ex.getMessage());
        }
    }
}
