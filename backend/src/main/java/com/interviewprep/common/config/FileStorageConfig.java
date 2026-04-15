package com.interviewprep.common.config;

import jakarta.annotation.PostConstruct;
import lombok.Getter;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;



@Slf4j
@Getter
@Setter
@Configuration
@ConfigurationProperties(prefix = "app.storage")
public class FileStorageConfig {

    private String basePath;
    private List<String> allowedExtensions = List.of("pdf", "docx");

    @PostConstruct
    public void init() {
        try {
            Path storagePath = Path.of(basePath);
            if (!Files.exists(storagePath)) {
                Files.createDirectories(storagePath);
                log.info("Created file storage directory: {}", storagePath.toAbsolutePath());
            }
        } catch (IOException e) {
            throw new IllegalStateException("Failed to create file storage directory at: " + basePath, e);
        }
    }
}
