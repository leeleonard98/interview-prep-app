package com.interviewprep.common.util;

/**
 * Thread-local holder for the current user ID.
 * <p>
 * In Phase 1-2, user identity is carried via the {@code X-User-Id} HTTP header
 * (set by {@link com.interviewprep.common.filter.UserContextFilter}).
 * In Phase 3, the implementation will be swapped to read from the JWT SecurityContext.
 * All call sites remain identical.
 * </p>
 */
public final class UserContextHolder {

    private static final ThreadLocal<Long> CONTEXT = new ThreadLocal<>();

    private UserContextHolder() {
        // utility class
    }

    public static void setUserId(Long userId) {
        CONTEXT.set(userId);
    }

    /**
     * Returns the current user ID, or {@code 1L} as a single-user fallback
     * if no user ID has been set for this thread.
     */
    public static Long getUserId() {
        Long userId = CONTEXT.get();
        return userId != null ? userId : 1L;
    }

    public static void clear() {
        CONTEXT.remove();
    }
}
