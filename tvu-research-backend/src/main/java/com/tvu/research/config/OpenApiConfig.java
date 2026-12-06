package com.tvu.research.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    public static final String BEARER_SCHEME = "bearerAuth";

    @Bean
    public OpenAPI tvuResearchOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("TVU ResearchHub Enterprise API")
                        .version("1.0.0")
                        .description("Enterprise Spring Boot 3 Backend for TVU Research Management (QĐ 402), 12-Step Journal Editorial Workflow, QĐ 287 & HEMIS Conversion, and Guardrailed AI Orchestration.")
                        .contact(new Contact()
                                .name("Trung Vuong University — Science & Technology Office")
                                .email("toasoantckh@tv-usj.edu.vn")))
                .addSecurityItem(new SecurityRequirement().addList(BEARER_SCHEME))
                .components(new Components()
                        .addSecuritySchemes(BEARER_SCHEME, new SecurityScheme()
                                .name(BEARER_SCHEME)
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")
                                .description("JWT Bearer token obtained from POST /api/v1/auth/login")));
    }
}
