package com.tvu.research.security;

import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import io.jsonwebtoken.security.SignatureException;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Date;

@Slf4j
@Component
public class JwtTokenProvider {

    private static final String DEFAULT_DEV_SECRET = "TvuResearchHub2026EnterpriseJwtSecretKeyMinimum256BitsSafe!";

    private final Environment environment;

    @Value("${tvu.jwt.secret}")
    private String jwtSecret;

    @Value("${tvu.jwt.expiration-ms:86400000}")
    private long jwtExpirationMs;

    private SecretKey signingKey;

    public JwtTokenProvider(Environment environment) {
        this.environment = environment;
    }

    @PostConstruct
    void init() {
        if (jwtSecret == null || jwtSecret.isBlank()) {
            throw new IllegalStateException("tvu.jwt.secret must be configured");
        }
        boolean isProd = Arrays.asList(environment.getActiveProfiles()).contains("prod");
        if (isProd && DEFAULT_DEV_SECRET.equals(jwtSecret)) {
            throw new IllegalStateException("Refusing to start in 'prod' profile with default development JWT secret. Set TVU_JWT_SECRET.");
        }
        byte[] keyBytes = jwtSecret.getBytes(StandardCharsets.UTF_8);
        if (keyBytes.length < 32) {
            throw new IllegalStateException("tvu.jwt.secret must be at least 32 bytes (256 bits) for HS256");
        }
        this.signingKey = Keys.hmacShaKeyFor(keyBytes);
    }

    public String generateToken(UserPrincipal principal) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + jwtExpirationMs);
        return Jwts.builder()
                .subject(principal.getUsername())
                .claim("uid", principal.getId())
                .claim("role", principal.getRole().name())
                .claim("tv", principal.getTokenVersion())
                .issuedAt(now)
                .expiration(expiry)
                .signWith(signingKey, Jwts.SIG.HS256)
                .compact();
    }

    public Claims parseClaims(String token) {
        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public ValidationResult validate(String token) {
        try {
            Claims claims = parseClaims(token);
            return ValidationResult.valid(claims);
        } catch (ExpiredJwtException ex) {
            log.warn("JWT expired: {}", ex.getMessage());
            return ValidationResult.invalid("Phiên đăng nhập (JWT) đã hết hạn. Vui lòng đăng nhập lại.");
        } catch (SignatureException ex) {
            log.warn("JWT signature invalid: {}", ex.getMessage());
            return ValidationResult.invalid("Chữ ký JWT không hợp lệ.");
        } catch (MalformedJwtException | UnsupportedJwtException | IllegalArgumentException ex) {
            log.warn("JWT malformed/unsupported: {}", ex.getMessage());
            return ValidationResult.invalid("Mã xác thực JWT không đúng định dạng.");
        }
    }

    public long getJwtExpirationMs() {
        return jwtExpirationMs;
    }

    public record ValidationResult(boolean valid, Claims claims, String errorMessage) {
        public static ValidationResult valid(Claims claims) {
            return new ValidationResult(true, claims, null);
        }

        public static ValidationResult invalid(String message) {
            return new ValidationResult(false, null, message);
        }
    }
}
