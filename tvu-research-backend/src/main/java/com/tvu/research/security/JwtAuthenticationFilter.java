package com.tvu.research.security;

import com.tvu.research.repository.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.slf4j.MDC;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    public static final String ATTR_JWT_ERROR = "TVU_JWT_ERROR";

    private final JwtTokenProvider jwtTokenProvider;
    private final UserRepository userRepository;

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (StringUtils.hasText(header) && header.startsWith("Bearer ")) {
            String token = header.substring(7).trim();
            JwtTokenProvider.ValidationResult result = jwtTokenProvider.validate(token);
            if (result.valid()) {
                String username = result.claims().getSubject();
                Integer tokenVersion = result.claims().get("tv", Integer.class);
                userRepository.findByUsernameIgnoreCaseAndDeletedFalse(username)
                        .filter(u -> u.isActive() && !u.isDeleted())
                        .ifPresent(user -> {
                            if (tokenVersion == null || tokenVersion != user.getTokenVersion()) {
                                request.setAttribute(ATTR_JWT_ERROR, "Phiên đăng nhập đã hết hiệu lực do tài khoản vừa đăng nhập ở thiết bị khác hoặc thông tin bảo mật thay đổi. Vui lòng đăng nhập lại.");
                                return;
                            }
                            UserPrincipal principal = new UserPrincipal(user);
                            UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                                    principal,
                                    null,
                                    principal.getAuthorities()
                            );
                            auth.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                            SecurityContextHolder.getContext().setAuthentication(auth);
                            MDC.put("username", principal.getUsername());
                        });
            } else {
                request.setAttribute(ATTR_JWT_ERROR, result.errorMessage());
            }
        }
        filterChain.doFilter(request, response);
    }
}
