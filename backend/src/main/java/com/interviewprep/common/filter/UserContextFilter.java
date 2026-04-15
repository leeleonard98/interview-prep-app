package com.interviewprep.common.filter;

import com.interviewprep.common.util.UserContextHolder;
import jakarta.servlet.Filter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.io.IOException;

/**
 * Servlet filter that reads the {@code X-User-Id} header from each request
 * and populates {@link UserContextHolder} for downstream service/repository use.
 * <p>
 * Defaults to user ID {@code 1L} if the header is absent or unparseable.
 * Always clears the ThreadLocal after the request completes to prevent leaks
 * in pooled thread environments.
 * </p>
 */
@Component
@Order(1)
public class UserContextFilter implements Filter {

    private static final String USER_ID_HEADER = "X-User-Id";
    private static final Long DEFAULT_USER_ID = 1L;

    @Override
    public void doFilter(ServletRequest request,
                         ServletResponse response,
                         FilterChain chain) throws IOException, ServletException {
        try {
            HttpServletRequest httpRequest = (HttpServletRequest) request;
            String headerValue = httpRequest.getHeader(USER_ID_HEADER);

            Long userId = DEFAULT_USER_ID;
            if (headerValue != null && !headerValue.isBlank()) {
                try {
                    userId = Long.parseLong(headerValue.trim());
                } catch (NumberFormatException ignored) {
                    // fall through to default
                }
            }

            UserContextHolder.setUserId(userId);
            chain.doFilter(request, response);
        } finally {
            UserContextHolder.clear();
        }
    }
}
