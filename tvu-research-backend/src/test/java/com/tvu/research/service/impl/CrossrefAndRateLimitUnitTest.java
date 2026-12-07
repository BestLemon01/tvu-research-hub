package com.tvu.research.service.impl;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.tvu.research.config.AiProperties;
import com.tvu.research.entity.enums.HemisSheet;
import com.tvu.research.entity.enums.Qd287Category;
import com.tvu.research.entity.enums.UserRole;
import com.tvu.research.security.AiRateLimitFilter;
import com.tvu.research.service.ICrossrefService;
import com.tvu.research.util.CsvExportUtil;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class CrossrefAndRateLimitUnitTest {

    @Test
    @DisplayName("Should encode DOI slash exactly once and handle both 200 JSON and 404 text/plain from Crossref")
    void testCrossrefSingleEncodingAnd404() {
        RestClient.Builder builder = RestClient.builder().baseUrl("https://api.crossref.org");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();

        AiProperties props = new AiProperties();
        props.setCrossrefEnabled(true);
        CrossrefServiceImpl service = new CrossrefServiceImpl(props, builder.build());

        server.expect(requestTo("https://api.crossref.org/works/10.1038%2Fnature12373"))
                .andExpect(method(HttpMethod.GET))
                .andRespond(withSuccess(
                        """
                        {"message":{"title":["Sample Nature Paper"],"publisher":"Springer Nature","issued":{"date-parts":[[2013,7,25]]}}}
                        """,
                        MediaType.APPLICATION_JSON
                ));

        server.expect(requestTo("https://api.crossref.org/works/10.9999%2Fmissing-doi"))
                .andExpect(method(HttpMethod.GET))
                .andRespond(withStatus(HttpStatus.NOT_FOUND)
                        .contentType(MediaType.TEXT_PLAIN)
                        .body("Resource not found."));

        ICrossrefService.CrossrefVerificationResult found = service.verifyDoi("https://doi.org/10.1038/nature12373");
        assertTrue(found.validSyntax());
        assertTrue(found.liveChecked());
        assertTrue(found.foundInCrossref());
        assertEquals("Sample Nature Paper", found.title());
        assertEquals(2013, found.publishedYear());

        ICrossrefService.CrossrefVerificationResult missing = service.verifyDoi("10.9999/missing-doi");
        assertTrue(missing.validSyntax());
        assertTrue(missing.liveChecked());
        assertFalse(missing.foundInCrossref());

        server.verify();
    }

    @Test
    @DisplayName("Should enforce 429 on auth endpoints and ignore client-spoofed X-Forwarded-For headers")
    void testRateLimitIgnoresSpoofedXff() throws Exception {
        AiProperties props = new AiProperties();
        AiRateLimitFilter filter = new AiRateLimitFilter(props, new ObjectMapper().findAndRegisterModules());
        ReflectionTestUtils.setField(filter, "authRateLimitPerMinute", 2);

        for (int i = 1; i <= 3; i++) {
            MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/v1/auth/login");
            req.setRemoteAddr("203.0.113.10");
            req.addHeader("X-Forwarded-For", "10.0.0." + i);
            MockHttpServletResponse res = new MockHttpServletResponse();
            filter.doFilter(req, res, new MockFilterChain());

            if (i <= 2) {
                assertEquals(200, res.getStatus());
            } else {
                assertEquals(429, res.getStatus(), "3rd request from same remoteAddr must hit 429 despite spoofed XFF");
            }
        }
    }

    @Test
    @DisplayName("Should isolate per-client-IP buckets behind trusted internal proxy and ignore client-prepended spoofed XFF")
    void testRateLimitIsolatesTrustedProxyClientIpsAndIgnoresPrependedSpoof() throws Exception {
        AiProperties props = new AiProperties();
        AiRateLimitFilter filter = new AiRateLimitFilter(props, new ObjectMapper().findAndRegisterModules());
        ReflectionTestUtils.setField(filter, "authRateLimitPerMinute", 2);

        // Client A behind trusted Docker proxy 172.18.0.2 tries to spoof leftmost XFF entry
        for (int i = 1; i <= 3; i++) {
            MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/v1/auth/login");
            req.setRemoteAddr("172.18.0.2");
            req.addHeader("X-Forwarded-For", "1.1.1." + i + ", 113.161.10.1");
            MockHttpServletResponse res = new MockHttpServletResponse();
            filter.doFilter(req, res, new MockFilterChain());

            if (i <= 2) {
                assertEquals(200, res.getStatus());
            } else {
                assertEquals(429, res.getStatus(), "3rd request from rightmost untrusted IP 113.161.10.1 must hit 429");
            }
        }

        // Distinct IPv6 client B through same trusted proxy must get its own independent bucket
        MockHttpServletRequest ipv6Req = new MockHttpServletRequest("POST", "/api/v1/auth/login");
        ipv6Req.setRemoteAddr("172.18.0.2");
        ipv6Req.addHeader("X-Forwarded-For", "2402:800:61c5::1");
        MockHttpServletResponse ipv6Res = new MockHttpServletResponse();
        filter.doFilter(ipv6Req, ipv6Res, new MockFilterChain());
        assertEquals(200, ipv6Res.getStatus(), "Independent IPv6 client behind trusted proxy must not share bucket");
    }

    @Test
    @DisplayName("Should preserve TECHNICAL_INITIATIVE label on Sheet NV, tolerate nulls, and neutralize spaced/newline formulas")
    void testCsvExportUtilHardening() {
        CsvExportUtil.HemisCsvRow row = new CsvExportUtil.HemisCsvRow(
                "GV-001",
                "ThS. Test",
                null,
                " =HYPERLINK(\"https://evil.example\")",
                Qd287Category.TECHNICAL_INITIATIVE.getLabel(),
                2026,
                1,
                "Chủ nhiệm",
                "150.0",
                "\n=CMD()",
                "Đã thẩm định"
        );

        byte[] bytes = CsvExportUtil.buildHemisCsv(HemisSheet.NV, List.of(row));
        String csv = new String(bytes, StandardCharsets.UTF_8);

        assertTrue(csv.contains(Qd287Category.TECHNICAL_INITIATIVE.getLabel()));
        assertFalse(csv.contains("Cấp Trường (QĐ 402)"));
        assertTrue(csv.contains("' =HYPERLINK"));
        assertTrue(csv.contains("'\n=CMD()"));
    }

    @Test
    @DisplayName("Should disconnect only older SSE tokenVersion subscribers for the same user on session revocation")
    void testRealtimeEventServiceRevokesOlderSessionsOnly() {
        RealtimeEventService sse = new RealtimeEventService();
        sse.subscribe("nghi.nt", UserRole.PI, 1);
        sse.subscribe("nghi.nt", UserRole.PI, 2);
        sse.subscribe("son.nq", UserRole.RESEARCH_MANAGER, 1);

        assertEquals(2, sse.activeSubscriberCount("nghi.nt"));
        assertEquals(1, sse.activeSubscriberCount("son.nq"));

        sse.revokeUserSessionsAfterCommit("nghi.nt", 2, "Tài khoản vừa đăng nhập từ thiết bị khác.");

        assertEquals(1, sse.activeSubscriberCount("nghi.nt"), "Older session tv=1 must be kicked while tv=2 stays active");
        assertEquals(1, sse.activeSubscriberCount("son.nq"), "Other concurrent users must stay connected");
    }
}
