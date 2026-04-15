-- ============================================================
-- V1__init.sql  --  Initial schema for interview-prep backend
-- ============================================================

-- --------------------------------------------------------
-- APPLICATIONS -- job application tracker
-- --------------------------------------------------------

CREATE TABLE applications (
    id              BIGSERIAL       PRIMARY KEY,
    user_id         BIGINT          NOT NULL,
    company         VARCHAR(255)    NOT NULL,
    role            VARCHAR(255)    NOT NULL,
    status          VARCHAR(50)     NOT NULL DEFAULT 'APPLIED',
    rounds_reached  INT,
    date_applied    DATE            NOT NULL,
    notes           TEXT,
    job_description TEXT,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_applications_user_id       ON applications(user_id);
CREATE INDEX idx_applications_user_status   ON applications(user_id, status);
CREATE INDEX idx_applications_date_applied  ON applications(user_id, date_applied DESC);

-- --------------------------------------------------------
-- QUESTIONS -- company-scoped question bank
-- --------------------------------------------------------

CREATE TABLE questions (
    id              BIGSERIAL       PRIMARY KEY,
    user_id         BIGINT          NOT NULL,
    application_id  BIGINT          REFERENCES applications(id) ON DELETE SET NULL,
    company         VARCHAR(255)    NOT NULL,
    question_text   TEXT            NOT NULL,
    answer_text     TEXT,
    difficulty      VARCHAR(20),
    category        VARCHAR(100),
    source          VARCHAR(30)     NOT NULL DEFAULT 'USER_SUBMITTED',
    is_public       BOOLEAN         NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_questions_user_id          ON questions(user_id);
CREATE INDEX idx_questions_company          ON questions(user_id, company);
CREATE INDEX idx_questions_application      ON questions(application_id);
CREATE INDEX idx_questions_user_category    ON questions(user_id, category);
CREATE INDEX idx_questions_public           ON questions(company, is_public) WHERE is_public = TRUE;

-- --------------------------------------------------------
-- COVER LETTERS -- generated cover letters per application
-- --------------------------------------------------------

CREATE TABLE cover_letters (
    id                          BIGSERIAL       PRIMARY KEY,
    user_id                     BIGINT          NOT NULL,
    application_id              BIGINT          NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    content                     TEXT            NOT NULL,
    job_description_snapshot    TEXT,
    version                     VARCHAR(20),
    created_at                  TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_cover_letters_user_id      ON cover_letters(user_id);
CREATE INDEX idx_cover_letters_application  ON cover_letters(application_id);

-- --------------------------------------------------------
-- RESUMES -- base resumes and tuned versions
-- --------------------------------------------------------

CREATE TABLE resumes (
    id                  BIGSERIAL       PRIMARY KEY,
    user_id             BIGINT          NOT NULL,
    application_id      BIGINT          REFERENCES applications(id) ON DELETE SET NULL,
    original_filename   VARCHAR(255)    NOT NULL,
    stored_file_path    VARCHAR(1024)   NOT NULL,
    file_type           VARCHAR(10)     NOT NULL,
    parsed_content      TEXT,
    tuned_content       TEXT,
    is_tuned            BOOLEAN         NOT NULL DEFAULT FALSE,
    created_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_resumes_user_id        ON resumes(user_id);
CREATE INDEX idx_resumes_application    ON resumes(application_id);
CREATE INDEX idx_resumes_base           ON resumes(user_id, is_tuned) WHERE is_tuned = FALSE;
