-- ============================================================
-- V2__user_profiles.sql  --  User profile settings for AI context
-- ============================================================

CREATE TABLE user_profiles (
    id              BIGSERIAL       PRIMARY KEY,
    user_id         BIGINT          NOT NULL UNIQUE,
    name            VARCHAR(255),
    job_role        VARCHAR(255),
    top_skills      TEXT,
    career_summary  TEXT,
    default_tone    VARCHAR(50)     DEFAULT 'PROFESSIONAL',
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_user_profiles_user_id ON user_profiles(user_id);
