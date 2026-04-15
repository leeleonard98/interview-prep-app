package com.interviewprep.user;

import com.interviewprep.common.response.ApiResponse;
import com.interviewprep.common.util.UserContextHolder;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/settings")
@RequiredArgsConstructor
public class UserProfileController {

    private final UserProfileService userProfileService;

    @GetMapping
    public ResponseEntity<ApiResponse<UserProfileDto>> getProfile() {
        Long userId = UserContextHolder.getUserId();
        UserProfileDto profile = userProfileService.getProfile(userId);
        return ResponseEntity.ok(ApiResponse.success(profile));
    }

    @PutMapping
    public ResponseEntity<ApiResponse<UserProfileDto>> updateProfile(
            @Valid @RequestBody UserProfileDto request) {
        Long userId = UserContextHolder.getUserId();
        UserProfileDto updated = userProfileService.updateProfile(userId, request);
        return ResponseEntity.ok(ApiResponse.success(updated));
    }
}
