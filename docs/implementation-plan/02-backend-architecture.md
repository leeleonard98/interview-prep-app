# Backend Architecture

## Stack
- **Framework:** Spring Boot 3.2+
- **Language:** Java 21
- **Database:** PostgreSQL + JPA/Hibernate + Flyway (schema migrations)
- **AI Client:** Spring Boot `RestClient` (built-in, no extra SDK)
- **File Parsing:** Apache PDFBox (PDF), Apache POI (DOCX)
- **Build:** Maven

## Project Package Structure

```
com.interviewprep/
├── InterviewPrepApplication.java
├── common/
│   ├── config/
│   │   ├── ClaudeApiConfig.java          # RestClient bean wired with API key
│   │   ├── CorsConfig.java               # Allow http://localhost:3000
│   │   ├── FileStorageConfig.java
│   │   ├── JacksonConfig.java            # JavaTimeModule, snake_case naming
│   │   └── SecurityConfig.java           # Stub: permitAll() — ready for JWT
│   ├── exception/
│   │   ├── AppException.java
│   │   ├── ResourceNotFoundException.java
│   │   ├── BadRequestException.java
│   │   └── GlobalExceptionHandler.java   # @RestControllerAdvice
│   ├── filter/
│   │   └── UserContextFilter.java        # Reads X-User-Id header → ThreadLocal
│   ├── response/
│   │   └── ApiResponse.java              # Generic envelope {data, meta, error}
│   └── util/
│       └── UserContextHolder.java        # ThreadLocal userId storage
│
├── application/
│   ├── controller/ApplicationController.java
│   ├── service/ApplicationService.java
│   ├── repository/ApplicationRepository.java
│   ├── model/
│   │   ├── Application.java              # @Entity
│   │   └── ApplicationStatus.java        # enum
│   └── dto/
│       ├── ApplicationRequest.java
│       ├── ApplicationSummaryResponse.java  # lightweight list item
│       └── ApplicationDetailResponse.java  # full detail with JD
│
├── question/
│   ├── controller/QuestionController.java
│   ├── service/
│   │   ├── QuestionService.java
│   │   └── PracticeService.java
│   ├── repository/QuestionRepository.java
│   ├── model/
│   │   ├── Question.java
│   │   ├── QuestionDifficulty.java        # enum: EASY, MEDIUM, HARD
│   │   └── QuestionSource.java            # enum: USER_SUBMITTED, AI_GENERATED
│   └── dto/
│       ├── QuestionRequest.java
│       ├── QuestionResponse.java
│       ├── QuestionGenerateRequest.java
│       ├── PracticeAnswerRequest.java
│       └── PracticeGradeResponse.java
│
├── document/
│   ├── controller/
│   │   ├── CoverLetterController.java
│   │   └── ResumeController.java
│   ├── service/
│   │   ├── CoverLetterService.java
│   │   ├── ResumeService.java
│   │   └── FileStorageService.java
│   ├── repository/
│   │   ├── CoverLetterRepository.java
│   │   └── ResumeRepository.java
│   ├── model/
│   │   ├── CoverLetter.java
│   │   └── Resume.java
│   └── dto/
│       ├── CoverLetterRequest.java
│       ├── CoverLetterResponse.java
│       ├── ResumeTuneRequest.java
│       └── ResumeResponse.java
│
└── ai/
    ├── ClaudeClient.java                 # Low-level HTTP wrapper
    ├── ClaudePromptBuilder.java          # All prompt templates as methods
    └── dto/
        ├── ClaudeRequest.java            # record: model, maxTokens, messages[]
        └── ClaudeResponse.java           # record with firstText() helper
```

## Data Model

### ApplicationStatus Enum
```java
public enum ApplicationStatus {
    APPLIED, PHONE_SCREEN, ROUND_1, ROUND_2, ROUND_3, FINAL_ROUND,
    OFFER, REJECTED, WITHDRAWN
}
```

### Application Entity (key fields)
```java
@Entity @Table(name = "applications")
public class Application {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;                   // FK stub — default user until auth added

    @Column(nullable = false)
    private String company;

    @Column(nullable = false)
    private String role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ApplicationStatus status;

    private Integer roundsReached;

    @Column(nullable = false)
    private LocalDate dateApplied;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(columnDefinition = "TEXT")
    private String jobDescription;

    @CreationTimestamp private LocalDateTime createdAt;
    @UpdateTimestamp   private LocalDateTime updatedAt;
}
```

### Question Entity (key fields)
```java
@Entity @Table(name = "questions")
public class Question {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false) private Long userId;
    @Column(nullable = false) private String company;   // denormalized, no Company table yet
    @Column(nullable = false, columnDefinition = "TEXT") private String questionText;
    @Column(columnDefinition = "TEXT") private String answerText;
    @Enumerated(EnumType.STRING) private QuestionDifficulty difficulty;
    private String category;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private QuestionSource source;
    private Boolean isPublic = false;                    // future crowdsourcing flag

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "application_id")                 // nullable — company-level questions
    private Application application;

    @CreationTimestamp private LocalDateTime createdAt;
    @UpdateTimestamp   private LocalDateTime updatedAt;
}
```

### CoverLetter Entity (key fields)
```java
@Entity @Table(name = "cover_letters")
public class CoverLetter {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false) private Long userId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "application_id", nullable = false)
    private Application application;

    @Column(nullable = false, columnDefinition = "TEXT") private String content;
    @Column(columnDefinition = "TEXT") private String jobDescriptionSnapshot;
    private String version;                              // "v1", "v2" etc.
    @CreationTimestamp private LocalDateTime createdAt;
}
```

### Resume Entity (key fields)
```java
@Entity @Table(name = "resumes")
public class Resume {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false) private Long userId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "application_id")                 // null = base resume
    private Application application;

    @Column(nullable = false) private String originalFilename;
    @Column(nullable = false) private String storedFilePath;
    @Column(nullable = false) private String fileType;   // "pdf" or "docx"
    @Column(columnDefinition = "TEXT") private String parsedContent;
    @Column(columnDefinition = "TEXT") private String tunedContent;
    private Boolean isTuned = false;
    @CreationTimestamp private LocalDateTime createdAt;
}
```

## REST API Reference

All paths: `/api/v1/*`

All responses use the envelope:
```json
{ "data": {...}, "meta": { "timestamp": "..." }, "error": null }
```

### Applications
| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/applications` | List all (supports `?status=&sort=`) |
| POST | `/api/v1/applications` | Create |
| GET | `/api/v1/applications/{id}` | Get detail |
| PUT | `/api/v1/applications/{id}` | Full update |
| PATCH | `/api/v1/applications/{id}/status` | Update status + roundsReached |
| DELETE | `/api/v1/applications/{id}` | Delete |
| GET | `/api/v1/applications/{id}/questions` | Questions linked to this application |

### Questions
| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/questions` | List (supports `?company=&category=&difficulty=`) |
| POST | `/api/v1/questions` | Create (user-submitted) |
| GET | `/api/v1/questions/{id}` | Get single |
| PUT | `/api/v1/questions/{id}` | Update |
| DELETE | `/api/v1/questions/{id}` | Delete |
| POST | `/api/v1/questions/generate` | AI-generate batch for company |
| GET | `/api/v1/questions/practice` | Random question for practice (answer omitted) |
| POST | `/api/v1/questions/{id}/grade` | Submit answer → Claude feedback |
| GET | `/api/v1/questions/companies` | Company names + question counts |

### Cover Letters
| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/cover-letters` | List all for user |
| GET | `/api/v1/cover-letters/{id}` | Get single |
| POST | `/api/v1/applications/{id}/cover-letters/generate` | Generate (SSE streaming) |
| DELETE | `/api/v1/cover-letters/{id}` | Delete |

### Resumes
| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/resumes` | List all (base + tuned) |
| POST | `/api/v1/resumes/upload` | Upload base resume (multipart) |
| GET | `/api/v1/resumes/{id}` | Metadata + parsedContent |
| POST | `/api/v1/resumes/{id}/tune` | Tune for a specific application |
| GET | `/api/v1/resumes/{id}/download` | Download original file |
| DELETE | `/api/v1/resumes/{id}` | Delete |

### Settings / User Profile
| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/settings/profile` | Get profile (name, skills, summary) |
| PUT | `/api/v1/settings/profile` | Update profile |

## Request/Response Examples

### POST /api/v1/applications
```json
// Request
{
  "company": "Google",
  "role": "Senior Software Engineer",
  "status": "APPLIED",
  "dateApplied": "2026-04-15",
  "notes": "Referral from John",
  "jobDescription": "We are looking for..."
}

// Response 201
{
  "data": {
    "id": 1,
    "company": "Google",
    "role": "Senior Software Engineer",
    "status": "APPLIED",
    "roundsReached": null,
    "dateApplied": "2026-04-15",
    "notes": "Referral from John",
    "createdAt": "2026-04-15T10:00:00Z",
    "updatedAt": "2026-04-15T10:00:00Z"
  },
  "meta": { "timestamp": "2026-04-15T10:00:00Z" },
  "error": null
}
```

### POST /api/v1/questions/generate
```json
// Request
{ "company": "Google", "applicationId": 1, "category": "System Design", "count": 5 }

// Response 201
{
  "data": [
    {
      "id": 10,
      "company": "Google",
      "questionText": "How would you design Google Maps?",
      "answerText": "Start with requirements gathering...",
      "difficulty": "HARD",
      "category": "System Design",
      "source": "AI_GENERATED"
    }
  ]
}
```

### POST /api/v1/questions/{id}/grade
```json
// Request
{ "userAnswer": "I would start by defining scale requirements..." }

// Response 200
{
  "data": {
    "questionId": 10,
    "score": 7,
    "maxScore": 10,
    "feedback": "Good coverage of scale. Missing: cache layer, geo-coordinate data model.",
    "modelAnswer": "Start with requirements...",
    "suggestions": ["Consider discussing CDN usage", "Mention sharding strategy"]
  }
}
```

## User Context (Multi-Tenancy Stub)

```java
// UserContextFilter.java — reads X-User-Id header, defaults to 1L
@Component @Order(1)
public class UserContextFilter implements Filter {
    public void doFilter(ServletRequest req, ServletResponse res, FilterChain chain) {
        String userId = ((HttpServletRequest) req).getHeader("X-User-Id");
        UserContextHolder.set(userId != null ? Long.parseLong(userId) : 1L);
        try { chain.doFilter(req, res); }
        finally { UserContextHolder.clear(); }
    }
}
```

All service methods call `UserContextHolder.getCurrentUserId()`. All repositories use `findByIdAndUserId()` — never `findById()` alone. This enforces data isolation even without auth.

## pom.xml Dependencies

```xml
<!-- Spring Boot starters -->
spring-boot-starter-web
spring-boot-starter-data-jpa
spring-boot-starter-validation
spring-boot-starter-security      <!-- stub, permitAll -->

<!-- Database -->
postgresql (runtime)
flyway-core

<!-- File parsing -->
pdfbox:3.0.2
poi-ooxml:5.3.0                   <!-- DOCX support -->

<!-- Utilities -->
lombok
jackson-datatype-jsr310            <!-- LocalDate serialization -->

<!-- Testing -->
spring-boot-starter-test
h2 (test scope)
```

## application.properties

```properties
# Database
spring.datasource.url=jdbc:postgresql://localhost:5432/interview_prep
spring.datasource.username=postgres
spring.datasource.password=${DB_PASSWORD}
spring.jpa.hibernate.ddl-auto=validate
spring.jpa.open-in-view=false

# Flyway
spring.flyway.enabled=true
spring.flyway.locations=classpath:db/migration

# File upload
spring.servlet.multipart.max-file-size=20MB
spring.servlet.multipart.max-request-size=25MB
app.file-storage.base-path=/var/interview-prep/uploads

# Claude API
claude.api.key=${CLAUDE_API_KEY}
claude.api.base-url=https://api.anthropic.com
claude.api.model=claude-sonnet-4-5
claude.api.max-tokens.question-generation=2000
claude.api.max-tokens.answer-grading=1000
claude.api.max-tokens.cover-letter=1500
claude.api.max-tokens.resume-tuning=3000

# CORS
app.cors.allowed-origins=http://localhost:3000

# Logging
logging.level.com.interviewprep=DEBUG
```

## Migration to Multi-User

When Spring Security + JWT is added:
1. `SecurityConfig.java` gets JWT filter configuration (file already exists as stub)
2. `UserContextFilter` reads userId from JWT claims instead of `X-User-Id` header
3. `UserContextHolder` interface unchanged — zero service-layer modifications
4. A `users` table is added; `userId` columns become proper FKs
5. Question `isPublic` flag enables shared company question bank
