-- V4: Make code_submissions.problem_id nullable to support ad-hoc runs
-- without a linked coding problem.
ALTER TABLE code_submissions
    ALTER COLUMN problem_id DROP NOT NULL;
