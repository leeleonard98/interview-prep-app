# Database Schema

## Technology
- **Database:** PostgreSQL 15+
- **Migration tool:** Flyway
- **Migration file location:** `src/main/resources/db/migration/`
- **Naming:** `V{version}__{description}.sql` (double underscore)

## Migration Files

### V1__init.sql — Initial Schema

```sql
-- ============================================================
-- APPLICATIONS — job application tracker
-- ============================================================
CREATE TABLE applications (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT        NOT NULL,              -- FK stub: always 1 in single-user mode
    company         VARCHAR(255)  NOT NULL,
    role            VARCHAR(255)  NOT NULL,
    status          VARCHAR(50)   NOT NULL DEFAULT 'APPLIED',
    rounds_reached  INT,                                 -- nullable until progression begins
    date_applied    DATE          NOT NULL,
    notes           TEXT,
    job_description TEXT,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_applications_user_id        ON applications(user_id);
CREATE INDEX idx_applications_user_status    ON applications(user_id, status);
CREATE INDEX idx_applications_date_applied   ON applications(user_id, date_applied DESC);

-- ============================================================
-- QUESTIONS — company-scoped question bank
-- ============================================================
CREATE TABLE questions (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT        NOT NULL,
    application_id  BIGINT        REFERENCES applications(id) ON DELETE SET NULL,
    company         VARCHAR(255)  NOT NULL,              -- denormalized; no Company table yet
    question_text   TEXT          NOT NULL,
    answer_text     TEXT,
    difficulty      VARCHAR(20),                         -- EASY | MEDIUM | HARD
    category        VARCHAR(100),                        -- System Design | Behavioral | Technical | Domain
    source          VARCHAR(30)   NOT NULL DEFAULT 'USER_SUBMITTED',  -- USER_SUBMITTED | AI_GENERATED
    is_public       BOOLEAN       NOT NULL DEFAULT FALSE, -- future crowdsourcing flag
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_questions_user_id      ON questions(user_id);
CREATE INDEX idx_questions_company      ON questions(user_id, company);
CREATE INDEX idx_questions_application  ON questions(application_id);
CREATE INDEX idx_questions_public       ON questions(company, is_public) WHERE is_public = TRUE;

-- ============================================================
-- COVER_LETTERS — generated cover letters per application
-- ============================================================
CREATE TABLE cover_letters (
    id                          BIGSERIAL PRIMARY KEY,
    user_id                     BIGINT  NOT NULL,
    application_id              BIGINT  NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    content                     TEXT    NOT NULL,
    job_description_snapshot    TEXT,                    -- snapshot of JD used at generation time
    version                     VARCHAR(20),             -- "v1", "v2", user-set label
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_cover_letters_user_id      ON cover_letters(user_id);
CREATE INDEX idx_cover_letters_application  ON cover_letters(application_id);

-- ============================================================
-- RESUMES — base resumes and tuned versions
-- ============================================================
CREATE TABLE resumes (
    id                  BIGSERIAL PRIMARY KEY,
    user_id             BIGINT        NOT NULL,
    application_id      BIGINT        REFERENCES applications(id) ON DELETE SET NULL,  -- null = base resume
    original_filename   VARCHAR(255)  NOT NULL,
    stored_file_path    VARCHAR(1024) NOT NULL,
    file_type           VARCHAR(10)   NOT NULL,           -- "pdf" | "docx"
    parsed_content      TEXT,                             -- extracted plain text (from PDFBox/POI)
    tuned_content       TEXT,                             -- AI output; null for base resumes
    is_tuned            BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_resumes_user_id      ON resumes(user_id);
CREATE INDEX idx_resumes_application  ON resumes(application_id);
CREATE INDEX idx_resumes_base         ON resumes(user_id, is_tuned) WHERE is_tuned = FALSE;

-- ============================================================
-- USER_PROFILES — settings used as AI prompt context
-- ============================================================
CREATE TABLE user_profiles (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT        NOT NULL UNIQUE,
    name            VARCHAR(255),
    current_role    VARCHAR(255),
    top_skills      TEXT,                                 -- comma-separated or JSON array string
    career_summary  TEXT,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_user_profiles_user_id ON user_profiles(user_id);
```

### V2__updated_at_trigger.sql — Auto-update `updated_at`

```sql
-- Function to auto-update updated_at on any table that has it
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_applications_updated_at
    BEFORE UPDATE ON applications
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_questions_updated_at
    BEFORE UPDATE ON questions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_user_profiles_updated_at
    BEFORE UPDATE ON user_profiles
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
```

## Entity Relationships

```
user_profiles.user_id ─── (logical, no FK until users table added)
       │
       │ 1:many
       ▼
applications (user_id, company, role, status, date_applied, job_description)
       │
       ├── 1:many ──► questions (company-scoped; application_id nullable)
       │
       ├── 1:many ──► cover_letters (application_id NOT NULL, cascades delete)
       │
       └── 1:many ──► resumes (application_id nullable — null = base resume)
```

## Design Decisions

### Why `company` is denormalized on `questions`
A Company entity would require a creation step before adding any question. Since company names are the natural lookup key and are normalized at the service layer (`company.trim()` on write, case-insensitive search), a VARCHAR column is simpler and equally queryable. A Company entity can be extracted later if analytics or per-company metadata (logo, industry) are needed.

### Why `application_id` is nullable on `questions`
Questions belong to a company, not a specific application. A user applies to Google three times — they should reuse the same question bank. `application_id` is an optional tag: "this question came up specifically in my 2026 Google SWE application." The question remains in the company bank regardless.

### Why `is_public` exists from day one
In multi-user mode, the company question bank can be crowdsourced: questions submitted by any user with `is_public = TRUE` are visible to all users preparing for that company. This flag costs nothing now and avoids a schema migration later.

### Why `parsed_content` is stored in DB
Parsing (PDFBox/POI) is CPU and I/O bound. Storing the extracted text:
- Eliminates re-parsing on every AI call
- Allows prompt assembly without fetching the file from storage
- Remains correct even if the original file is archived to cold storage

If `parsed_content` is NULL or under 100 characters, the service layer adds a warning to the API response (`meta.parsedContentWarning`) advising the user to paste their resume text instead.

### Why no `users` table yet
In single-user mode, `user_id = 1` is hardcoded via `UserContextHolder`. All foreign keys are ready. Adding a `users` table and making `user_id` a proper FK is a one-migration change when auth is added:

```sql
-- V3__add_users_table.sql (future)
CREATE TABLE users (
    id          BIGSERIAL PRIMARY KEY,
    email       VARCHAR(255) NOT NULL UNIQUE,
    name        VARCHAR(255),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE applications  ADD CONSTRAINT fk_applications_user  FOREIGN KEY (user_id) REFERENCES users(id);
ALTER TABLE questions      ADD CONSTRAINT fk_questions_user     FOREIGN KEY (user_id) REFERENCES users(id);
ALTER TABLE cover_letters  ADD CONSTRAINT fk_cover_letters_user FOREIGN KEY (user_id) REFERENCES users(id);
ALTER TABLE resumes        ADD CONSTRAINT fk_resumes_user       FOREIGN KEY (user_id) REFERENCES users(id);
ALTER TABLE user_profiles  ADD CONSTRAINT fk_profiles_user      FOREIGN KEY (user_id) REFERENCES users(id);
```

## Indexes Summary

| Table | Index | Purpose |
|---|---|---|
| applications | `(user_id)` | Filter all apps by user |
| applications | `(user_id, status)` | Filter by status (common) |
| applications | `(user_id, date_applied DESC)` | Sort by date |
| questions | `(user_id)` | All questions for user |
| questions | `(user_id, company)` | Company question bank |
| questions | `(application_id)` | Questions for one application |
| questions | `(company, is_public) WHERE is_public` | Crowdsourced lookup (future) |
| cover_letters | `(user_id)` | All cover letters for user |
| cover_letters | `(application_id)` | Cover letters for one application |
| resumes | `(user_id)` | All resumes for user |
| resumes | `(application_id)` | Tuned resumes for one application |
| resumes | `(user_id, is_tuned) WHERE NOT tuned` | Base resume lookup |
| user_profiles | `(user_id)` | Profile lookup |
