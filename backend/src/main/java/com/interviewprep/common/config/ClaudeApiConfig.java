package com.interviewprep.common.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.MediaType;
import org.springframework.web.client.RestClient;

import java.util.HashMap;
import java.util.Map;

@Getter
@Setter
@Configuration
@ConfigurationProperties(prefix = "claude.api")
public class ClaudeApiConfig {

    private String key;
    private String baseUrl;
    private String model;
    private Map<String, Integer> maxTokens = new HashMap<>();

    @Bean
    public RestClient claudeRestClient() {
        return RestClient.builder()
                .baseUrl(baseUrl)
                .defaultHeader("x-api-key", key)
                .defaultHeader("anthropic-version", "2023-06-01")
                .defaultHeader("Content-Type", MediaType.APPLICATION_JSON_VALUE)
                .build();
    }

    /**
     * Returns the configured max tokens for a given feature.
     * Falls back to 1000 if the feature is not configured.
     *
     * @param feature the feature key (e.g., "question-generation", "cover-letter")
     * @return max tokens for the feature
     */
    public int getMaxTokensFor(String feature) {
        return maxTokens.getOrDefault(feature, 1000);
    }

    @Override
    public String toString() {
        return "ClaudeApiConfig{key='***', baseUrl='" + baseUrl + "', model='" + model + "'}";
    }
}
