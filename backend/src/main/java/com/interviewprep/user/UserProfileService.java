package com.interviewprep.user;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserProfileService {

    private final UserProfileRepository userProfileRepository;

    @Transactional
    public UserProfileDto getProfile(Long userId) {
        UserProfile profile = userProfileRepository.findByUserId(userId)
                .orElseGet(() -> userProfileRepository.save(
                        UserProfile.builder().userId(userId).defaultTone("PROFESSIONAL").build()
                ));
        return toDto(profile);
    }

    @Transactional
    public UserProfileDto updateProfile(Long userId, UserProfileDto dto) {
        UserProfile profile = userProfileRepository.findByUserId(userId)
                .orElseGet(() -> userProfileRepository.save(
                        UserProfile.builder().userId(userId).defaultTone("PROFESSIONAL").build()
                ));

        if (dto.getName() != null) {
            profile.setName(dto.getName());
        }
        if (dto.getCurrentRole() != null) {
            profile.setCurrentRole(dto.getCurrentRole());
        }
        if (dto.getTopSkills() != null) {
            profile.setTopSkills(String.join(",", dto.getTopSkills()));
        }
        if (dto.getCareerSummary() != null) {
            profile.setCareerSummary(dto.getCareerSummary());
        }
        if (dto.getDefaultTone() != null) {
            profile.setDefaultTone(dto.getDefaultTone());
        }

        UserProfile saved = userProfileRepository.save(profile);
        return toDto(saved);
    }

    // ---- Helpers ----

    private UserProfileDto toDto(UserProfile profile) {
        List<String> skills = parseSkills(profile.getTopSkills());
        return UserProfileDto.builder()
                .name(profile.getName())
                .currentRole(profile.getCurrentRole())
                .topSkills(skills)
                .careerSummary(profile.getCareerSummary())
                .defaultTone(profile.getDefaultTone())
                .build();
    }

    private List<String> parseSkills(String topSkills) {
        if (topSkills == null || topSkills.isBlank()) {
            return Collections.emptyList();
        }
        return Arrays.stream(topSkills.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
    }
}
