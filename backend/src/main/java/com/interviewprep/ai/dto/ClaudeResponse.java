package com.interviewprep.ai.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public record ClaudeResponse(
    String id,
    List<Content> content,
    @JsonProperty("stop_reason") String stopReason,
    Usage usage
) {
    public record Content(String type, String text) {}
    public record Usage(
        @JsonProperty("input_tokens") int inputTokens,
        @JsonProperty("output_tokens") int outputTokens
    ) {}

    public String firstText() {
        if (content == null) return "";
        return content.stream()
            .filter(c -> "text".equals(c.type()))
            .findFirst()
            .map(Content::text)
            .orElse("");
    }

    public int totalTokens() {
        return usage == null ? 0 : usage.inputTokens() + usage.outputTokens();
    }
}
