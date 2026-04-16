package com.interviewprep.coding.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Getter
@Setter
@Configuration
@ConfigurationProperties(prefix = "app.code-execution")
public class CodeExecutionConfig {
    private int timeoutSeconds = 5;
    private int maxOutputBytes = 65536;
}
