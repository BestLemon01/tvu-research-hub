package com.tvu.research;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tvu.research.config.DataInitializer;
import com.tvu.research.security.JwtTokenProvider;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.util.Date;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class AuthAndSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Value("${tvu.jwt.secret}")
    private String jwtSecret;

    @Test
    @DisplayName("Should issue JWT for seeded role, return profile without passwordHash, and echo X-Request-Id")
    void testLoginAndMe() throws Exception {
        String loginBody = """
                {"username":"son.nq","password":"%s"}
                """.formatted(DataInitializer.DEFAULT_DEMO_PASSWORD);

        MvcResult loginRes = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody))
                .andExpect(status().isOk())
                .andExpect(header().exists("X-Request-Id"))
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.token").isNotEmpty())
                .andExpect(jsonPath("$.data.user.role").value("RESEARCH_MANAGER"))
                .andReturn();

        String rawLogin = loginRes.getResponse().getContentAsString();
        assertFalse(rawLogin.contains("passwordHash"));
        assertFalse(rawLogin.contains("\"password\""));

        JsonNode root = objectMapper.readTree(rawLogin);
        String token = root.path("data").path("token").asText();

        mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.username").value("son.nq"))
                .andExpect(jsonPath("$.data.permissions.canApproveProjectStage").value(true))
                .andExpect(jsonPath("$.data.permissions.canManageJournalSteps").value(false));
    }

    @Test
    @DisplayName("Should return 401 JSON from Servlet EntryPoint on missing, malformed, or expired JWT")
    void testServletBoundaryJwtErrors() throws Exception {
        mockMvc.perform(get("/api/v1/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.success").value(false));

        mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", "Bearer not.a.valid.jwt"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").value("Mã xác thực JWT không đúng định dạng."));

        String expiredToken = Jwts.builder()
                .subject("son.nq")
                .issuedAt(new Date(System.currentTimeMillis() - 120_000))
                .expiration(new Date(System.currentTimeMillis() - 60_000))
                .signWith(Keys.hmacShaKeyFor(jwtSecret.getBytes(StandardCharsets.UTF_8)), Jwts.SIG.HS256)
                .compact();

        mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", "Bearer " + expiredToken))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").value("Phiên đăng nhập (JWT) đã hết hạn. Vui lòng đăng nhập lại."));
    }

    @Test
    @DisplayName("Should block privilege escalation via public registration and allow PI self-registration")
    void testPublicRegistrationSecurity() throws Exception {
        String escalationBody = """
                {
                  "username": "attacker_exec",
                  "password": "StrongPassword!2026",
                  "fullName": "Attacker",
                  "unit": "Khoa CNTT",
                  "role": "EXECUTIVE_BOARD"
                }
                """;
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(escalationBody))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));

        String validPi = """
                {
                  "username": "lecturer_new",
                  "password": "StrongPassword!2026",
                  "fullName": "ThS. Trần Văn Bình",
                  "unit": "Khoa CNTT"
                }
                """;
        MvcResult createdRes = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validPi))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.role").value("PI"))
                .andReturn();

        assertFalse(createdRes.getResponse().getContentAsString().contains("passwordHash"));
    }

    @Test
    @DisplayName("Should reject bad credentials with 401 JSON")
    void testBadCredentials() throws Exception {
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"son.nq\",\"password\":\"wrong-pass\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    @DisplayName("Should allow authenticated user to change password and log in with new password")
    void testChangePassword() throws Exception {
        MvcResult loginRes = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"nghi.nt\",\"password\":\"" + DataInitializer.DEFAULT_DEMO_PASSWORD + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String token = objectMapper.readTree(loginRes.getResponse().getContentAsString())
                .path("data").path("token").asText();

        mockMvc.perform(post("/api/v1/auth/change-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"WrongOldPass!1\",\"newPassword\":\"NewStrongPass!2026\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));

        mockMvc.perform(post("/api/v1/auth/change-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"" + DataInitializer.DEFAULT_DEMO_PASSWORD + "\",\"newPassword\":\"NewStrongPass!2026\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"nghi.nt\",\"password\":\"NewStrongPass!2026\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.token").isNotEmpty());
    }

    @Test
    @DisplayName("Should refuse default dev JWT secret when prod profile is active")
    void testProdRejectsDefaultJwtSecret() {
        MockEnvironment prodEnv = new MockEnvironment().withProperty("spring.profiles.active", "prod");
        prodEnv.setActiveProfiles("prod");
        JwtTokenProvider provider = new JwtTokenProvider(prodEnv);
        ReflectionTestUtils.setField(provider, "jwtSecret", "TvuResearchHub2026EnterpriseJwtSecretKeyMinimum256BitsSafe!");
        ReflectionTestUtils.setField(provider, "jwtExpirationMs", 28_800_000L);

        IllegalStateException ex = assertThrows(IllegalStateException.class,
                () -> ReflectionTestUtils.invokeMethod(provider, "init"));
        assertTrue(ex.getMessage().contains("TVU_JWT_SECRET"));
    }
}
