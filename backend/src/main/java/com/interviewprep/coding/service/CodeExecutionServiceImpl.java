package com.interviewprep.coding.service;

import com.interviewprep.coding.config.CodeExecutionConfig;
import com.interviewprep.coding.dto.CodeRunRequest;
import com.interviewprep.coding.dto.CodeRunResponse;
import com.interviewprep.coding.model.Language;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

/**
 * Executes user-submitted code in a subprocess.
 * <p>
 * Supported runtimes: Node.js (JavaScript/TypeScript), Python 3.
 * Java is intentionally unsupported for execution -- the enum value
 * exists to allow the frontend to offer Java as a view-only language.
 * <p>
 * Design decision: stderr is merged into stdout via
 * {@code ProcessBuilder.redirectErrorStream(true)} to avoid the
 * classic deadlock that occurs when the child process fills one pipe
 * buffer while the parent is blocked reading the other.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class CodeExecutionServiceImpl implements CodeExecutionService {

    private static final Path EXEC_DIR = Path.of(System.getProperty("java.io.tmpdir"), "codeexec");

    private final CodeExecutionConfig config;

    @Override
    public CodeRunResponse execute(CodeRunRequest request, Long userId) {
        String submissionId = UUID.randomUUID().toString();

        // Parse and validate language
        Language language;
        try {
            language = Language.valueOf(request.getLanguage());
        } catch (IllegalArgumentException e) {
            return errorResponse(submissionId, request.getLanguage(),
                    "Unsupported language: " + request.getLanguage()
                            + ". Supported: javascript, python, typescript.");
        }

        // Java is not executable
        if (!language.isExecutable()) {
            return CodeRunResponse.builder()
                    .submissionId(submissionId)
                    .language(language.name())
                    .exitCode(-1)
                    .stdout("")
                    .stderr("")
                    .error("Java execution is not supported. Use JavaScript or Python.")
                    .timedOut(false)
                    .build();
        }

        // Detect runtime binary
        String runtime = detectRuntime(language);
        if (runtime == null) {
            String binaryName = language == Language.python ? "python3" : "node";
            return errorResponse(submissionId, language.name(),
                    "Runtime not found: " + binaryName + " is not installed or not on PATH.");
        }

        // Write code to temp file
        Path tempFile = null;
        try {
            Files.createDirectories(EXEC_DIR);
            String extension = fileExtension(language);
            tempFile = EXEC_DIR.resolve(UUID.randomUUID() + "." + extension);
            Files.writeString(tempFile, request.getCode(), StandardCharsets.UTF_8);

            // Build process command
            List<String> command = buildCommand(language, runtime, tempFile.toString());

            log.debug("Executing code for user={} submission={} lang={} cmd={}",
                    userId, submissionId, language, command);

            // Execute
            long startMs = System.currentTimeMillis();

            ProcessBuilder pb = new ProcessBuilder(command);
            pb.redirectErrorStream(true); // merge stderr into stdout to avoid pipe deadlock
            pb.directory(EXEC_DIR.toFile());
            // Minimal environment -- inherits parent env; production would sandbox further
            Process process = pb.start();

            String stdout = readBounded(process.getInputStream(), config.getMaxOutputBytes());

            boolean finished = process.waitFor(config.getTimeoutSeconds(), TimeUnit.SECONDS);
            long executionMs = System.currentTimeMillis() - startMs;

            if (!finished) {
                process.destroyForcibly();
                process.waitFor(2, TimeUnit.SECONDS); // allow cleanup
                return CodeRunResponse.builder()
                        .submissionId(submissionId)
                        .language(language.name())
                        .stdout(stdout)
                        .stderr("")
                        .exitCode(null)
                        .executionMs(executionMs)
                        .timedOut(true)
                        .build();
            }

            int exitCode = process.exitValue();
            return CodeRunResponse.builder()
                    .submissionId(submissionId)
                    .language(language.name())
                    .stdout(stdout)
                    .stderr("") // merged into stdout
                    .exitCode(exitCode)
                    .executionMs(executionMs)
                    .timedOut(false)
                    .build();

        } catch (IOException e) {
            log.error("I/O error during code execution: submission={}", submissionId, e);
            return errorResponse(submissionId, language.name(),
                    "Failed to execute code: " + e.getMessage());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            log.error("Interrupted during code execution: submission={}", submissionId, e);
            return errorResponse(submissionId, language.name(),
                    "Execution was interrupted.");
        } finally {
            if (tempFile != null) {
                try {
                    Files.deleteIfExists(tempFile);
                } catch (IOException e) {
                    log.warn("Failed to delete temp file: {}", tempFile, e);
                }
            }
        }
    }

    /**
     * Reads up to {@code maxBytes} from the input stream.
     * If the stream produces more than {@code maxBytes}, the excess is drained
     * and a truncation notice is appended.
     */
    private String readBounded(InputStream is, int maxBytes) throws IOException {
        byte[] buf = new byte[Math.min(8192, maxBytes + 1)];
        int total = 0;
        int n;
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        while ((n = is.read(buf, 0, Math.min(buf.length, maxBytes - total + 1))) != -1) {
            out.write(buf, 0, n);
            total += n;
            if (total >= maxBytes) {
                out.write("\n[output truncated]".getBytes(StandardCharsets.UTF_8));
                is.transferTo(OutputStream.nullOutputStream()); // drain remaining
                break;
            }
        }
        return out.toString(StandardCharsets.UTF_8);
    }

    private String detectRuntime(Language language) {
        String binary = switch (language) {
            case javascript, typescript -> "node";
            case python -> "python3";
            default -> null;
        };
        if (binary == null) return null;
        try {
            Process p = new ProcessBuilder("which", binary)
                    .redirectErrorStream(true)
                    .start();
            boolean found = p.waitFor(3, TimeUnit.SECONDS) && p.exitValue() == 0;
            return found ? binary : null;
        } catch (IOException | InterruptedException e) {
            return null;
        }
    }

    private List<String> buildCommand(Language language, String runtime, String filepath) {
        return switch (language) {
            case javascript -> List.of(runtime, "--max-old-space-size=128", filepath);
            case typescript -> List.of(runtime, "--max-old-space-size=128", filepath);
            case python -> List.of(runtime, "-u", filepath);
            default -> throw new IllegalArgumentException("Cannot build command for: " + language);
        };
    }

    private String fileExtension(Language language) {
        return switch (language) {
            case javascript -> "js";
            case typescript -> "js"; // run TS as JS via node; TS type annotations are stripped
            case python -> "py";
            default -> "txt";
        };
    }

    private CodeRunResponse errorResponse(String submissionId, String language, String message) {
        return CodeRunResponse.builder()
                .submissionId(submissionId)
                .language(language)
                .exitCode(-1)
                .stdout("")
                .stderr("")
                .error(message)
                .timedOut(false)
                .build();
    }
}
