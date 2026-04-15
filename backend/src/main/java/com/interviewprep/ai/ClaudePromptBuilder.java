package com.interviewprep.ai;

import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

public final class ClaudePromptBuilder {

    private ClaudePromptBuilder() {}

    // ── JSON extraction utility ────────────────────────────────────────────

    /**
     * Strips markdown code fences (```json ... ``` or ``` ... ```) from
     * Claude's JSON output. Defensive utility — Claude sometimes wraps
     * JSON in code fences despite system prompt instructions.
     */
    public static String extractJson(String raw) {
        if (raw == null) return "";
        String trimmed = raw.strip();
        if (trimmed.startsWith("```")) {
            int firstNewline = trimmed.indexOf('\n');
            if (firstNewline != -1) {
                trimmed = trimmed.substring(firstNewline + 1);
            }
            if (trimmed.endsWith("```")) {
                trimmed = trimmed.substring(0, trimmed.length() - 3).stripTrailing();
            }
        }
        return trimmed;
    }

    // ── Shared ──────────────────────────────────────────────────────────────

    static String truncateToWords(String text, int maxWords) {
        if (text == null || text.isBlank()) return "";
        String[] words = text.trim().split("\\s+");
        if (words.length <= maxWords) return text;
        return String.join(" ", Arrays.copyOf(words, maxWords)) + "...";
    }

    static String sanitize(String input) {
        if (input == null) return "";
        return input.replace("```", "").trim();
    }

    // ── Question Generation ─────────────────────────────────────────────────

    public static String questionGenerationSystem() {
        return """
            You are an expert technical interviewer for top-tier technology companies.
            Generate realistic, company-specific interview questions based on the company's
            known interview style, the role requirements, and the specified category.
            You ALWAYS respond with valid JSON only — no prose, no markdown code fences,
            no explanation outside the JSON array.
            """;
    }

    public static String questionGenerationUser(String company, String category,
                                                  int count, String seniorityLevel,
                                                  List<String> existingQuestions) {
        String existing = existingQuestions == null || existingQuestions.isEmpty()
            ? "None"
            : existingQuestions.stream().limit(20)
                .collect(Collectors.joining("\n- ", "- ", ""));

        return """
            Generate %d interview questions for:
            - Company: <user_input>%s</user_input>
            - Category: <user_input>%s</user_input>
            - Seniority: %s

            Existing questions to AVOID duplicating:
            %s

            Return a JSON array ONLY — no wrapper object, no markdown:
            [
              {
                "questionText": "string",
                "answerText": "comprehensive model answer (3-5 sentences)",
                "difficulty": "EASY | MEDIUM | HARD",
                "category": "%s"
              }
            ]
            """.formatted(count, sanitize(company), sanitize(category),
                seniorityLevel != null ? seniorityLevel : "Mid",
                existing, sanitize(category));
    }

    // ── Answer Grading ──────────────────────────────────────────────────────

    public static String answerGradingSystem() {
        return """
            You are a rigorous but fair technical interviewer providing constructive feedback.
            For behavioral questions use the STAR framework. For technical questions assess
            correctness and communication clarity. Respond ONLY with valid JSON.
            """;
    }

    public static String answerGradingUser(String questionText, String questionType,
                                            String company, String role, String userAnswer) {
        return """
            Evaluate this interview answer:

            QUESTION: <user_input>%s</user_input>
            QUESTION TYPE: %s
            COMPANY: <user_input>%s</user_input> — <user_input>%s</user_input>

            CANDIDATE'S ANSWER:
            <user_input>%s</user_input>

            Return JSON only:
            {
              "score": <number 1-10>,
              "verdict": "Strong | Adequate | Needs Work",
              "strengths": ["specific strength"],
              "improvements": ["specific actionable improvement"],
              "modelAnswer": {
                "keyPoints": ["key point a strong answer covers"],
                "exampleOpening": "one strong opening sentence"
              },
              "starBreakdown": {
                "situation": "feedback or null",
                "task": "feedback or null",
                "action": "feedback or null",
                "result": "feedback or null"
              }
            }
            Include starBreakdown only for BEHAVIORAL questions; set all fields to null otherwise.
            """.formatted(sanitize(questionText), questionType != null ? questionType : "TECHNICAL",
                sanitize(company), sanitize(role), truncateToWords(sanitize(userAnswer), 600));
    }

    // ── Cover Letter ─────────────────────────────────────────────────────────

    public static String coverLetterSystem() {
        return """
            You are a professional career coach who writes compelling, personalised cover letters.
            Write in first person, professional but human tone — never sycophantic, never generic.
            Tailor every letter to the company culture and job requirements.
            Output ONLY the cover letter text — no subject line, no JSON, no preamble.
            """;
    }

    public static String coverLetterUser(String name, String currentRole, String topSkills,
                                          String careerSummary, String company, String role,
                                          String jobDescription, String tone,
                                          String additionalContext) {
        return """
            Write a cover letter for:

            APPLICANT:
            - Name: <user_input>%s</user_input>
            - Current Role: <user_input>%s</user_input>
            - Key Skills: <user_input>%s</user_input>
            - Career Summary: <user_input>%s</user_input>

            TARGET ROLE:
            - Company: <user_input>%s</user_input>
            - Role: <user_input>%s</user_input>
            - Job Description: <user_input>%s</user_input>
            - Tone: %s
            - Additional Context: <user_input>%s</user_input>
            """.formatted(
                sanitize(name != null ? name : "Applicant"),
                sanitize(currentRole != null ? currentRole : ""),
                sanitize(topSkills != null ? topSkills : ""),
                truncateToWords(sanitize(careerSummary != null ? careerSummary : ""), 150),
                sanitize(company), sanitize(role),
                truncateToWords(sanitize(jobDescription != null ? jobDescription : ""), 800),
                tone != null ? tone : "Professional",
                sanitize(additionalContext != null ? additionalContext : "None")
            );
    }

    // ── Resume Tuning ────────────────────────────────────────────────────────

    public static String resumeTuningSystem() {
        return """
            You are a senior ATS optimization specialist and executive resume coach.
            Rewrite resumes to maximise keyword alignment with job descriptions while
            preserving the candidate's authentic experience. Never fabricate experience,
            dates, job titles, or metrics. Respond ONLY with valid JSON.
            """;
    }

    public static String resumeTuningUser(String resumeText, String company,
                                           String role, String jobDescription,
                                           String additionalNotes) {
        return """
            Tune this resume for the target job:

            RESUME:
            <user_input>%s</user_input>

            TARGET JOB:
            - Company: <user_input>%s</user_input>
            - Role: <user_input>%s</user_input>
            - Job Description: <user_input>%s</user_input>
            - Notes: <user_input>%s</user_input>

            Return JSON only:
            {
              "tunedResumeText": "full resume as plain text with section headers",
              "professionalSummary": "revised 3-4 sentence summary",
              "changesLog": [
                { "section": "string", "original": "string", "revised": "string", "reason": "string" }
              ],
              "missingSkills": ["skill from JD not in resume — flag only, do not add"],
              "atsKeywordsAdded": ["keyword"],
              "overallAlignmentScore": <number 0-100>
            }
            """.formatted(
                truncateToWords(sanitize(resumeText), 1500),
                sanitize(company), sanitize(role),
                truncateToWords(sanitize(jobDescription != null ? jobDescription : ""), 800),
                sanitize(additionalNotes != null ? additionalNotes : "None")
            );
    }
}
