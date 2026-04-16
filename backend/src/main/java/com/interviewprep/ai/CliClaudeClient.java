package com.interviewprep.ai;

import com.interviewprep.common.config.ClaudeApiConfig;
import com.interviewprep.common.exception.AppException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Primary;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.TimeUnit;

/**
 * Claude CLI client for local development without an API key.
 * Shells out to the {@code claude --print} CLI binary, piping
 * the combined system + user prompt via stdin.
 * <p>
 * Activated by the "mock" Spring profile (replaces the former
 * hardcoded MockClaudeClient).
 * </p>
 */
@Component
@Primary
@Profile("mock")
public class CliClaudeClient extends ClaudeClient {

    private static final Logger log = LoggerFactory.getLogger(CliClaudeClient.class);
    private static final String CLAUDE_BIN = "/Users/I589682/.local/bin/claude";
    private static final int TIMEOUT_SECONDS = 120;

    public CliClaudeClient(org.springframework.web.client.RestClient claudeRestClient,
                           ClaudeApiConfig config) {
        super(claudeRestClient, config);
    }

    @Override
    public String complete(String systemPrompt, String userPrompt, String featureTag) {
        log.info("[CLI] Calling Claude CLI for feature '{}'", featureTag);

        // Combine prompts — system prompt sets context, user prompt is the actual request
        String fullPrompt = systemPrompt + "\n\n" + userPrompt;

        try {
            ProcessBuilder pb = new ProcessBuilder(CLAUDE_BIN, "--print");
            pb.redirectErrorStream(false);
            Process process = pb.start();

            // Write prompt to stdin
            try (OutputStream stdin = process.getOutputStream();
                 Writer writer = new OutputStreamWriter(stdin, StandardCharsets.UTF_8)) {
                writer.write(fullPrompt);
                writer.flush();
            }

            // Read stdout
            String output;
            try (InputStream stdout = process.getInputStream()) {
                output = new String(stdout.readAllBytes(), StandardCharsets.UTF_8).strip();
            }

            // Read stderr for logging
            String stderr;
            try (InputStream errStream = process.getErrorStream()) {
                stderr = new String(errStream.readAllBytes(), StandardCharsets.UTF_8).strip();
            }

            boolean finished = process.waitFor(TIMEOUT_SECONDS, TimeUnit.SECONDS);
            if (!finished) {
                process.destroyForcibly();
                throw new AppException(HttpStatus.GATEWAY_TIMEOUT, "CLI_TIMEOUT",
                    "Claude CLI timed out after " + TIMEOUT_SECONDS + " seconds");
            }

            int exitCode = process.exitValue();
            if (exitCode != 0) {
                log.error("[CLI] Claude CLI exited with code {} — stderr: {}", exitCode, stderr);
                throw new AppException(HttpStatus.BAD_GATEWAY, "CLI_ERROR",
                    "Claude CLI failed with exit code " + exitCode);
            }

            if (output.isBlank()) {
                log.warn("[CLI] Claude CLI returned blank output for feature '{}'", featureTag);
                throw new AppException(HttpStatus.BAD_GATEWAY, "CLI_EMPTY",
                    "Claude CLI returned empty response");
            }

            log.info("[CLI] Claude CLI responded ({} chars) for feature '{}'", output.length(), featureTag);
            return output;

        } catch (AppException e) {
            throw e;
        } catch (IOException | InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new AppException(HttpStatus.INTERNAL_SERVER_ERROR, "CLI_IO_ERROR",
                "Failed to invoke Claude CLI: " + e.getMessage());
        }
    }
}
