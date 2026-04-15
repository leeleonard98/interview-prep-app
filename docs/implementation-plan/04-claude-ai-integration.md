# 04 — Claude AI Integration Plan

**Status:** Reference document for backend implementation  
**Last updated:** 2026-04-15  
**Model target:** `claude-sonnet-4-5` (switch to Opus for grading if budget allows)

---

## Table of Contents

1. [Architecture: Why Backend-Only](#1-architecture-why-backend-only)
2. [ClaudeClient.java](#2-claudeclientjava)
3. [Prompt Templates (All 4 Features)](#3-prompt-templates-all-4-features)
4. [ClaudePromptBuilder.java](#4-claudepromptbuilderjava)
5. [Streaming Implementation (Cover Letter SSE)](#5-streaming-implementation-cover-letter-sse)
6. [Token Budget and Cost Controls](#6-token-budget-and-cost-controls)
7. [Input Truncation Rules](#7-input-truncation-rules)
8. [File Parsing for Resume](#8-file-parsing-for-resume)

---

## 1. Architecture: Why Backend-Only

### The Rule

All calls to the Anthropic Claude API are made exclusively from the Java Spring Boot backend. The browser never contacts Anthropic directly, and no API key is ever sent to the frontend.

### Why Not Call Claude From the Browser?

#### 1.1 API Key Exposure

Next.js environment variables prefixed with `NEXT_PUBLIC_` are bundled into the client-side JavaScript and visible to anyone who opens DevTools or views the page source. There is no way to use a secret API key in browser-side code.

```typescript
// THIS IS WRONG — never do this
const client = new Anthropic({ apiKey: process.env.NEXT_PUBLIC_CLAUDE_KEY }); // exposed in bundle
```

The only safe location for `ANTHROPIC_API_KEY` is in the Spring Boot application's environment (e.g., injected via Kubernetes secret, Railway env var, or a `.env` file that is never committed).

#### 1.2 Rate Limiting and Usage Logging

Server-side enforcement is the only reliable way to:

- Cap per-user API consumption (e.g., 30 answer gradings per hour)
- Record per-request token usage to a `claude_usage_log` table for cost tracking
- Apply feature-level rate limits independently (grading is cheaper to limit than generation)

A browser-side client cannot enforce any of these constraints — a determined user could bypass them by calling the API directly with a different client.

#### 1.3 Prompt Engineering Control

System prompts, context injection, and input sanitization must be assembled and controlled by the backend. If the frontend constructs or modifies the system prompt, a user could:

- Inject instructions that alter grading behavior
- Strip safety constraints from the resume tuner
- Bypass the "never fabricate experience" instruction in the resume prompt

Backend-assembled prompts are the only way to guarantee prompt integrity.

#### 1.4 Request Flow

Every AI-powered feature follows this path:

```
Browser
  │
  │  POST /api/ai/[feature]         (Next.js API proxy route)
  │  { payload as JSON }
  ▼
Next.js API Route (proxy only — no business logic)
  │
  │  POST http://backend:8080/api/ai/[feature]
  │  Authorization: Bearer {session JWT}
  ▼
Java Spring Boot Backend
  │  1. Validate JWT, extract userId
  │  2. Check rate limits (Redis or in-memory)
  │  3. Load context from DB (resume, profile, etc.)
  │  4. Assemble system + user prompt via ClaudePromptBuilder
  │  5. Check cache (Redis); return cached response if hit
  ├──► Cache hit → return immediately
  │
  │  6. Call Anthropic Claude API via ClaudeClient
  ▼
Anthropic Claude API
  │
  │  Response (JSON or SSE stream)
  ▼
Java Spring Boot Backend
  │  7. Parse response, log token usage
  │  8. Store in cache if applicable
  │  9. Persist result to DB if applicable
  ▼
Next.js API Route
  ▼
Browser
```

The Next.js API route is a thin proxy. It forwards the request with the session token and streams or returns the response. It contains no prompt logic and no Claude SDK dependency.

---

## 2. ClaudeClient.java

### 2.1 Configuration Bean

```java
// com/interviewprep/config/ClaudeApiConfig.java

package com.interviewprep.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

@Configuration
public class ClaudeApiConfig {

    @Value("${anthropic.api.key}")
    private String apiKey;

    @Value("${anthropic.api.base-url:https://api.anthropic.com}")
    private String baseUrl;

    @Value("${anthropic.api.version:2023-06-01}")
    private String anthropicVersion;

    @Bean(name = "claudeRestClient")
    public RestClient claudeRestClient() {
        return RestClient.builder()
                .baseUrl(baseUrl)
                .defaultHeader("x-api-key", apiKey)
                .defaultHeader("anthropic-version", anthropicVersion)
                .defaultHeader("Content-Type", "application/json")
                .build();
    }
}
```

`application.properties` entries (values injected from environment):

```properties
anthropic.api.key=${ANTHROPIC_API_KEY}
anthropic.api.base-url=https://api.anthropic.com
anthropic.api.version=2023-06-01
anthropic.model.default=claude-sonnet-4-5
```

### 2.2 Request and Response Records

```java
// com/interviewprep/claude/model/ClaudeRequest.java

package com.interviewprep.claude.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public record ClaudeRequest(
        String model,

        @JsonProperty("max_tokens")
        int maxTokens,

        String system,

        List<Message> messages
) {
    public record Message(
            String role,   // "user" or "assistant"
            String content
    ) {}

    /** Convenience factory for the common single-turn case. */
    public static ClaudeRequest singleTurn(
            String model,
            int maxTokens,
            String systemPrompt,
            String userPrompt
    ) {
        return new ClaudeRequest(
                model,
                maxTokens,
                systemPrompt,
                List.of(new Message("user", userPrompt))
        );
    }
}
```

```java
// com/interviewprep/claude/model/ClaudeResponse.java

package com.interviewprep.claude.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record ClaudeResponse(
        String id,
        List<Content> content,

        @JsonProperty("stop_reason")
        String stopReason,

        Usage usage
) {
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Content(
            String type,  // "text"
            String text
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Usage(
            @JsonProperty("input_tokens")  int inputTokens,
            @JsonProperty("output_tokens") int outputTokens
    ) {}

    /**
     * Returns the text of the first content block, or empty string
     * if the response contains no text blocks.
     */
    public String firstText() {
        if (content == null || content.isEmpty()) {
            return "";
        }
        return content.stream()
                .filter(c -> "text".equals(c.type()))
                .map(Content::text)
                .findFirst()
                .orElse("");
    }

    public int totalTokens() {
        if (usage == null) return 0;
        return usage.inputTokens() + usage.outputTokens();
    }
}
```

### 2.3 ClaudeClient

```java
// com/interviewprep/claude/ClaudeClient.java

package com.interviewprep.claude;

import com.interviewprep.claude.model.ClaudeRequest;
import com.interviewprep.claude.model.ClaudeResponse;
import com.interviewprep.exception.AppException;
import com.interviewprep.service.ClaudeUsageLogService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class ClaudeClient {

    private static final Logger log = LoggerFactory.getLogger(ClaudeClient.class);
    private static final String MESSAGES_PATH = "/v1/messages";

    private final RestClient restClient;
    private final ClaudeUsageLogService usageLogService;

    @Value("${anthropic.model.default:claude-sonnet-4-5}")
    private String defaultModel;

    public ClaudeClient(
            @Qualifier("claudeRestClient") RestClient restClient,
            ClaudeUsageLogService usageLogService
    ) {
        this.restClient = restClient;
        this.usageLogService = usageLogService;
    }

    /**
     * Sends a single-turn request to Claude and returns the response text.
     *
     * @param systemPrompt  The system prompt (persona + instructions).
     * @param userPrompt    The assembled user message.
     * @param maxTokens     Output token budget for this call.
     * @param featureTag    Short label for logging (e.g. "QUESTION_GEN").
     * @param userId        User ID for usage logging; null for anonymous calls.
     * @return              Plain text of Claude's response (typically a JSON string).
     * @throws AppException if Claude returns a non-2xx status.
     */
    public String complete(
            String systemPrompt,
            String userPrompt,
            int maxTokens,
            String featureTag,
            Long userId
    ) {
        ClaudeRequest request = ClaudeRequest.singleTurn(
                defaultModel,
                maxTokens,
                systemPrompt,
                userPrompt
        );

        log.debug("[Claude][{}] Sending request — estimated input length: {} chars",
                featureTag, userPrompt.length());

        ClaudeResponse response = restClient.post()
                .uri(MESSAGES_PATH)
                .body(request)
                .retrieve()
                .onStatus(
                        HttpStatusCode::isError,
                        (req, res) -> {
                            String body = new String(res.getBody().readAllBytes());
                            log.error("[Claude][{}] API error — status={}, body={}",
                                    featureTag, res.getStatusCode(), body);
                            throw new AppException(
                                    "Claude API error: " + res.getStatusCode(),
                                    HttpStatus.valueOf(res.getStatusCode().value())
                            );
                        }
                )
                .body(ClaudeResponse.class);

        if (response == null) {
            throw new AppException("Claude returned null response", HttpStatus.BAD_GATEWAY);
        }

        // Async usage logging — never fail the request on log failure
        try {
            usageLogService.logAsync(featureTag, userId,
                    response.usage().inputTokens(),
                    response.usage().outputTokens());
        } catch (Exception e) {
            log.warn("[Claude][{}] Usage logging failed (non-fatal): {}", featureTag, e.getMessage());
        }

        log.info("[Claude][{}] Completed — input={} output={} stopReason={}",
                featureTag,
                response.usage().inputTokens(),
                response.usage().outputTokens(),
                response.stopReason());

        return response.firstText();
    }

    /**
     * Overload without userId — for single-user / dev phase.
     */
    public String complete(String systemPrompt, String userPrompt, int maxTokens, String featureTag) {
        return complete(systemPrompt, userPrompt, maxTokens, featureTag, null);
    }
}
```

### 2.4 AppException

```java
// com/interviewprep/exception/AppException.java

package com.interviewprep.exception;

import org.springframework.http.HttpStatus;

public class AppException extends RuntimeException {

    private final HttpStatus status;

    public AppException(String message, HttpStatus status) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
```

---

## 3. Prompt Templates (All 4 Features)

All prompts follow the same contract:

- The system prompt defines the persona and output format constraints.
- The user prompt injects runtime data via `{{placeholder}}` substitution performed in `ClaudePromptBuilder`.
- Claude is always instructed to respond **only with valid JSON** — no markdown fences, no preamble.

---

### 3a. Question Generation

**Max tokens:** 2000  
**Caching:** Redis, key = `SHA256(company + roleTitle + stage + seniorityLevel)`, TTL = 7 days  
**Estimated cost per call:** ~1,400 tokens total (~$0.004 at Sonnet pricing)

#### System Prompt

```
You are an expert technical interviewer with 15 years of experience conducting interviews at
top-tier technology companies including FAANG and leading enterprise software firms.

Your task is to generate realistic, high-quality interview questions that reflect the actual
difficulty and style used at the specified company for the specified role.

Rules:
- Respond ONLY with a valid JSON array. No markdown, no explanation, no code fences.
- Each element must conform exactly to the schema below.
- Do not repeat any question from the existing questions list provided.
- Vary difficulty across the set unless a specific difficulty is requested.
- Questions must be specific, actionable, and genuinely useful for interview preparation.

Output schema (JSON array):
[
  {
    "questionText": "string — the interview question exactly as it would be asked",
    "answerText": "string — a comprehensive model answer with key points, examples, and depth
                   appropriate to the difficulty",
    "difficulty": "Easy" | "Medium" | "Hard"
  }
]
```

#### User Prompt Template

```
Generate {{count}} interview questions for the following context.

Company: {{company}}
Role: {{roleTitle}}
Category: {{category}}
Seniority Level: {{seniorityLevel}}
Interview Stage: {{stage}}

{{#if existingQuestionsJson}}
Do NOT repeat any of the following already-generated questions (provide unique questions only):
{{existingQuestionsJson}}
{{/if}}

Ensure the questions reflect the known interview style and difficulty of {{company}} for a
{{seniorityLevel}} {{roleTitle}}.
Return only the JSON array.
```

#### Expected Output

```json
[
  {
    "questionText": "Design a rate limiter that can handle 10,000 requests per second across a distributed system.",
    "answerText": "Start by clarifying requirements: per-user or global limit, hard vs. soft cap, acceptable staleness... [full model answer]",
    "difficulty": "Hard"
  },
  {
    "questionText": "What is the difference between a process and a thread?",
    "answerText": "A process is an independent program in execution with its own memory space... [full model answer]",
    "difficulty": "Easy"
  }
]
```

#### Caching Strategy

```java
// Cache key construction
String cacheKey = "question_gen:" + DigestUtils.sha256Hex(
    company.toLowerCase() + "|" +
    roleTitle.toLowerCase() + "|" +
    stage.toLowerCase() + "|" +
    seniorityLevel.toLowerCase()
);
// TTL: 7 days — questions for a given company/role/stage combination are stable
```

---

### 3b. Cover Letter Generation

**Max tokens:** 1500  
**Streaming:** YES — SSE endpoint (see Section 5)  
**Caching:** Redis, 48-hour TTL, busted when `forceFresh=true` query param is present  
**Estimated cost per call:** ~1,800 tokens total (~$0.005 at Sonnet pricing)

#### System Prompt

```
You are a professional career coach and expert cover letter writer who has helped thousands
of candidates land roles at top companies.

Your tone is warm but professional — confident without being arrogant, specific without
being generic.

Your task is to write a personalized, compelling cover letter that:
- Directly addresses the job description
- Highlights the applicant's most relevant skills and experience
- Reflects the requested tone
- Avoids clichés ("I am excited to apply", "I am a team player")
- Is tailored to the specific company's culture and values

Rules:
- Respond ONLY with a valid JSON object. No markdown, no explanation, no code fences.
- The "body" field must be the complete cover letter text, with paragraph breaks using \n\n.
- Word count for "body" should be between 250 and 400 words.
- highlightedSkillMatches must list skills from the applicant's profile that directly appear
  in the job description.
- suggestedTweaks are optional improvements the applicant could make to personalize further.

Output schema (JSON object):
{
  "subject": "string — suggested email subject line",
  "body": "string — complete cover letter body text",
  "wordCount": number,
  "highlightedSkillMatches": ["string"],
  "suggestedTweaks": ["string"]
}
```

#### User Prompt Template

```
Write a cover letter for the following applicant and job application.

APPLICANT PROFILE:
Name: {{applicantName}}
Current Role: {{currentRole}}
Top Skills: {{topSkills}}
Career Summary (max 150 words):
{{careerSummary}}

APPLICATION DETAILS:
Company: {{companyName}}
Role: {{roleTitle}}
Desired Tone: {{tone}}

JOB DESCRIPTION (max 800 words):
{{jobDescription}}

{{#if companyNotes}}
APPLICANT'S NOTES ABOUT THIS COMPANY (personal connection, why this company):
{{companyNotes}}
{{/if}}

Write a complete cover letter body between 250 and 400 words.
Return only the JSON object.
```

#### Expected Output

```json
{
  "subject": "Application for Senior Software Engineer — Platform Team",
  "body": "Dear Hiring Manager,\n\nWhen I saw the opening for a Senior Software Engineer on your Platform team, I was immediately drawn to the challenge of building the distributed infrastructure that powers millions of daily active users...\n\n[full letter body]",
  "wordCount": 312,
  "highlightedSkillMatches": ["Java", "distributed systems", "Kafka", "microservices"],
  "suggestedTweaks": [
    "Mention your experience with the company's open-source contributions if applicable.",
    "Reference a specific recent product launch by the company to show genuine interest."
  ]
}
```

---

### 3c. Resume Tuning

**Max tokens:** 3000  
**Streaming:** NO — progress SSE events instead (see note below)  
**Caching:** Redis, 24-hour TTL  
**Estimated cost per call:** ~3,500 tokens total (~$0.010 at Sonnet pricing)

#### Progress Events (Non-Streaming)

Because resume tuning requires the complete JSON before anything useful can be displayed, the body is not streamed. Instead, the backend emits named SSE progress events before and during the Claude call:

```
event: progress
data: {"step": "parsing", "message": "Analyzing your resume..."}

event: progress
data: {"step": "jd_analysis", "message": "Extracting key requirements from job description..."}

event: progress
data: {"step": "rewriting", "message": "Rewriting bullet points for ATS alignment..."}

event: progress
data: {"step": "scoring", "message": "Calculating alignment score..."}

event: result
data: { ...full JSON result... }
```

#### System Prompt

```
You are an ATS (Applicant Tracking System) optimization specialist and senior resume coach
with deep knowledge of how modern recruiting software parses and scores resumes.

Your task is to rewrite and tune a candidate's resume to better align with a specific job
description and company.

Rules:
- NEVER fabricate experience, skills, certifications, or accomplishments the candidate does
  not already have.
- NEVER change dates of employment or titles.
- You may reword bullet points to better reflect the language and keywords of the job
  description.
- You may reorder bullet points within a section to lead with the most relevant achievements.
- You may suggest removing sections or bullets that are irrelevant and would dilute focus.
- The professionalSummary field should be 2-3 sentences written for this specific role.
- changesLog must document every material change with the original text, revised text, and a
  reason.
- missingSkills lists skills in the JD that the candidate does not appear to have — do not
  invent these, only flag them.
- atsKeywordsAdded lists exact keywords from the JD that were inserted into the rewritten
  resume.
- overallAlignmentScore is your holistic assessment from 1-100 of how well the tuned resume
  matches the JD.

Respond ONLY with a valid JSON object. No markdown, no explanation, no code fences.

Output schema:
{
  "tunedResumeText": "string — the complete rewritten resume as plain text",
  "professionalSummary": "string — 2-3 sentence summary tailored to this role",
  "changesLog": [
    {
      "section": "string — section name (e.g. 'Work Experience - Acme Corp')",
      "original": "string — original bullet or text",
      "revised": "string — rewritten text",
      "reason": "string — why this change improves ATS or relevance"
    }
  ],
  "missingSkills": ["string"],
  "atsKeywordsAdded": ["string"],
  "overallAlignmentScore": number
}
```

#### User Prompt Template

```
Tune the following resume for the specified job application.

RESUME TEXT (recent 3 roles + education + skills, max 1500 words):
{{resumeText}}

TARGET JOB:
Company: {{companyName}}
Role: {{roleTitle}}

JOB DESCRIPTION (max 800 words):
{{jobDescription}}

{{#if additionalNotes}}
APPLICANT'S ADDITIONAL NOTES / PREFERENCES:
{{additionalNotes}}
{{/if}}

Rewrite the resume for maximum alignment with this role.
Document every change in changesLog.
Return only the JSON object.
```

#### Expected Output (abbreviated)

```json
{
  "tunedResumeText": "Jane Smith\njane@example.com | linkedin.com/in/janesmith\n\nPROFESSIONAL SUMMARY\nSenior backend engineer...\n\nEXPERIENCE\n...",
  "professionalSummary": "Senior backend engineer with 7 years building high-throughput distributed systems in Java and Go. Proven track record delivering microservices at scale for fintech and SaaS platforms. Experienced with Kafka, Kubernetes, and cloud-native architectures aligned with the Platform Engineer role at Acme Corp.",
  "changesLog": [
    {
      "section": "Work Experience - Acme Corp",
      "original": "Built internal tooling for the data team.",
      "revised": "Designed and delivered internal data pipeline tooling processing 500K events/day, reducing manual reporting time by 60%.",
      "reason": "JD emphasizes data pipeline experience and quantified impact. Added metrics and aligned phrasing with JD language."
    }
  ],
  "missingSkills": ["Terraform", "Rust"],
  "atsKeywordsAdded": ["distributed systems", "microservices", "event-driven architecture", "Kafka", "Kubernetes"],
  "overallAlignmentScore": 78
}
```

---

### 3d. Practice Answer Grading

**Max tokens:** 1000  
**Streaming:** NO  
**Caching:** NONE — grading tracks user improvement over time; cached results would mask progress  
**Rate limit:** 30 evaluations per hour per user (Redis counter with 1-hour expiry; fallback to in-memory `ConcurrentHashMap<userId, AtomicInteger>` for single-user dev phase)  
**Estimated cost per call:** ~1,100 tokens total (~$0.003 at Sonnet pricing)

#### System Prompt

```
You are a rigorous but fair technical interviewer evaluating a candidate's answer to an
interview question.

For behavioral questions, you evaluate using the STAR framework (Situation, Task, Action,
Result).
For technical questions, you evaluate based on correctness, depth, clarity, and real-world
applicability.
For system design questions, you evaluate based on problem decomposition, scalability
awareness, trade-off reasoning, and communication clarity.

Rules:
- Be honest and specific. Vague feedback like "good answer" is not helpful.
- overallScore must be an integer from 1 to 10, where:
    1-3 = significant gaps, would not pass this stage
    4-5 = partial answer, shows some understanding but major gaps
    6-7 = solid answer, would likely pass with minor improvements
    8-9 = strong answer, demonstrates clear expertise
    10  = exceptional, rarely awarded
- verdict is one of: "Strong Pass", "Pass", "Borderline", "Fail"
- strengths and improvements must each contain 2-4 specific, actionable items.
- modelAnswer.keyPoints lists 3-5 points that a strong answer should cover.
- modelAnswer.exampleOpening gives a single example sentence showing how to open this answer
  well.
- starBreakdown is ONLY populated when the question type is "Behavioral". Set it to null for
  all other types.

Respond ONLY with a valid JSON object. No markdown, no explanation, no code fences.

Output schema:
{
  "overallScore": number,
  "verdict": "Strong Pass" | "Pass" | "Borderline" | "Fail",
  "strengths": ["string"],
  "improvements": ["string"],
  "modelAnswer": {
    "keyPoints": ["string"],
    "exampleOpening": "string"
  },
  "starBreakdown": {
    "situation": "string — assessment of how well the candidate set the scene",
    "task": "string — assessment of how clearly the candidate defined their responsibility",
    "action": "string — assessment of the actions described",
    "result": "string — assessment of the outcome stated and its impact"
  } | null
}
```

#### User Prompt Template

```
Evaluate the following interview answer.

QUESTION:
{{questionText}}

QUESTION TYPE: {{questionType}}
(Valid types: Technical, Behavioral, System Design, Situational)

CONTEXT:
Company: {{companyName}}
Role: {{roleTitle}}

CANDIDATE'S ANSWER (max 600 words):
{{answerText}}

Grade this answer according to the standards expected for a {{roleTitle}} at {{companyName}}.
{{#if isBehavioral}}
Apply the STAR framework and populate starBreakdown.
{{else}}
Set starBreakdown to null.
{{/if}}
Return only the JSON object.
```

#### Expected Output

```json
{
  "overallScore": 7,
  "verdict": "Pass",
  "strengths": [
    "Clearly articulated the trade-off between consistency and availability in the cache invalidation strategy.",
    "Mentioned horizontal scaling and correctly identified the bottleneck at the database layer."
  ],
  "improvements": [
    "Did not address how you would handle cache stampede — a common follow-up at this company.",
    "Estimate for throughput (10K RPS) was stated without justification. Walk through the math.",
    "Consider mentioning a circuit breaker pattern for downstream dependencies."
  ],
  "modelAnswer": {
    "keyPoints": [
      "Choose between write-through, write-around, and write-back caching and justify the choice.",
      "Address cache invalidation strategy explicitly (TTL vs. event-driven).",
      "Discuss what happens on cache miss at scale (stampede, thundering herd).",
      "Mention monitoring: cache hit rate, latency percentiles, eviction rate."
    ],
    "exampleOpening": "I'd start by clarifying whether we need strong or eventual consistency, because that drives the entire caching strategy — let me walk through both and explain why I'd choose write-through for this use case."
  },
  "starBreakdown": null
}
```

#### Rate Limiting Implementation

```java
// com/interviewprep/service/RateLimitService.java

@Service
public class RateLimitService {

    // Production: inject RedisTemplate and use INCR + EXPIRE commands
    // Dev/single-user phase: in-memory fallback shown below
    private final ConcurrentHashMap<String, AtomicInteger> counters = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, Long> windowStart = new ConcurrentHashMap<>();

    private static final int GRADING_LIMIT_PER_HOUR = 30;

    public boolean isGradingAllowed(Long userId) {
        String key = "grade:" + userId;
        long now = System.currentTimeMillis();
        long windowStartTime = windowStart.getOrDefault(key, 0L);

        // Reset window if more than 1 hour has elapsed
        if (now - windowStartTime > 3_600_000L) {
            counters.put(key, new AtomicInteger(0));
            windowStart.put(key, now);
        }

        int count = counters.computeIfAbsent(key, k -> new AtomicInteger(0))
                            .incrementAndGet();
        return count <= GRADING_LIMIT_PER_HOUR;
    }
}
```

---

## 4. ClaudePromptBuilder.java

This class is a pure utility — no Spring beans, no I/O. It assembles the final user prompt string from structured inputs, enforcing all truncation rules before any data reaches the prompt.

```java
// com/interviewprep/claude/ClaudePromptBuilder.java

package com.interviewprep.claude;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.interviewprep.model.ApplicantProfile;
import com.interviewprep.model.JobApplication;
import com.interviewprep.model.Question;

import java.util.Arrays;
import java.util.List;

public final class ClaudePromptBuilder {

    private static final ObjectMapper MAPPER = new ObjectMapper();

    // Hard word limits
    private static final int JD_MAX_WORDS            = 800;
    private static final int RESUME_MAX_WORDS         = 1500;
    private static final int ANSWER_MAX_WORDS         = 600;
    private static final int CAREER_SUMMARY_MAX_WORDS = 150;
    private static final int COMPANY_NOTES_MAX_WORDS  = 200;
    private static final int ADDITIONAL_NOTES_MAX     = 300;
    private static final int MAX_EXISTING_QUESTIONS   = 20;

    private ClaudePromptBuilder() {}

    // -------------------------------------------------------------------------
    // 4a. Question Generation
    // -------------------------------------------------------------------------

    /**
     * Builds the user prompt for interview question generation.
     *
     * @param company           Target company name.
     * @param role              Role title (e.g. "Senior Software Engineer").
     * @param category          Question category (e.g. "System Design", "Behavioral").
     * @param count             Number of questions to generate.
     * @param seniorityLevel    Seniority (e.g. "Senior", "Staff", "Junior").
     * @param stage             Interview stage (e.g. "Phone Screen", "Onsite").
     * @param existingQuestions Questions already generated for this context; up to 20 included.
     * @return Assembled user prompt string.
     */
    public static String buildQuestionGenerationPrompt(
            String company,
            String role,
            String category,
            int count,
            String seniorityLevel,
            String stage,
            List<Question> existingQuestions
    ) {
        StringBuilder sb = new StringBuilder();
        sb.append("Generate ").append(count).append(" interview questions for the following context.\n\n");
        sb.append("Company: ").append(sanitize(company)).append("\n");
        sb.append("Role: ").append(sanitize(role)).append("\n");
        sb.append("Category: ").append(sanitize(category)).append("\n");
        sb.append("Seniority Level: ").append(sanitize(seniorityLevel)).append("\n");
        sb.append("Interview Stage: ").append(sanitize(stage)).append("\n");

        if (existingQuestions != null && !existingQuestions.isEmpty()) {
            List<ExistingQuestionDto> capped = existingQuestions.stream()
                    .limit(MAX_EXISTING_QUESTIONS)
                    .map(q -> new ExistingQuestionDto(q.getQuestionText()))
                    .toList();
            sb.append("\nDo NOT repeat any of the following already-generated questions:\n");
            sb.append(toJson(capped)).append("\n");
        }

        sb.append("\nEnsure the questions reflect the known interview style and difficulty of ")
          .append(sanitize(company))
          .append(" for a ").append(sanitize(seniorityLevel))
          .append(" ").append(sanitize(role)).append(".\n");
        sb.append("Return only the JSON array.");

        return sb.toString();
    }

    // -------------------------------------------------------------------------
    // 4b. Cover Letter Generation
    // -------------------------------------------------------------------------

    /**
     * Builds the user prompt for cover letter generation.
     *
     * @param profile       Applicant's profile (name, current role, skills, career summary).
     * @param application   Job application context (company, role title, JD text).
     * @param companyNotes  Optional personal notes about why the applicant wants this company.
     * @param tone          Desired tone: "Professional", "Conversational", "Enthusiastic", etc.
     * @return Assembled user prompt string.
     */
    public static String buildCoverLetterPrompt(
            ApplicantProfile profile,
            JobApplication application,
            String companyNotes,
            String tone
    ) {
        String careerSummary = truncateToWords(profile.getCareerSummary(), CAREER_SUMMARY_MAX_WORDS);
        String jdText        = truncateToWords(application.getJobDescription(), JD_MAX_WORDS);

        StringBuilder sb = new StringBuilder();
        sb.append("Write a cover letter for the following applicant and job application.\n\n");

        sb.append("APPLICANT PROFILE:\n");
        sb.append("Name: ").append(sanitize(profile.getFullName())).append("\n");
        sb.append("Current Role: ").append(sanitize(profile.getCurrentRole())).append("\n");
        sb.append("Top Skills: ").append(sanitize(String.join(", ", profile.getTopSkills()))).append("\n");
        sb.append("Career Summary (max 150 words):\n").append(careerSummary).append("\n\n");

        sb.append("APPLICATION DETAILS:\n");
        sb.append("Company: ").append(sanitize(application.getCompanyName())).append("\n");
        sb.append("Role: ").append(sanitize(application.getRoleTitle())).append("\n");
        sb.append("Desired Tone: ").append(sanitize(tone)).append("\n\n");

        sb.append("JOB DESCRIPTION (max 800 words):\n").append(jdText).append("\n");

        if (companyNotes != null && !companyNotes.isBlank()) {
            sb.append("\nAPPLICANT'S NOTES ABOUT THIS COMPANY:\n")
              .append(truncateToWords(companyNotes, COMPANY_NOTES_MAX_WORDS))
              .append("\n");
        }

        sb.append("\nWrite a complete cover letter body between 250 and 400 words.\n");
        sb.append("Return only the JSON object.");

        return sb.toString();
    }

    // -------------------------------------------------------------------------
    // 4c. Resume Tuning
    // -------------------------------------------------------------------------

    /**
     * Builds the user prompt for resume tuning.
     *
     * @param resumeText       Parsed resume text (pre-trimmed to recent 3 roles + edu + skills).
     * @param application      Job application context.
     * @param additionalNotes  Optional applicant preferences or notes.
     * @return Assembled user prompt string.
     */
    public static String buildResumeTuningPrompt(
            String resumeText,
            JobApplication application,
            String additionalNotes
    ) {
        String truncatedResume = truncateToWords(resumeText, RESUME_MAX_WORDS);
        String jdText          = truncateToWords(application.getJobDescription(), JD_MAX_WORDS);

        StringBuilder sb = new StringBuilder();
        sb.append("Tune the following resume for the specified job application.\n\n");

        sb.append("RESUME TEXT (recent 3 roles + education + skills, max 1500 words):\n");
        sb.append(truncatedResume).append("\n\n");

        sb.append("TARGET JOB:\n");
        sb.append("Company: ").append(sanitize(application.getCompanyName())).append("\n");
        sb.append("Role: ").append(sanitize(application.getRoleTitle())).append("\n\n");

        sb.append("JOB DESCRIPTION (max 800 words):\n").append(jdText).append("\n");

        if (additionalNotes != null && !additionalNotes.isBlank()) {
            sb.append("\nAPPLICANT'S ADDITIONAL NOTES / PREFERENCES:\n")
              .append(truncateToWords(additionalNotes, ADDITIONAL_NOTES_MAX))
              .append("\n");
        }

        sb.append("\nRewrite the resume for maximum alignment with this role.\n");
        sb.append("Document every change in changesLog.\n");
        sb.append("Return only the JSON object.");

        return sb.toString();
    }

    // -------------------------------------------------------------------------
    // 4d. Practice Answer Grading
    // -------------------------------------------------------------------------

    /**
     * Builds the user prompt for practice answer grading.
     *
     * @param question      The interview question being answered.
     * @param userAnswer    The candidate's answer text.
     * @param companyName   Company context for grading calibration.
     * @param roleTitle     Role context for grading calibration.
     * @return Assembled user prompt string.
     */
    public static String buildAnswerGradingPrompt(
            Question question,
            String userAnswer,
            String companyName,
            String roleTitle
    ) {
        String truncatedAnswer = truncateToWords(userAnswer, ANSWER_MAX_WORDS);
        boolean isBehavioral = "Behavioral".equalsIgnoreCase(question.getQuestionType());

        StringBuilder sb = new StringBuilder();
        sb.append("Evaluate the following interview answer.\n\n");

        sb.append("QUESTION:\n").append(sanitize(question.getQuestionText())).append("\n\n");
        sb.append("QUESTION TYPE: ").append(sanitize(question.getQuestionType())).append("\n");
        sb.append("(Valid types: Technical, Behavioral, System Design, Situational)\n\n");

        sb.append("CONTEXT:\n");
        sb.append("Company: ").append(sanitize(companyName)).append("\n");
        sb.append("Role: ").append(sanitize(roleTitle)).append("\n\n");

        sb.append("CANDIDATE'S ANSWER (max 600 words):\n").append(truncatedAnswer).append("\n\n");

        sb.append("Grade this answer according to the standards expected for a ")
          .append(sanitize(roleTitle)).append(" at ").append(sanitize(companyName)).append(".\n");

        if (isBehavioral) {
            sb.append("Apply the STAR framework and populate starBreakdown.\n");
        } else {
            sb.append("Set starBreakdown to null.\n");
        }

        sb.append("Return only the JSON object.");

        return sb.toString();
    }

    // -------------------------------------------------------------------------
    // Private utilities
    // -------------------------------------------------------------------------

    /**
     * Truncates text to at most maxWords words, appending "[truncated]" if cut.
     */
    static String truncateToWords(String text, int maxWords) {
        if (text == null || text.isBlank()) return "";
        String[] words = text.trim().split("\\s+");
        if (words.length <= maxWords) return text.trim();
        String joined = String.join(" ", Arrays.copyOf(words, maxWords));
        return joined + " [truncated]";
    }

    /**
     * Removes control characters that could corrupt prompt structure.
     * Preserves all printable content including Unicode.
     */
    static String sanitize(String input) {
        if (input == null) return "";
        return input.replaceAll("[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F\\x7F]", "").trim();
    }

    private static String toJson(Object obj) {
        try {
            return MAPPER.writeValueAsString(obj);
        } catch (JsonProcessingException e) {
            return "[]";
        }
    }

    private record ExistingQuestionDto(String questionText) {}
}
```

---

## 5. Streaming Implementation (Cover Letter SSE)

Cover letter generation streams the `body` field token-by-token using Server-Sent Events. This allows the frontend to render the letter in the TipTap editor as it arrives, giving immediate visual feedback during what is typically a 5-10 second generation.

### 5.1 Why Stream Only the Body Field

The Claude response is a JSON object. Claude generates it sequentially, so the `body` field (the longest field at ~300 words) arrives early in the stream while other fields (`subject`, `highlightedSkillMatches`, `suggestedTweaks`) arrive at the end.

The streaming strategy:

1. Open an SSE connection to the backend.
2. Stream raw tokens and use a lightweight state machine to detect when the `body` field value is being emitted.
3. Forward each token inside `body` as an SSE `data:` event named `token`.
4. After Claude's stream ends, parse the completed JSON for the remaining fields and send them as a single `summary` SSE event.
5. Close the SSE stream.

### 5.2 Spring Boot SSE Endpoint

```java
// com/interviewprep/controller/CoverLetterController.java

@RestController
@RequestMapping("/api/ai/cover-letter")
public class CoverLetterController {

    private final CoverLetterService coverLetterService;

    public CoverLetterController(CoverLetterService coverLetterService) {
        this.coverLetterService = coverLetterService;
    }

    /**
     * Streaming endpoint — produces text/event-stream.
     * Frontend connects via EventSource or fetch with ReadableStream.
     */
    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamCoverLetter(
            @RequestParam Long applicationId,
            @RequestParam(defaultValue = "Professional") String tone,
            @RequestParam(defaultValue = "false") boolean forceFresh,
            @AuthenticationPrincipal UserPrincipal userPrincipal
    ) {
        SseEmitter emitter = new SseEmitter(120_000L); // 2-minute timeout
        coverLetterService.streamAsync(
                applicationId, tone, forceFresh, userPrincipal.getUserId(), emitter);
        return emitter;
    }
}
```

### 5.3 ClaudeClient Streaming Variant

```java
// Addition to ClaudeClient.java

/**
 * Calls Claude with stream=true and returns an InputStream of the raw SSE bytes.
 * The caller is responsible for closing the stream.
 */
public InputStream streamComplete(
        String systemPrompt,
        String userPrompt,
        int maxTokens,
        String featureTag
) {
    // ClaudeStreamRequest extends ClaudeRequest with an additional "stream": true field
    var requestBody = Map.of(
            "model",      defaultModel,
            "max_tokens", maxTokens,
            "system",     systemPrompt,
            "messages",   List.of(Map.of("role", "user", "content", userPrompt)),
            "stream",     true
    );

    return restClient.post()
            .uri(MESSAGES_PATH)
            .body(requestBody)
            .retrieve()
            .onStatus(
                    HttpStatusCode::isError,
                    (req, res) -> {
                        throw new AppException(
                                "Claude stream error: " + res.getStatusCode(),
                                HttpStatus.valueOf(res.getStatusCode().value())
                        );
                    }
            )
            .body(InputStream.class);
}
```

### 5.4 CoverLetterService — Streaming Logic

```java
// com/interviewprep/service/CoverLetterService.java (streaming method)

@Async
public void streamAsync(
        Long applicationId,
        String tone,
        boolean forceFresh,
        Long userId,
        SseEmitter emitter
) {
    try {
        // 1. Check cache unless forceFresh
        String cacheKey = "cover_letter:" + DigestUtils.sha256Hex(
                applicationId + "|" + tone.toLowerCase());
        if (!forceFresh) {
            String cached = cacheService.get(cacheKey);
            if (cached != null) {
                replayCachedBody(cached, emitter);
                return;
            }
        }

        // 2. Load context from DB
        JobApplication application = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new AppException("Application not found", HttpStatus.NOT_FOUND));
        ApplicantProfile profile = profileRepository.findByUserId(userId)
                .orElseThrow(() -> new AppException("Profile not found", HttpStatus.NOT_FOUND));

        // 3. Build prompts
        String systemPrompt = CoverLetterPrompts.SYSTEM_PROMPT;
        String userPrompt   = ClaudePromptBuilder.buildCoverLetterPrompt(
                                  profile, application, application.getCompanyNotes(), tone);

        // 4. Open Claude stream and accumulate full response
        StringBuilder fullResponseBuffer = new StringBuilder();

        try (InputStream claudeStream = claudeClient.streamComplete(
                systemPrompt, userPrompt, 1500, "COVER_LETTER")) {

            streamBodyTokens(claudeStream, fullResponseBuffer, emitter);
        }

        // 5. Parse complete JSON for non-streamed fields
        String fullJson = fullResponseBuffer.toString();
        CoverLetterResult result = objectMapper.readValue(fullJson, CoverLetterResult.class);

        // 6. Send summary event with remaining fields
        String summaryJson = objectMapper.writeValueAsString(new CoverLetterSummary(
                result.subject(),
                result.wordCount(),
                result.highlightedSkillMatches(),
                result.suggestedTweaks()
        ));
        emitter.send(SseEmitter.event().name("summary").data(summaryJson));

        // 7. Cache the full JSON result
        cacheService.set(cacheKey, fullJson, Duration.ofHours(48));

        emitter.complete();

    } catch (Exception e) {
        log.error("[CoverLetter] Stream failed for applicationId={}", applicationId, e);
        try {
            emitter.send(SseEmitter.event().name("error").data(e.getMessage()));
        } catch (IOException ignored) {}
        emitter.completeWithError(e);
    }
}

/**
 * Reads Anthropic's SSE stream line by line.
 * Lines have the format: "data: {json}" or blank separator lines.
 *
 * For each "content_block_delta" event:
 *   - Appends the delta text to fullResponseBuffer
 *   - Forwards the token as an SSE "token" event once the "body" JSON field has started
 *
 * Uses a simple state machine to detect entry into and exit from the "body" field value.
 * The JSON Claude emits is deterministic in field order because the system prompt specifies
 * the exact schema — "subject" comes before "body", so we can use field-name detection.
 */
private void streamBodyTokens(
        InputStream claudeStream,
        StringBuilder fullResponseBuffer,
        SseEmitter emitter
) throws IOException {
    BufferedReader reader = new BufferedReader(
            new InputStreamReader(claudeStream, StandardCharsets.UTF_8));
    boolean insideBodyField = false;
    String line;

    while ((line = reader.readLine()) != null) {
        if (!line.startsWith("data: ")) continue;
        String jsonData = line.substring(6).trim();
        if ("[DONE]".equals(jsonData)) break;

        try {
            JsonNode event = objectMapper.readTree(jsonData);
            String eventType = event.path("type").asText();

            if ("content_block_delta".equals(eventType)) {
                String token = event.path("delta").path("text").asText("");
                if (token.isEmpty()) continue;

                fullResponseBuffer.append(token);
                String accumulated = fullResponseBuffer.toString();

                // Detect entry into "body" field value
                if (!insideBodyField && accumulated.contains("\"body\":\"")) {
                    insideBodyField = true;
                }

                if (insideBodyField) {
                    // Detect exit: a new top-level key is starting after "body"
                    if (token.contains("\"wordCount\"") ||
                        token.contains("\"subject\"") ||
                        token.contains("\"highlightedSkillMatches\"") ||
                        token.contains("\"suggestedTweaks\"")) {
                        insideBodyField = false;
                    } else {
                        emitter.send(SseEmitter.event().name("token").data(token));
                    }
                }
            }
        } catch (JsonProcessingException e) {
            log.debug("[CoverLetter] Skipping malformed SSE chunk: {}", jsonData);
        }
    }
}
```

### 5.5 Frontend EventSource Consumer (TypeScript)

```typescript
// lib/ai/useCoverLetterStream.ts

import { useRef, useCallback } from "react";
import type { Editor } from "@tiptap/react";

export interface CoverLetterSummary {
  subject: string;
  wordCount: number;
  highlightedSkillMatches: string[];
  suggestedTweaks: string[];
}

interface UseCoverLetterStreamOptions {
  editor: Editor | null;
  onSummary: (summary: CoverLetterSummary) => void;
  onError: (message: string) => void;
  onComplete: () => void;
}

export function useCoverLetterStream({
  editor,
  onSummary,
  onError,
  onComplete,
}: UseCoverLetterStreamOptions) {
  const eventSourceRef = useRef<EventSource | null>(null);

  const startStream = useCallback(
    (applicationId: number, tone: string, forceFresh = false) => {
      // Clear editor content before streaming begins
      editor?.commands.clearContent();

      // Route through the Next.js proxy — never call the backend directly from the browser
      const proxyUrl =
        `/api/proxy/ai/cover-letter/stream` +
        `?applicationId=${applicationId}` +
        `&tone=${encodeURIComponent(tone)}` +
        `&forceFresh=${forceFresh}`;

      const es = new EventSource(proxyUrl);
      eventSourceRef.current = es;

      es.addEventListener("token", (event: MessageEvent) => {
        // Append each arriving token into the TipTap editor
        if (editor) {
          editor.commands.insertContent(event.data);
        }
      });

      es.addEventListener("summary", (event: MessageEvent) => {
        try {
          const summary: CoverLetterSummary = JSON.parse(event.data);
          onSummary(summary);
        } catch {
          onError("Failed to parse cover letter summary.");
        }
      });

      es.addEventListener("error", (event: MessageEvent) => {
        onError(event.data ?? "Streaming error occurred.");
        es.close();
      });

      // EventSource closes the connection after the stream ends
      es.onerror = () => {
        if (es.readyState === EventSource.CLOSED) {
          onComplete();
        }
        es.close();
      };
    },
    [editor, onSummary, onError, onComplete]
  );

  const cancel = useCallback(() => {
    eventSourceRef.current?.close();
    eventSourceRef.current = null;
  }, []);

  return { startStream, cancel };
}
```

### 5.6 Next.js API Proxy Route

```typescript
// app/api/proxy/ai/cover-letter/stream/route.ts

import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/authOptions";

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.accessToken) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const backendUrl =
    `${process.env.BACKEND_URL}/api/ai/cover-letter/stream?` +
    searchParams.toString();

  // Forward request to Java backend, attaching the session JWT
  const backendResponse = await fetch(backendUrl, {
    headers: {
      Authorization: `Bearer ${session.accessToken}`,
      Accept: "text/event-stream",
    },
  });

  if (!backendResponse.ok) {
    return new Response("Backend error", { status: backendResponse.status });
  }

  // Pass the SSE stream through transparently
  return new Response(backendResponse.body, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
    },
  });
}
```

---

## 6. Token Budget and Cost Controls

Pricing reference: Claude Sonnet 4.5 — **$3.00 / million input tokens**, **$15.00 / million output tokens** (verify current pricing at console.anthropic.com before launch).

| Feature | Input Tokens (est.) | Output Tokens (est.) | Total Tokens | Cost / Call (Sonnet) | Caching | Rate Limit |
|---|---|---|---|---|---|---|
| Question Generation | ~900 | ~500 | ~1,400 | ~$0.0047 | Redis 7d (SHA256 key) | None |
| Cover Letter | ~1,100 | ~700 | ~1,800 | ~$0.0138 | Redis 48h (bust w/ forceFresh) | None |
| Resume Tuning | ~2,000 | ~1,500 | ~3,500 | ~$0.0285 | Redis 24h | None |
| Answer Grading | ~700 | ~400 | ~1,100 | ~$0.0081 | None (intentional) | 30/hour/user |

**Notes on estimates:**

- Input token counts include the system prompt and the full assembled user prompt.
- Output token counts are typical for an average request; complex resumes or long answers may run higher.
- Resume tuning has the highest cost because the `changesLog` array can be extensive for heavily modified resumes.
- Token counts use a rough approximation of 1 token ≈ 0.75 words.
- A user who generates 5 question sets, 10 cover letters, 3 resume tunes, and 50 grading sessions spends roughly $1.20 in Claude costs for a full job search cycle.

### 6.1 Usage Logging Table

```sql
CREATE TABLE claude_usage_log (
    id            BIGSERIAL    PRIMARY KEY,
    feature_tag   VARCHAR(50)  NOT NULL,  -- 'QUESTION_GEN', 'COVER_LETTER', 'RESUME_TUNE', 'GRADING'
    user_id       BIGINT       REFERENCES users(id),
    input_tokens  INT          NOT NULL,
    output_tokens INT          NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_usage_log_feature_date ON claude_usage_log (feature_tag, created_at);
CREATE INDEX idx_usage_log_user_date    ON claude_usage_log (user_id, created_at);
```

Query to check daily cost by feature:

```sql
SELECT
    feature_tag,
    COUNT(*)                                                       AS calls,
    SUM(input_tokens)                                              AS total_input,
    SUM(output_tokens)                                             AS total_output,
    ROUND(
        (SUM(input_tokens)  / 1000000.0 * 3.00 +
         SUM(output_tokens) / 1000000.0 * 15.00)::numeric, 4
    )                                                              AS estimated_cost_usd
FROM claude_usage_log
WHERE created_at >= CURRENT_DATE
GROUP BY feature_tag
ORDER BY estimated_cost_usd DESC;
```

---

## 7. Input Truncation Rules

All truncation is applied **server-side in `ClaudePromptBuilder`** before prompt assembly. The frontend enforces soft limits via textarea `maxLength` attributes and word counters, but backend enforcement is the authoritative gate.

### 7.1 Job Description Text

- **Limit:** 800 words
- **Method:** `truncateToWords(jdText, 800)` — splits on whitespace, takes first 800 tokens, appends `[truncated]`
- **Rationale:** 800 words is sufficient to capture requirements, qualifications, and key responsibilities. Beyond this, job descriptions typically contain boilerplate (EEO statements, benefits descriptions) that adds token cost without improving prompt quality.

### 7.2 Resume Text

- **Limit:** 1500 words
- **Truncation heuristic:** Before applying the word-count cap, `ResumeTextTrimmer` performs a structural trim:
  1. Scan for section headers by looking for all-caps or title-case lines followed by content blocks.
  2. Identify experience-section blocks (lines containing company names, dates, or job titles).
  3. Keep only the three most recent experience sections (by order in document — most recent is assumed to appear first in a standard reverse-chronological resume).
  4. Always retain `EDUCATION`, `SKILLS`, `CERTIFICATIONS`, `SUMMARY`, and `PROFESSIONAL SUMMARY` sections.
  5. Discard experience sections beyond the three most recent.
  6. Apply the 1500-word cap as a final safety net after the structural trim.

```java
// com/interviewprep/service/ResumeTextTrimmer.java (sketch)

public static String trimToRecentRoles(String fullResumeText) {
    // 1. Split text into sections using blank-line-separated blocks
    // 2. Classify each section: EXPERIENCE, EDUCATION, SKILLS, OTHER
    // 3. From EXPERIENCE sections, keep the first 3 (most recent in reverse-chron layout)
    // 4. Retain all non-EXPERIENCE sections
    // 5. Reassemble in original order
    // 6. Apply word-count cap
    String structurallyTrimmed = reassembleSections(keptSections);
    return truncateToWords(structurallyTrimmed, RESUME_MAX_WORDS);
}
```

### 7.3 Answer Text

- **Limit:** 600 words
- **Frontend enforcement:** TipTap editor configured with a word count extension; the submit button is disabled when the answer exceeds 600 words.
- **Backend enforcement:** `truncateToWords(answerText, 600)` in `buildAnswerGradingPrompt`.
- **Rationale:** Answers beyond 600 words rarely score higher and waste tokens. Strong senior-level answers are typically 200-400 words.

### 7.4 Existing Questions List

- **Limit:** 20 questions passed to the generation prompt
- **Selection:** The 20 most recently created questions for the same `(company, roleTitle, stage, seniorityLevel)` tuple, ordered by `created_at DESC`.
- **Format:** JSON array of `{ "questionText": "..." }` objects only — `answerText` is excluded to save input tokens.

### 7.5 Career Summary

- **Limit:** 150 words
- **Applied in:** Cover letter prompt only
- **Frontend enforcement:** Textarea with a live word counter in the applicant profile settings page.

### 7.6 Additional Notes and Company Notes Fields

| Field | Feature | Limit |
|---|---|---|
| Company notes | Cover letter | 200 words |
| Additional notes | Resume tuning | 300 words |

---

## 8. File Parsing for Resume

File parsing is entirely separate from Claude. Resumes are parsed once at upload time and the extracted `parsedContent` is persisted to the database. Claude features read from `resume.parsedContent` — the raw file is never re-parsed on each AI call.

### 8.1 Supported Formats

| Format | Library | Maven Dependency |
|---|---|---|
| PDF | Apache PDFBox 3.0.2 | `org.apache.pdfbox:pdfbox:3.0.2` |
| DOCX | Apache POI 5.2.5 | `org.apache.poi:poi-ooxml:5.2.5` |

### 8.2 PDF Parsing

```java
// com/interviewprep/service/ResumeParserService.java

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;

public String parsePdf(InputStream pdfStream) throws IOException {
    try (PDDocument document = PDDocument.load(pdfStream)) {
        PDFTextStripper stripper = new PDFTextStripper();
        stripper.setSortByPosition(true); // critical for two-column resume layouts
        String text = stripper.getText(document);
        return normalizeWhitespace(text);
    }
}
```

`setSortByPosition(true)` is required. Without it, PDFBox extracts text in content-stream order rather than reading order, which produces garbled output for any resume with a two-column or table-based layout.

### 8.3 DOCX Parsing

```java
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.usermodel.XWPFParagraph;
import org.apache.poi.xwpf.usermodel.XWPFTable;
import org.apache.poi.xwpf.usermodel.XWPFTableRow;
import org.apache.poi.xwpf.usermodel.XWPFTableCell;

public String parseDocx(InputStream docxStream) throws IOException {
    try (XWPFDocument document = new XWPFDocument(docxStream)) {
        StringBuilder sb = new StringBuilder();

        // Iterate body elements in document order (paragraphs and tables may interleave)
        for (var element : document.getBodyElements()) {
            if (element instanceof XWPFParagraph para) {
                String text = para.getText().trim();
                if (!text.isEmpty()) {
                    sb.append(text).append("\n");
                }
            } else if (element instanceof XWPFTable table) {
                // Tables appear in skills and education sections of many resume templates
                for (XWPFTableRow row : table.getRows()) {
                    for (XWPFTableCell cell : row.getTableCells()) {
                        String cellText = cell.getText().trim();
                        if (!cellText.isEmpty()) {
                            sb.append(cellText).append("  ");
                        }
                    }
                    sb.append("\n");
                }
            }
        }

        return normalizeWhitespace(sb.toString());
    }
}
```

### 8.4 Dispatcher and Quality Validation

```java
public ResumeParseResult parseResume(MultipartFile file) {
    String filename = (file.getOriginalFilename() == null)
            ? "" : file.getOriginalFilename().toLowerCase();
    String extractedText;

    try {
        if (filename.endsWith(".pdf")) {
            extractedText = parsePdf(file.getInputStream());
        } else if (filename.endsWith(".docx")) {
            extractedText = parseDocx(file.getInputStream());
        } else {
            return ResumeParseResult.unsupportedFormat(filename);
        }
    } catch (IOException e) {
        log.error("Failed to parse resume: {}", filename, e);
        return ResumeParseResult.parseError(e.getMessage());
    }

    // Flag suspiciously short extractions — likely an image-based PDF
    if (extractedText.length() < 200) {
        log.warn("Short resume extraction: {} chars from {}", extractedText.length(), filename);
        return ResumeParseResult.of(
            extractedText,
            "warning",
            "Extracted text is very short (" + extractedText.length() + " characters). " +
            "The file may be image-based or have a layout that prevents text extraction. " +
            "Consider uploading a text-based PDF or DOCX, or paste your resume text directly."
        );
    }

    return ResumeParseResult.of(extractedText, "ok", null);
}

private String normalizeWhitespace(String text) {
    return text
        .replaceAll("\\r\\n", "\n")     // normalize line endings
        .replaceAll("[ \\t]{2,}", " ")  // collapse repeated spaces and tabs
        .replaceAll("\n{3,}", "\n\n")   // collapse excessive blank lines
        .trim();
}
```

### 8.5 ResumeParseResult

```java
// com/interviewprep/service/ResumeParseResult.java

public record ResumeParseResult(
    String extractedText,
    String status,   // "ok" | "warning" | "error" | "unsupported"
    String meta      // human-readable message returned in API response; null when status is "ok"
) {
    public static ResumeParseResult of(String text, String status, String meta) {
        return new ResumeParseResult(text, status == null ? "ok" : status, meta);
    }

    public static ResumeParseResult unsupportedFormat(String filename) {
        return new ResumeParseResult("", "unsupported",
            "Unsupported file format: " + filename + ". Please upload a PDF or DOCX file.");
    }

    public static ResumeParseResult parseError(String message) {
        return new ResumeParseResult("", "error",
            "Failed to extract text from resume: " + message);
    }
}
```

### 8.6 Database Storage

Parsed content is stored on the `resume` row so every subsequent Claude call reads from the database and never re-parses the file:

```sql
ALTER TABLE resume
    ADD COLUMN IF NOT EXISTS parsed_content  TEXT,
    ADD COLUMN IF NOT EXISTS parse_status    VARCHAR(20) DEFAULT 'pending',
    ADD COLUMN IF NOT EXISTS parse_meta      TEXT,
    ADD COLUMN IF NOT EXISTS parsed_at       TIMESTAMPTZ;
```

Upload flow:

1. Store the raw file in object storage (S3 or local filesystem for dev).
2. Parse synchronously — resumes are small files; parsing takes under 500ms in all tested cases.
3. Persist `parsedContent`, `parseStatus`, `parseMeta`, and `parsedAt` to the `resume` row.
4. Return `parseStatus` and `parseMeta` in the upload API response so the frontend can display a warning banner if extraction quality is low.

The `parseMeta` field is shown to the user verbatim when `parseStatus` is `"warning"` — write it in plain language.

---

*End of document. See `03-database-schema.md` for the full schema including `claude_usage_log`, `resume`, and related tables.*
