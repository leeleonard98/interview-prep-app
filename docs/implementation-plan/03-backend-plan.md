# Backend Implementation Plan — Interview Prep Microservice

**Stack:** Java 21, Spring Boot 3.2+, PostgreSQL, Flyway, Apache PDFBox, Apache POI

---

## Table of Contents

1. [Spring Boot Project Setup](#1-spring-boot-project-setup)
2. [Package Structure](#2-package-structure)
3. [Database Schema (Flyway DDL)](#3-database-schema-flyway-ddl)
4. [Entity Classes](#4-entity-classes)
5. [REST API Endpoints](#5-rest-api-endpoints)
6. [ApiResponse Envelope](#6-apiresponse-envelope)
7. [UserContextHolder and Filter](#7-usercontextholder-and-filter)
8. [GlobalExceptionHandler](#8-globalexceptionhandler)
9. [application.properties](#9-applicationproperties)

---

## 1. Spring Boot Project Setup

### Project Coordinates

| Property | Value |
|---|---|
| Group | `com.interviewprep` |
| Artifact | `backend` |
| Java version | 21 |
| Spring Boot | 3.2.x |
| Packaging | `jar` |

### pom.xml

```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0
             https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.2.5</version>
        <relativePath/>
    </parent>

    <groupId>com.interviewprep</groupId>
    <artifactId>backend</artifactId>
    <version>0.0.1-SNAPSHOT</version>
    <name>interview-prep-backend</name>
    <description>Interview Prep Microservice Backend</description>

    <properties>
        <java.version>21</java.version>
        <pdfbox.version>3.0.2</pdfbox.version>
        <poi.version>5.3.0</poi.version>
    </properties>

    <dependencies>

        <!-- Web / MVC -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>

        <!-- JPA / Hibernate -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-jpa</artifactId>
        </dependency>

        <!-- Bean Validation (Jakarta) -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-validation</artifactId>
        </dependency>

        <!-- Security stub — permits all requests, provides SecurityFilterChain bean -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-security</artifactId>
        </dependency>

        <!-- PostgreSQL JDBC driver -->
        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>postgresql</artifactId>
            <scope>runtime</scope>
        </dependency>

        <!-- Flyway database migrations -->
        <dependency>
            <groupId>org.flywaydb</groupId>
            <artifactId>flyway-core</artifactId>
        </dependency>
        <dependency>
            <groupId>org.flywaydb</groupId>
            <artifactId>flyway-database-postgresql</artifactId>
        </dependency>

        <!-- PDF parsing -->
        <dependency>
            <groupId>org.apache.pdfbox</groupId>
            <artifactId>pdfbox</artifactId>
            <version>${pdfbox.version}</version>
        </dependency>

        <!-- DOCX parsing -->
        <dependency>
            <groupId>org.apache.poi</groupId>
            <artifactId>poi-ooxml</artifactId>
            <version>${poi.version}</version>
        </dependency>

        <!-- Lombok -->
        <dependency>
            <groupId>org.projectlombok</groupId>
            <artifactId>lombok</artifactId>
            <optional>true</optional>
        </dependency>

        <!-- Jackson JSR-310 (Java time) module -->
        <dependency>
            <groupId>com.fasterxml.jackson.datatype</groupId>
            <artifactId>jackson-datatype-jsr310</artifactId>
        </dependency>

        <!-- ===== TEST SCOPE ===== -->

        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>

        <!-- In-memory DB for slice tests -->
        <dependency>
            <groupId>com.h2database</groupId>
            <artifactId>h2</artifactId>
            <scope>test</scope>
        </dependency>

    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
                <configuration>
                    <excludes>
                        <exclude>
                            <groupId>org.projectlombok</groupId>
                            <artifactId>lombok</artifactId>
                        </exclude>
                    </excludes>
                </configuration>
            </plugin>
        </plugins>
    </build>

</project>
```

### Entry Point

```java
// src/main/java/com/interviewprep/InterviewPrepApplication.java
package com.interviewprep;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class InterviewPrepApplication {
    public static void main(String[] args) {
        SpringApplication.run(InterviewPrepApplication.class, args);
    }
}
```

---

## 2. Package Structure

```
src/main/java/com/interviewprep/
├── InterviewPrepApplication.java
│
├── common/
│   ├── config/
│   │   ├── ClaudeApiConfig.java        # @ConfigurationProperties(prefix="claude")
│   │   ├── FileStorageConfig.java      # @ConfigurationProperties(prefix="app.storage")
│   │   ├── JacksonConfig.java          # ObjectMapper bean — registers JavaTimeModule
│   │   ├── SecurityConfig.java         # Stub: permits all, disables CSRF for API
│   │   └── CorsConfig.java             # WebMvcConfigurer CORS rules
│   │
│   ├── exception/
│   │   ├── AppException.java           # Base runtime exception with HttpStatus + errorCode
│   │   ├── ResourceNotFoundException.java
│   │   ├── BadRequestException.java
│   │   └── GlobalExceptionHandler.java # @RestControllerAdvice
│   │
│   ├── response/
│   │   └── ApiResponse.java            # Generic <T> envelope
│   │
│   └── util/
│       ├── UserContextHolder.java      # ThreadLocal<Long>
│       └── UserContextFilter.java      # Servlet Filter, reads X-User-Id header
│
├── application/
│   ├── controller/
│   │   └── ApplicationController.java
│   ├── service/
│   │   ├── ApplicationService.java     # interface
│   │   └── ApplicationServiceImpl.java
│   ├── repository/
│   │   └── ApplicationRepository.java  # JpaRepository<Application, Long>
│   ├── model/
│   │   ├── Application.java            # @Entity
│   │   └── ApplicationStatus.java      # enum
│   └── dto/
│       ├── ApplicationRequest.java
│       ├── ApplicationResponse.java
│       └── StatusPatchRequest.java
│
├── question/
│   ├── controller/
│   │   └── QuestionController.java
│   ├── service/
│   │   ├── QuestionService.java
│   │   └── QuestionServiceImpl.java
│   ├── repository/
│   │   └── QuestionRepository.java
│   ├── model/
│   │   ├── Question.java
│   │   ├── QuestionDifficulty.java     # enum
│   │   └── QuestionSource.java         # enum
│   └── dto/
│       ├── QuestionRequest.java
│       ├── QuestionResponse.java
│       ├── GenerateQuestionsRequest.java
│       ├── GradeAnswerRequest.java
│       └── GradeAnswerResponse.java
│
├── document/
│   ├── controller/
│   │   ├── CoverLetterController.java
│   │   └── ResumeController.java
│   ├── service/
│   │   ├── CoverLetterService.java
│   │   ├── CoverLetterServiceImpl.java
│   │   ├── ResumeService.java
│   │   ├── ResumeServiceImpl.java
│   │   └── FileParserService.java      # PDF + DOCX text extraction
│   ├── repository/
│   │   ├── CoverLetterRepository.java
│   │   └── ResumeRepository.java
│   ├── model/
│   │   ├── CoverLetter.java
│   │   └── Resume.java
│   └── dto/
│       ├── CoverLetterResponse.java
│       ├── GenerateCoverLetterRequest.java
│       ├── ResumeResponse.java
│       └── TuneResumeRequest.java
│
└── ai/
    ├── ClaudeClient.java               # RestClient wrapper for Anthropic Messages API
    ├── ClaudePromptBuilder.java        # Static factory methods per feature
    └── dto/
        ├── ClaudeRequest.java
        ├── ClaudeResponse.java
        └── ClaudeMessage.java
```

---

## 3. Database Schema (Flyway DDL)

**Location:** `src/main/resources/db/migration/V1__init.sql`

```sql
-- ============================================================
-- V1__init.sql  —  Initial schema for interview-prep backend
-- ============================================================

-- --------------------------------------------------------
-- ENUM TYPES
-- --------------------------------------------------------

CREATE TYPE application_status AS ENUM (
    'WISHLIST',
    'APPLIED',
    'PHONE_SCREEN',
    'TECHNICAL',
    'ONSITE',
    'OFFER',
    'REJECTED',
    'WITHDRAWN'
);

CREATE TYPE question_difficulty AS ENUM (
    'EASY',
    'MEDIUM',
    'HARD'
);

CREATE TYPE question_source AS ENUM (
    'MANUAL',
    'AI_GENERATED',
    'IMPORTED'
);

CREATE TYPE resume_file_type AS ENUM (
    'PDF',
    'DOCX'
);

-- --------------------------------------------------------
-- APPLICATIONS
-- --------------------------------------------------------

CREATE TABLE applications (
    id              BIGSERIAL           PRIMARY KEY,
    user_id         BIGINT              NOT NULL,
    company         VARCHAR(255)        NOT NULL,
    role            VARCHAR(255)        NOT NULL,
    status          application_status  NOT NULL DEFAULT 'WISHLIST',
    rounds_reached  INT                 NOT NULL DEFAULT 0,
    date_applied    DATE,
    notes           TEXT,
    job_description TEXT,
    created_at      TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_applications_user_id          ON applications (user_id);
CREATE INDEX idx_applications_user_status      ON applications (user_id, status);
CREATE INDEX idx_applications_user_company     ON applications (user_id, company);

-- --------------------------------------------------------
-- QUESTIONS
-- --------------------------------------------------------

CREATE TABLE questions (
    id              BIGSERIAL           PRIMARY KEY,
    user_id         BIGINT              NOT NULL,
    application_id  BIGINT              REFERENCES applications (id) ON DELETE SET NULL,
    company         VARCHAR(255),
    question_text   TEXT                NOT NULL,
    answer_text     TEXT,
    difficulty      question_difficulty NOT NULL DEFAULT 'MEDIUM',
    category        VARCHAR(100),
    source          question_source     NOT NULL DEFAULT 'MANUAL',
    created_at      TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_questions_user_id             ON questions (user_id);
CREATE INDEX idx_questions_user_application    ON questions (user_id, application_id);
CREATE INDEX idx_questions_user_category       ON questions (user_id, category);
CREATE INDEX idx_questions_user_difficulty     ON questions (user_id, difficulty);
CREATE INDEX idx_questions_user_company        ON questions (user_id, company);

-- --------------------------------------------------------
-- COVER LETTERS
-- --------------------------------------------------------

CREATE TABLE cover_letters (
    id                      BIGSERIAL   PRIMARY KEY,
    user_id                 BIGINT      NOT NULL,
    application_id          BIGINT      NOT NULL REFERENCES applications (id) ON DELETE CASCADE,
    content                 TEXT        NOT NULL,
    job_description_snapshot TEXT,
    version                 INT         NOT NULL DEFAULT 1,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_cover_letters_user_id          ON cover_letters (user_id);
CREATE INDEX idx_cover_letters_application_id   ON cover_letters (user_id, application_id);

-- --------------------------------------------------------
-- RESUMES
-- --------------------------------------------------------

CREATE TABLE resumes (
    id                  BIGSERIAL           PRIMARY KEY,
    user_id             BIGINT              NOT NULL,
    application_id      BIGINT              REFERENCES applications (id) ON DELETE SET NULL,
    original_filename   VARCHAR(512)        NOT NULL,
    stored_file_path    VARCHAR(1024)       NOT NULL,
    file_type           resume_file_type    NOT NULL,
    parsed_content      TEXT,
    tuned_content       TEXT,
    is_tuned            BOOLEAN             NOT NULL DEFAULT FALSE,
    created_at          TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_resumes_user_id            ON resumes (user_id);
CREATE INDEX idx_resumes_user_application   ON resumes (user_id, application_id);
```

---

## 4. Entity Classes

### 4.1 Enums

```java
// com/interviewprep/application/model/ApplicationStatus.java
package com.interviewprep.application.model;

public enum ApplicationStatus {
    WISHLIST, APPLIED, PHONE_SCREEN, TECHNICAL, ONSITE, OFFER, REJECTED, WITHDRAWN
}
```

```java
// com/interviewprep/question/model/QuestionDifficulty.java
package com.interviewprep.question.model;

public enum QuestionDifficulty {
    EASY, MEDIUM, HARD
}
```

```java
// com/interviewprep/question/model/QuestionSource.java
package com.interviewprep.question.model;

public enum QuestionSource {
    MANUAL, AI_GENERATED, IMPORTED
}
```

### 4.2 Application.java

```java
package com.interviewprep.application.model;

import com.interviewprep.document.model.CoverLetter;
import com.interviewprep.document.model.Resume;
import com.interviewprep.question.model.Question;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "applications")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Application {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(nullable = false)
    private String company;

    @Column(nullable = false)
    private String role;

    @Enumerated(EnumType.STRING)
    @Column(columnDefinition = "application_status")
    private ApplicationStatus status = ApplicationStatus.WISHLIST;

    @Column(name = "rounds_reached")
    private Integer roundsReached = 0;

    @Column(name = "date_applied")
    private LocalDate dateApplied;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "job_description", columnDefinition = "TEXT")
    private String jobDescription;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private OffsetDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private OffsetDateTime updatedAt;

    // Relationships

    @OneToMany(mappedBy = "application", cascade = CascadeType.ALL, orphanRemoval = false)
    @Builder.Default
    private List<Question> questions = new ArrayList<>();

    @OneToMany(mappedBy = "application", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<CoverLetter> coverLetters = new ArrayList<>();

    @OneToMany(mappedBy = "application", cascade = CascadeType.ALL, orphanRemoval = false)
    @Builder.Default
    private List<Resume> resumes = new ArrayList<>();
}
```

### 4.3 Question.java

```java
package com.interviewprep.question.model;

import com.interviewprep.application.model.Application;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.OffsetDateTime;

@Entity
@Table(name = "questions")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Question {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    // Nullable FK — question may exist independently of an application
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "application_id")
    private Application application;

    private String company;

    @Column(name = "question_text", nullable = false, columnDefinition = "TEXT")
    private String questionText;

    @Column(name = "answer_text", columnDefinition = "TEXT")
    private String answerText;

    @Enumerated(EnumType.STRING)
    @Column(columnDefinition = "question_difficulty")
    private QuestionDifficulty difficulty = QuestionDifficulty.MEDIUM;

    private String category;

    @Enumerated(EnumType.STRING)
    @Column(columnDefinition = "question_source")
    private QuestionSource source = QuestionSource.MANUAL;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private OffsetDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private OffsetDateTime updatedAt;
}
```

### 4.4 CoverLetter.java

```java
package com.interviewprep.document.model;

import com.interviewprep.application.model.Application;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.OffsetDateTime;

@Entity
@Table(name = "cover_letters")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CoverLetter {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "application_id", nullable = false)
    private Application application;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    @Column(name = "job_description_snapshot", columnDefinition = "TEXT")
    private String jobDescriptionSnapshot;

    @Column(nullable = false)
    private Integer version = 1;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private OffsetDateTime createdAt;
}
```

### 4.5 Resume.java

```java
package com.interviewprep.document.model;

import com.interviewprep.application.model.Application;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.OffsetDateTime;

@Entity
@Table(name = "resumes")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Resume {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    // Nullable FK — resume may be uploaded without an application
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "application_id")
    private Application application;

    @Column(name = "original_filename", nullable = false)
    private String originalFilename;

    @Column(name = "stored_file_path", nullable = false)
    private String storedFilePath;

    @Enumerated(EnumType.STRING)
    @Column(name = "file_type", columnDefinition = "resume_file_type", nullable = false)
    private FileType fileType;

    @Column(name = "parsed_content", columnDefinition = "TEXT")
    private String parsedContent;

    @Column(name = "tuned_content", columnDefinition = "TEXT")
    private String tunedContent;

    @Column(name = "is_tuned", nullable = false)
    private Boolean isTuned = false;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private OffsetDateTime createdAt;

    public enum FileType {
        PDF, DOCX
    }
}
```

---

## 5. REST API Endpoints

All endpoints are prefixed with `/api/v1`. All responses are wrapped in the `ApiResponse<T>` envelope (see Section 6).

### 5.1 Applications

---

#### GET /api/v1/applications

Returns all applications belonging to the authenticated user.

**Request:** No body. Optional query params: `?status=APPLIED&company=Google`

**Response 200:**
```json
{
  "data": [
    {
      "id": 1,
      "company": "Google",
      "role": "Senior Software Engineer",
      "status": "APPLIED",
      "roundsReached": 0,
      "dateApplied": "2026-03-10",
      "notes": null,
      "jobDescription": null,
      "createdAt": "2026-03-10T14:00:00Z",
      "updatedAt": "2026-03-10T14:00:00Z"
    }
  ],
  "meta": { "timestamp": "2026-04-15T12:00:00Z" },
  "error": null
}
```

---

#### POST /api/v1/applications

Create a new application.

**Request body:**
```json
{
  "company": "Google",
  "role": "Senior Software Engineer",
  "status": "APPLIED",
  "dateApplied": "2026-03-10",
  "notes": "Referral from Jane",
  "jobDescription": "Full JD text..."
}
```

**Response 201:**
```json
{
  "data": {
    "id": 1,
    "company": "Google",
    "role": "Senior Software Engineer",
    "status": "APPLIED",
    "roundsReached": 0,
    "dateApplied": "2026-03-10",
    "notes": "Referral from Jane",
    "jobDescription": "Full JD text...",
    "createdAt": "2026-04-15T12:00:00Z",
    "updatedAt": "2026-04-15T12:00:00Z"
  },
  "meta": { "timestamp": "2026-04-15T12:00:00Z" },
  "error": null
}
```

---

#### GET /api/v1/applications/{id}

**Response 200:** Single `ApplicationResponse` in `data`. **404** if not found or belongs to another user.

---

#### PUT /api/v1/applications/{id}

Full update of an application.

**Request body:** Same shape as POST. All fields required.

**Response 200:** Updated `ApplicationResponse`.

---

#### PATCH /api/v1/applications/{id}/status

Lightweight status-only update.

**Request body:**
```json
{ "status": "TECHNICAL" }
```

**Response 200:** Updated `ApplicationResponse`.

---

#### DELETE /api/v1/applications/{id}

**Response 204:** No body.

---

#### GET /api/v1/applications/{id}/questions

Returns all questions linked to a specific application.

**Response 200:**
```json
{
  "data": [
    {
      "id": 10,
      "applicationId": 1,
      "company": "Google",
      "questionText": "Design a rate limiter.",
      "answerText": null,
      "difficulty": "HARD",
      "category": "System Design",
      "source": "AI_GENERATED",
      "createdAt": "2026-04-15T12:00:00Z",
      "updatedAt": "2026-04-15T12:00:00Z"
    }
  ],
  "meta": { "timestamp": "2026-04-15T12:00:00Z" },
  "error": null
}
```

---

### 5.2 Questions

---

#### GET /api/v1/questions

Returns all questions for the authenticated user with optional filters.

**Query params:** `?company=Google&category=System+Design&difficulty=HARD`

**Response 200:** Array of `QuestionResponse` objects in `data`.

---

#### POST /api/v1/questions

Create a question manually.

**Request body:**
```json
{
  "applicationId": 1,
  "company": "Google",
  "questionText": "Design a URL shortener.",
  "answerText": "Use a hash function...",
  "difficulty": "MEDIUM",
  "category": "System Design",
  "source": "MANUAL"
}
```

**Response 201:** Created `QuestionResponse`.

---

#### GET /api/v1/questions/{id}

**Response 200:** Single `QuestionResponse`. **404** if not found.

---

#### PUT /api/v1/questions/{id}

Full update. Accepts same body shape as POST.

**Response 200:** Updated `QuestionResponse`.

---

#### DELETE /api/v1/questions/{id}

**Response 204:** No body.

---

#### POST /api/v1/questions/generate

Calls Claude to generate interview questions based on a job description and/or company.

**Request body:**
```json
{
  "applicationId": 1,
  "company": "Google",
  "role": "Senior Software Engineer",
  "jobDescription": "Full JD text...",
  "count": 10,
  "categories": ["System Design", "Behavioral", "Coding"],
  "difficulty": "HARD"
}
```

**Response 201:** Array of newly persisted `QuestionResponse` objects in `data`.

---

#### GET /api/v1/questions/practice

Returns a randomized set of questions for a practice session.

**Query params:** `?count=5&category=Behavioral&difficulty=MEDIUM`

**Response 200:** Array of `QuestionResponse` objects in `data`.

---

#### POST /api/v1/questions/{id}/grade

Submits a user's answer and receives AI feedback.

**Request body:**
```json
{
  "userAnswer": "My answer text..."
}
```

**Response 200:**
```json
{
  "data": {
    "questionId": 10,
    "questionText": "Design a rate limiter.",
    "userAnswer": "My answer text...",
    "score": 7,
    "maxScore": 10,
    "feedback": "Strong on token bucket design. Weak on distributed coordination.",
    "strengths": ["Clear explanation of token bucket", "Mentioned Redis"],
    "improvements": ["Discuss synchronization in distributed setup", "Mention fallback strategies"]
  },
  "meta": { "timestamp": "2026-04-15T12:00:00Z" },
  "error": null
}
```

---

### 5.3 Cover Letters

---

#### GET /api/v1/cover-letters

Returns all cover letters for the authenticated user.

**Response 200:** Array of `CoverLetterResponse` objects in `data`.

---

#### GET /api/v1/cover-letters/{id}

**Response 200:** Single `CoverLetterResponse`. **404** if not found.

---

#### POST /api/v1/applications/{applicationId}/cover-letters/generate

Generates a cover letter for a specific application using Claude.

**Request body:**
```json
{
  "additionalContext": "Emphasize distributed systems experience",
  "resumeId": 3
}
```

**Response 201:**
```json
{
  "data": {
    "id": 5,
    "applicationId": 1,
    "content": "Dear Hiring Manager...",
    "jobDescriptionSnapshot": "Snapshot of JD at generation time...",
    "version": 1,
    "createdAt": "2026-04-15T12:00:00Z"
  },
  "meta": { "timestamp": "2026-04-15T12:00:00Z" },
  "error": null
}
```

---

#### DELETE /api/v1/cover-letters/{id}

**Response 204:** No body.

---

### 5.4 Resumes

---

#### GET /api/v1/resumes

Returns all resumes for the authenticated user.

**Response 200:** Array of `ResumeResponse` objects (excludes raw file content) in `data`.

---

#### POST /api/v1/resumes/upload

Upload a resume file. Parses text and stores both the file and parsed content.

**Request:** `multipart/form-data`

| Field | Type | Description |
|---|---|---|
| `file` | binary | PDF or DOCX file |
| `applicationId` | Long (optional) | Associate with an application |

**Response 201:**
```json
{
  "data": {
    "id": 3,
    "applicationId": null,
    "originalFilename": "jane_doe_resume.pdf",
    "fileType": "PDF",
    "isTuned": false,
    "createdAt": "2026-04-15T12:00:00Z"
  },
  "meta": { "timestamp": "2026-04-15T12:00:00Z" },
  "error": null
}
```

---

#### GET /api/v1/resumes/{id}

Returns resume metadata and parsed/tuned content.

**Response 200:**
```json
{
  "data": {
    "id": 3,
    "applicationId": null,
    "originalFilename": "jane_doe_resume.pdf",
    "fileType": "PDF",
    "parsedContent": "Jane Doe\nSoftware Engineer...",
    "tunedContent": null,
    "isTuned": false,
    "createdAt": "2026-04-15T12:00:00Z"
  },
  "meta": { "timestamp": "2026-04-15T12:00:00Z" },
  "error": null
}
```

---

#### POST /api/v1/resumes/{id}/tune

Uses Claude to rewrite the resume to target a specific job description.

**Request body:**
```json
{
  "applicationId": 1,
  "jobDescription": "Target JD text..."
}
```

**Response 200:** Updated `ResumeResponse` with `tunedContent` populated and `isTuned: true`.

---

#### GET /api/v1/resumes/{id}/download

Returns the original uploaded file as a binary download.

**Response 200:**
- `Content-Type: application/pdf` or `application/vnd.openxmlformats-officedocument.wordprocessingml.document`
- `Content-Disposition: attachment; filename="original_filename.pdf"`
- Body: raw file bytes

---

#### DELETE /api/v1/resumes/{id}

Deletes the database record and the file from disk.

**Response 204:** No body.

---

## 6. ApiResponse Envelope

Every controller method returns `ResponseEntity<ApiResponse<T>>`. The `error` field is `null` on success; `data` is `null` on error.

```java
// com/interviewprep/common/response/ApiResponse.java
package com.interviewprep.common.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.Getter;

import java.time.OffsetDateTime;

@Getter
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ApiResponse<T> {

    private final T data;
    private final Meta meta;
    private final ErrorBody error;

    private ApiResponse(T data, Meta meta, ErrorBody error) {
        this.data = data;
        this.meta = meta;
        this.error = error;
    }

    // ---- Factory methods ----

    public static <T> ApiResponse<T> success(T data) {
        return new ApiResponse<>(data, Meta.now(), null);
    }

    public static <T> ApiResponse<T> error(String code, String message) {
        return new ApiResponse<>(null, Meta.now(), new ErrorBody(code, message));
    }

    // ---- Inner types ----

    @Getter
    public static class Meta {
        private final OffsetDateTime timestamp;

        private Meta(OffsetDateTime timestamp) {
            this.timestamp = timestamp;
        }

        public static Meta now() {
            return new Meta(OffsetDateTime.now());
        }
    }

    @Getter
    public static class ErrorBody {
        private final String code;
        private final String message;

        public ErrorBody(String code, String message) {
            this.code = code;
            this.message = message;
        }
    }
}
```

**Example success response:**
```json
{
  "data": { "id": 1, "company": "Google" },
  "meta": { "timestamp": "2026-04-15T12:00:00Z" },
  "error": null
}
```

**Example error response:**
```json
{
  "data": null,
  "meta": { "timestamp": "2026-04-15T12:00:00Z" },
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "Application with id 99 not found"
  }
}
```

---

## 7. UserContextHolder and Filter

Because this is a single-user stub (no auth server), user identity is carried via an `X-User-Id` HTTP header. The filter sets a `ThreadLocal` that all services and repositories read from. Defaults to user ID `1L` if the header is absent.

### UserContextHolder.java

```java
// com/interviewprep/common/util/UserContextHolder.java
package com.interviewprep.common.util;

public final class UserContextHolder {

    private static final ThreadLocal<Long> CONTEXT = new ThreadLocal<>();

    private UserContextHolder() {}

    public static void setUserId(Long userId) {
        CONTEXT.set(userId);
    }

    public static Long getUserId() {
        Long userId = CONTEXT.get();
        if (userId == null) {
            return 1L; // default single-user fallback
        }
        return userId;
    }

    public static void clear() {
        CONTEXT.remove();
    }
}
```

### UserContextFilter.java

```java
// com/interviewprep/common/util/UserContextFilter.java
package com.interviewprep.common.util;

import jakarta.servlet.*;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.io.IOException;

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
            // Always clear to prevent ThreadLocal leaks in thread pools
            UserContextHolder.clear();
        }
    }
}
```

### Repository Conventions

All repository interfaces expose `findByIdAndUserId` variants to enforce per-user isolation at the query layer. Services call these variants — never bare `findById`.

```java
// com/interviewprep/application/repository/ApplicationRepository.java
package com.interviewprep.application.repository;

import com.interviewprep.application.model.Application;
import com.interviewprep.application.model.ApplicationStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ApplicationRepository extends JpaRepository<Application, Long> {

    List<Application> findAllByUserId(Long userId);

    List<Application> findAllByUserIdAndStatus(Long userId, ApplicationStatus status);

    List<Application> findAllByUserIdAndCompanyIgnoreCase(Long userId, String company);

    Optional<Application> findByIdAndUserId(Long id, Long userId);

    boolean existsByIdAndUserId(Long id, Long userId);

    void deleteByIdAndUserId(Long id, Long userId);
}
```

```java
// com/interviewprep/question/repository/QuestionRepository.java
package com.interviewprep.question.repository;

import com.interviewprep.question.model.Question;
import com.interviewprep.question.model.QuestionDifficulty;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface QuestionRepository extends JpaRepository<Question, Long> {

    List<Question> findAllByUserId(Long userId);

    List<Question> findAllByUserIdAndApplicationId(Long userId, Long applicationId);

    List<Question> findAllByUserIdAndCompanyIgnoreCase(Long userId, String company);

    List<Question> findAllByUserIdAndCategory(Long userId, String category);

    List<Question> findAllByUserIdAndDifficulty(Long userId, QuestionDifficulty difficulty);

    Optional<Question> findByIdAndUserId(Long id, Long userId);

    void deleteByIdAndUserId(Long id, Long userId);

    // Practice: randomized sample
    @Query(value = """
        SELECT * FROM questions
        WHERE user_id = :userId
          AND (:category IS NULL OR category = :category)
          AND (:difficulty IS NULL OR difficulty = CAST(:difficulty AS question_difficulty))
        ORDER BY RANDOM()
        LIMIT :count
        """, nativeQuery = true)
    List<Question> findRandomByUserIdAndFilters(
            @Param("userId") Long userId,
            @Param("category") String category,
            @Param("difficulty") String difficulty,
            @Param("count") int count
    );
}
```

```java
// com/interviewprep/document/repository/CoverLetterRepository.java
package com.interviewprep.document.repository;

import com.interviewprep.document.model.CoverLetter;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CoverLetterRepository extends JpaRepository<CoverLetter, Long> {

    List<CoverLetter> findAllByUserId(Long userId);

    List<CoverLetter> findAllByUserIdAndApplicationId(Long userId, Long applicationId);

    Optional<CoverLetter> findByIdAndUserId(Long id, Long userId);

    void deleteByIdAndUserId(Long id, Long userId);

    // Used to auto-increment version for a given application
    int countByUserIdAndApplicationId(Long userId, Long applicationId);
}
```

```java
// com/interviewprep/document/repository/ResumeRepository.java
package com.interviewprep.document.repository;

import com.interviewprep.document.model.Resume;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ResumeRepository extends JpaRepository<Resume, Long> {

    List<Resume> findAllByUserId(Long userId);

    Optional<Resume> findByIdAndUserId(Long id, Long userId);

    void deleteByIdAndUserId(Long id, Long userId);
}
```

---

## 8. GlobalExceptionHandler

The handler catches all known exception types and maps them to structured `ApiResponse` error envelopes. Stack traces are never exposed to clients.

```java
// com/interviewprep/common/exception/AppException.java
package com.interviewprep.common.exception;

import org.springframework.http.HttpStatus;

public class AppException extends RuntimeException {

    private final HttpStatus httpStatus;
    private final String errorCode;

    public AppException(HttpStatus httpStatus, String errorCode, String message) {
        super(message);
        this.httpStatus = httpStatus;
        this.errorCode = errorCode;
    }

    public HttpStatus getHttpStatus() { return httpStatus; }
    public String getErrorCode()     { return errorCode; }
}
```

```java
// com/interviewprep/common/exception/ResourceNotFoundException.java
package com.interviewprep.common.exception;

import org.springframework.http.HttpStatus;

public class ResourceNotFoundException extends AppException {

    public ResourceNotFoundException(String resourceName, Long id) {
        super(
            HttpStatus.NOT_FOUND,
            "RESOURCE_NOT_FOUND",
            resourceName + " with id " + id + " not found"
        );
    }
}
```

```java
// com/interviewprep/common/exception/BadRequestException.java
package com.interviewprep.common.exception;

import org.springframework.http.HttpStatus;

public class BadRequestException extends AppException {

    public BadRequestException(String message) {
        super(HttpStatus.BAD_REQUEST, "BAD_REQUEST", message);
    }
}
```

```java
// com/interviewprep/common/exception/GlobalExceptionHandler.java
package com.interviewprep.common.exception;

import com.interviewprep.common.response.ApiResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.stream.Collectors;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    // 404 — ResourceNotFoundException
    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ApiResponse<Void>> handleNotFound(ResourceNotFoundException ex) {
        log.warn("Resource not found: {}", ex.getMessage());
        return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body(ApiResponse.error(ex.getErrorCode(), ex.getMessage()));
    }

    // 422 — Bean validation failures (@Valid on request bodies)
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<Void>> handleValidation(MethodArgumentNotValidException ex) {
        String details = ex.getBindingResult()
                .getFieldErrors()
                .stream()
                .map(fe -> fe.getField() + ": " + fe.getDefaultMessage())
                .collect(Collectors.joining("; "));

        log.warn("Validation failed: {}", details);
        return ResponseEntity
                .status(HttpStatus.UNPROCESSABLE_ENTITY)
                .body(ApiResponse.error("VALIDATION_ERROR", details));
    }

    // Dynamic status — AppException and subclasses (catches BadRequestException, etc.)
    @ExceptionHandler(AppException.class)
    public ResponseEntity<ApiResponse<Void>> handleAppException(AppException ex) {
        log.warn("Application exception [{}]: {}", ex.getErrorCode(), ex.getMessage());
        return ResponseEntity
                .status(ex.getHttpStatus())
                .body(ApiResponse.error(ex.getErrorCode(), ex.getMessage()));
    }

    // 500 — All other unhandled exceptions; never expose internals
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Void>> handleGeneric(Exception ex) {
        log.error("Unhandled exception", ex); // full stack trace to logs only
        return ResponseEntity
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(ApiResponse.error("INTERNAL_ERROR", "An unexpected error occurred"));
    }
}
```

---

## 9. application.properties

`src/main/resources/application.properties`

```properties
# =========================================================
# Application
# =========================================================
spring.application.name=interview-prep-backend
server.port=8080

# =========================================================
# DataSource — PostgreSQL
# =========================================================
spring.datasource.url=jdbc:postgresql://localhost:5432/interview_prep
spring.datasource.username=postgres
spring.datasource.password=postgres
spring.datasource.driver-class-name=org.postgresql.Driver

# Connection pool (HikariCP defaults are generally fine; tuned for local dev)
spring.datasource.hikari.maximum-pool-size=10
spring.datasource.hikari.minimum-idle=2
spring.datasource.hikari.connection-timeout=30000

# =========================================================
# JPA / Hibernate
# =========================================================
spring.jpa.database-platform=org.hibernate.dialect.PostgreSQLDialect
spring.jpa.hibernate.ddl-auto=validate
spring.jpa.show-sql=false
spring.jpa.properties.hibernate.format_sql=true
spring.jpa.open-in-view=false

# =========================================================
# Flyway
# =========================================================
spring.flyway.enabled=true
spring.flyway.locations=classpath:db/migration
spring.flyway.baseline-on-migrate=false

# =========================================================
# Multipart File Upload
# =========================================================
spring.servlet.multipart.enabled=true
spring.servlet.multipart.max-file-size=20MB
spring.servlet.multipart.max-request-size=25MB

# =========================================================
# File Storage
# =========================================================
app.storage.base-path=/var/interview-prep/uploads
app.storage.allowed-extensions=pdf,docx

# =========================================================
# Claude API
# =========================================================
claude.api-key=${CLAUDE_API_KEY}
claude.base-url=https://api.anthropic.com/v1
claude.model=claude-opus-4-5
claude.anthropic-version=2023-06-01

# Per-feature max token limits
claude.max-tokens.question-generation=2048
claude.max-tokens.grade-answer=1024
claude.max-tokens.cover-letter=4096
claude.max-tokens.resume-tune=8192

# HTTP timeout for Claude API calls (milliseconds)
claude.connect-timeout-ms=5000
claude.read-timeout-ms=60000

# =========================================================
# CORS
# =========================================================
app.cors.allowed-origins=http://localhost:3000,http://localhost:5173
app.cors.allowed-methods=GET,POST,PUT,PATCH,DELETE,OPTIONS
app.cors.allowed-headers=*
app.cors.allow-credentials=true
app.cors.max-age=3600

# =========================================================
# Security (stub — permits all)
# =========================================================
app.security.permit-all=true

# =========================================================
# Logging
# =========================================================
logging.level.root=WARN
logging.level.com.interviewprep=DEBUG
logging.level.org.springframework.web=INFO
logging.level.org.hibernate.SQL=WARN
logging.level.org.flywaydb=INFO
logging.pattern.console=%d{yyyy-MM-dd HH:mm:ss} [%thread] %-5level %logger{36} - %msg%n
```

### Test override — `src/test/resources/application-test.properties`

```properties
# Use H2 in-memory database for @DataJpaTest and @SpringBootTest slices
spring.datasource.url=jdbc:h2:mem:testdb;DB_CLOSE_DELAY=-1;MODE=PostgreSQL
spring.datasource.driver-class-name=org.h2.Driver
spring.datasource.username=sa
spring.datasource.password=

spring.jpa.database-platform=org.hibernate.dialect.H2Dialect
spring.jpa.hibernate.ddl-auto=create-drop

# Disable Flyway for test slices — schema is created by Hibernate ddl-auto
spring.flyway.enabled=false

# Suppress Claude API calls in tests — override with mocks
claude.api-key=test-key

logging.level.com.interviewprep=DEBUG
```

---

## Supplementary: Config Beans

### ClaudeApiConfig.java

```java
// com/interviewprep/common/config/ClaudeApiConfig.java
package com.interviewprep.common.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

import java.util.Map;

@Getter @Setter
@Configuration
@ConfigurationProperties(prefix = "claude")
public class ClaudeApiConfig {

    private String apiKey;
    private String baseUrl;
    private String model;
    private String anthropicVersion;
    private int connectTimeoutMs;
    private int readTimeoutMs;

    // Nested: claude.max-tokens.question-generation etc.
    private Map<String, Integer> maxTokens;

    public int getMaxTokensFor(String feature) {
        return maxTokens.getOrDefault(feature, 1024);
    }
}
```

### SecurityConfig.java (stub)

```java
// com/interviewprep/common/config/SecurityConfig.java
package com.interviewprep.common.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(AbstractHttpConfigurer::disable)
            .authorizeHttpRequests(auth -> auth.anyRequest().permitAll());
        return http.build();
    }
}
```

### CorsConfig.java

```java
// com/interviewprep/common/config/CorsConfig.java
package com.interviewprep.common.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class CorsConfig implements WebMvcConfigurer {

    @Value("${app.cors.allowed-origins}")
    private String[] allowedOrigins;

    @Value("${app.cors.allowed-methods}")
    private String[] allowedMethods;

    @Value("${app.cors.max-age}")
    private long maxAge;

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins(allowedOrigins)
                .allowedMethods(allowedMethods)
                .allowedHeaders("*")
                .allowCredentials(true)
                .maxAge(maxAge);
    }
}
```

### JacksonConfig.java

```java
// com/interviewprep/common/config/JacksonConfig.java
package com.interviewprep.common.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class JacksonConfig {

    @Bean
    public ObjectMapper objectMapper() {
        ObjectMapper mapper = new ObjectMapper();
        mapper.registerModule(new JavaTimeModule());
        mapper.disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
        return mapper;
    }
}
```

---

## Supplementary: ClaudeClient

```java
// com/interviewprep/ai/ClaudeClient.java
package com.interviewprep.ai;

import com.interviewprep.ai.dto.ClaudeRequest;
import com.interviewprep.ai.dto.ClaudeResponse;
import com.interviewprep.common.config.ClaudeApiConfig;
import com.interviewprep.common.exception.AppException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Slf4j
@Component
@RequiredArgsConstructor
public class ClaudeClient {

    private final ClaudeApiConfig config;
    private final RestClient restClient;  // configured as a @Bean in ClaudeApiConfig or a separate factory

    /**
     * Sends a messages request to the Anthropic API and returns the first
     * content block text from the response.
     *
     * @param request  fully-formed ClaudeRequest
     * @return         the assistant's reply as a plain String
     * @throws AppException with 502 if the upstream call fails
     */
    public String sendMessage(ClaudeRequest request) {
        try {
            ClaudeResponse response = restClient.post()
                    .uri(config.getBaseUrl() + "/messages")
                    .header("x-api-key", config.getApiKey())
                    .header("anthropic-version", config.getAnthropicVersion())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(ClaudeResponse.class);

            if (response == null || response.getContent() == null || response.getContent().isEmpty()) {
                throw new AppException(HttpStatus.BAD_GATEWAY, "AI_EMPTY_RESPONSE",
                        "Claude returned an empty response");
            }

            return response.getContent().get(0).getText();

        } catch (AppException e) {
            throw e;
        } catch (Exception e) {
            log.error("Claude API call failed", e);
            throw new AppException(HttpStatus.BAD_GATEWAY, "AI_UPSTREAM_ERROR",
                    "Failed to communicate with AI service");
        }
    }
}
```

---

*End of backend implementation plan.*
