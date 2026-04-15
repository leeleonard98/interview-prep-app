---
name: backend-architecture-foundation
description: Java Spring Boot backend foundation structure -- package layout, tech choices, key patterns (entity per feature module, ThreadLocal user context, ApiResponse envelope)
type: project
---

Track A (Backend Foundation) has been implemented with the following architecture:

- **Stack:** Java 21, Spring Boot 3.2.5, PostgreSQL, Flyway, Maven
- **Package root:** `com.interviewprep` under `backend/src/main/java/`
- **Feature modules:** `application`, `question`, `document` -- each with `model/`, `repository/`, `dto/` subpackages
- **Cross-cutting:** `common/config/`, `common/exception/`, `common/response/`, `common/util/`, `common/filter/`
- **User identity:** `UserContextHolder` (ThreadLocal) + `UserContextFilter` (reads `X-User-Id` header, defaults to 1L)
- **Response envelope:** `ApiResponse<T>` with `data`, `meta` (timestamp), `error` (code + message)
- **Exceptions:** `AppException` -> `ResourceNotFoundException` (404), `BadRequestException` (400), caught by `GlobalExceptionHandler` (@RestControllerAdvice)
- **DDL approach:** Plain VARCHAR for status/enum columns in PostgreSQL (not PG custom types), mapped with `@Enumerated(EnumType.STRING)` in JPA
- **Entities use `OffsetDateTime` for timestamps, `LocalDate` for date-only fields**
- **All repositories enforce user scoping via `findByIdAndUserId` pattern -- never bare `findById` in services**

**Why:** Foundation for Phase 1 CRUD and Phase 2 AI features. Multi-user extensible from day one via user_id on every table.

**How to apply:** When building controllers/services, always use `UserContextHolder.getUserId()` for user scoping, return `ApiResponse.success(data)` from controllers, and delegate to repository `*AndUserId` methods.
