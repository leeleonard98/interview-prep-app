package com.interviewprep.user;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

/**
 * DTO for reading and updating user profile settings.
 * {@code topSkills} is stored as a comma-separated string in the database
 * but exposed as a list in the API.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserProfileDto {

    private String name;
    private String currentRole;
    private List<String> topSkills;
    private String careerSummary;
    private String defaultTone;
}
