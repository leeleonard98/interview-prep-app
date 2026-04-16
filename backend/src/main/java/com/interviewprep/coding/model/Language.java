package com.interviewprep.coding.model;

public enum Language {
    javascript,
    python,
    typescript,
    java;

    public boolean isExecutable() {
        return this == javascript || this == python || this == typescript;
    }
}
