package com.interviewprep.ai;

import com.interviewprep.ai.dto.ClaudeRequest;
import com.interviewprep.ai.dto.ClaudeResponse;
import com.interviewprep.common.config.ClaudeApiConfig;
import com.interviewprep.common.exception.AppException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class ClaudeClient {

    private static final Logger log = LoggerFactory.getLogger(ClaudeClient.class);
    private static final String MESSAGES_PATH = "/v1/messages";

    private final RestClient restClient;
    private final ClaudeApiConfig config;

    public ClaudeClient(RestClient claudeRestClient, ClaudeApiConfig config) {
        this.restClient = claudeRestClient;
        this.config = config;
    }

    public String complete(String systemPrompt, String userPrompt,
                           String featureTag) {
        int maxTokens = config.getMaxTokensFor(featureTag);
        ClaudeRequest request = ClaudeRequest.singleTurn(
            config.getModel(), maxTokens, systemPrompt, userPrompt);

        log.debug("Claude request [{}]: ~{} chars prompt", featureTag, userPrompt.length());

        ClaudeResponse response = restClient.post()
            .uri(MESSAGES_PATH)
            .body(request)
            .retrieve()
            .onStatus(HttpStatusCode::is4xxClientError, (req, res) -> {
                throw new AppException(
                    HttpStatus.BAD_GATEWAY,
                    "CLAUDE_CLIENT_ERROR",
                    "Claude API client error: " + res.getStatusCode()
                );
            })
            .onStatus(HttpStatusCode::is5xxServerError, (req, res) -> {
                throw new AppException(
                    HttpStatus.BAD_GATEWAY,
                    "CLAUDE_SERVER_ERROR",
                    "Claude API server error: " + res.getStatusCode()
                );
            })
            .body(ClaudeResponse.class);

        if (response == null) {
            throw new AppException(HttpStatus.BAD_GATEWAY, "CLAUDE_EMPTY_RESPONSE",
                "Claude returned an empty response");
        }

        log.debug("Claude response [{}]: {} tokens", featureTag, response.totalTokens());

        String text = response.firstText();
        if (text == null || text.isBlank()) {
            if ("max_tokens".equals(response.stopReason())) {
                log.warn("Claude response truncated by max_tokens for feature [{}]", featureTag);
            }
            throw new AppException(HttpStatus.BAD_GATEWAY, "CLAUDE_EMPTY_CONTENT",
                "Claude returned empty content");
        }
        return text;
    }
}
