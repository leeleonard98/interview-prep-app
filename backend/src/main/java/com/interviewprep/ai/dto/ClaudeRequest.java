package com.interviewprep.ai.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public record ClaudeRequest(
    String model,
    @JsonProperty("max_tokens") int maxTokens,
    String system,
    List<Message> messages
) {
    public record Message(String role, String content) {}

    public static ClaudeRequest singleTurn(String model, int maxTokens,
                                            String systemPrompt, String userPrompt) {
        return new ClaudeRequest(model, maxTokens, systemPrompt,
            List.of(new Message("user", userPrompt)));
    }
}
