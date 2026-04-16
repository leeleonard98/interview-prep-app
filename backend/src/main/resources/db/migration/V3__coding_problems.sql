-- ============================================================
-- V3__coding_problems.sql
-- ============================================================

CREATE TABLE coding_problems (
    id              BIGSERIAL       PRIMARY KEY,
    user_id         BIGINT          NOT NULL,
    title           VARCHAR(255)    NOT NULL,
    description     TEXT            NOT NULL,
    difficulty      VARCHAR(20)     NOT NULL,
    tags            TEXT[]          NOT NULL DEFAULT '{}',
    constraints_text TEXT,
    examples        JSONB           NOT NULL DEFAULT '[]',
    companies       TEXT[]          NOT NULL DEFAULT '{}',
    source          VARCHAR(30)     NOT NULL DEFAULT 'CUSTOM',
    leetcode_slug   VARCHAR(255),
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_coding_problems_user_id         ON coding_problems(user_id);
CREATE INDEX idx_coding_problems_user_difficulty ON coding_problems(user_id, difficulty);
CREATE INDEX idx_coding_problems_tags            ON coding_problems USING GIN(tags);
CREATE INDEX idx_coding_problems_companies       ON coding_problems USING GIN(companies);

CREATE TABLE code_submissions (
    id              BIGSERIAL       PRIMARY KEY,
    user_id         BIGINT          NOT NULL,
    problem_id      BIGINT          NOT NULL REFERENCES coding_problems(id) ON DELETE CASCADE,
    language        VARCHAR(20)     NOT NULL,
    code            TEXT            NOT NULL,
    submission_type VARCHAR(20)     NOT NULL,
    stdout          TEXT,
    stderr          TEXT,
    exit_code       INT,
    execution_ms    INT,
    timed_out       BOOLEAN,
    ai_response     JSONB,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_code_submissions_user_id    ON code_submissions(user_id);
CREATE INDEX idx_code_submissions_problem_id ON code_submissions(problem_id);
