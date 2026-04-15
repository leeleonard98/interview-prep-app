---
name: Backend Architecture and Conventions
description: Spring Boot 3.2.5 backend architecture patterns, layer conventions, exception hierarchy, and AI integration patterns for the interview-prep-ms project
type: project
---

Backend stack: Spring Boot 3.2.5, Java 21, Lombok, Spring Data JPA.

**Why:** These conventions were established during the Track E AI integration code review (2026-04-15). They govern how new features should be built.

**How to apply:**
- Exception hierarchy: `AppException(HttpStatus, String errorCode, String message)` is the base. `BadRequestException` and `ResourceNotFoundException` extend it. `GlobalExceptionHandler` maps these to API responses.
- `UserContextHolder` is a ThreadLocal-based user ID holder. Must be explicitly propagated to child threads via `setUserId()`/`clear()`.
- Class-level `@Transactional(readOnly = true)` is the default on service impls. Write methods override with `@Transactional`. Methods calling external APIs (Claude) should use `@Transactional(propagation = Propagation.NOT_SUPPORTED)` to avoid holding DB connections during HTTP calls.
- AI integration: `ClaudeClient.complete()` returns raw text. All JSON parsing must use `ClaudePromptBuilder.extractJson()` to strip markdown fences. User-controlled prompt inputs are wrapped in `<user_input>` XML tags.
- `CoverLetterServiceImpl` uses `@Lazy @Autowired` self-reference pattern to avoid Spring proxy bypass on self-invocation.
- File uploads use UUID-based stored filenames and relative paths in DB.
