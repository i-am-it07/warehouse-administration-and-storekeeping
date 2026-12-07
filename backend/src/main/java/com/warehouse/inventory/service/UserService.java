package com.warehouse.inventory.service;

import com.warehouse.inventory.dto.CreateUserRequest;
import com.warehouse.inventory.dto.ResetPasswordRequest;
import com.warehouse.inventory.dto.UpdateUserRequest;
import com.warehouse.inventory.dto.UserResponse;
import com.warehouse.inventory.entity.Role;
import com.warehouse.inventory.entity.User;
import com.warehouse.inventory.exception.BadRequestException;
import com.warehouse.inventory.exception.DuplicateResourceException;
import com.warehouse.inventory.exception.ReferentialIntegrityException;
import com.warehouse.inventory.exception.ResourceNotFoundException;
import com.warehouse.inventory.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

@Service
public class UserService {

    private static final Pattern PASSWORD_POLICY = Pattern.compile("^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,100}$");

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getAll(String search, Role role, Boolean active) {
        String searchLower = search != null ? search.trim().toLowerCase(Locale.ROOT) : "";
        return userRepository.findAllByOrderByUserIdAsc().stream()
                .filter(u -> role == null || u.getRole() == role)
                .filter(u -> active == null || u.isActive() == active)
                .filter(u -> searchLower.isEmpty()
                        || u.getFullName().toLowerCase(Locale.ROOT).contains(searchLower)
                        || u.getUsername().toLowerCase(Locale.ROOT).contains(searchLower)
                        || u.getEmail().toLowerCase(Locale.ROOT).contains(searchLower))
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public UserResponse getById(Long id) {
        return toResponse(findEntity(id));
    }

    @Transactional
    public UserResponse create(CreateUserRequest request) {
        String username = request.getUsername().trim().toLowerCase(Locale.ROOT);
        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);

        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new DuplicateResourceException("Username '" + username + "' is already taken.");
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("Email '" + email + "' is already registered.");
        }
        if (!request.getPassword().equals(request.getConfirmPassword())) {
            throw new BadRequestException("Password and confirm password do not match.");
        }
        validatePasswordStrength(request.getPassword());

        User user = new User();
        user.setFullName(request.getFullName().trim());
        user.setUsername(username);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setRole(request.getRole());
        user.setActive(request.isActive());

        return toResponse(userRepository.save(user));
    }

    @Transactional
    public UserResponse update(Long id, UpdateUserRequest request, String actingUsername) {
        User user = findEntity(id);
        String username = request.getUsername().trim().toLowerCase(Locale.ROOT);
        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);

        if (userRepository.existsByUsernameIgnoreCaseAndUserIdNot(username, id)) {
            throw new DuplicateResourceException("Username '" + username + "' is already taken.");
        }
        if (userRepository.existsByEmailIgnoreCaseAndUserIdNot(email, id)) {
            throw new DuplicateResourceException("Email '" + email + "' is already registered.");
        }

        boolean isSelf = user.getUsername().equalsIgnoreCase(actingUsername);
        if (isSelf && !request.isActive()) {
            throw new BadRequestException("You cannot deactivate your own account.");
        }
        if (isSelf && request.getRole() != Role.ADMIN) {
            throw new BadRequestException("You cannot remove your own ADMIN role.");
        }

        boolean removingAdminAuthority = user.getRole() == Role.ADMIN && user.isActive()
                && (request.getRole() != Role.ADMIN || !request.isActive());
        if (removingAdminAuthority && userRepository.countByRoleAndActiveTrue(Role.ADMIN) <= 1) {
            throw new ReferentialIntegrityException("Cannot remove or deactivate the last active Admin account.");
        }

        user.setFullName(request.getFullName().trim());
        user.setUsername(username);
        user.setEmail(email);
        user.setRole(request.getRole());
        user.setActive(request.isActive());

        return toResponse(userRepository.save(user));
    }

    @Transactional
    public UserResponse updateStatus(Long id, boolean active, String actingUsername) {
        User user = findEntity(id);

        if (user.getUsername().equalsIgnoreCase(actingUsername) && !active) {
            throw new BadRequestException("You cannot deactivate your own account.");
        }
        if (user.getRole() == Role.ADMIN && user.isActive() && !active
                && userRepository.countByRoleAndActiveTrue(Role.ADMIN) <= 1) {
            throw new ReferentialIntegrityException("Cannot deactivate the last active Admin account.");
        }

        user.setActive(active);
        return toResponse(userRepository.save(user));
    }

    @Transactional
    public void resetPassword(Long id, ResetPasswordRequest request) {
        User user = findEntity(id);
        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new BadRequestException("New password and confirm password do not match.");
        }
        validatePasswordStrength(request.getNewPassword());
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    public void validatePasswordStrength(String password) {
        if (password == null || !PASSWORD_POLICY.matcher(password).matches()) {
            throw new BadRequestException("Password must be at least 8 characters and include uppercase, lowercase, and a number.");
        }
    }

    public UserResponse toResponse(User user) {
        UserResponse dto = new UserResponse();
        dto.setUserId(user.getUserId());
        dto.setFullName(user.getFullName());
        dto.setUsername(user.getUsername());
        dto.setEmail(user.getEmail());
        dto.setRole(user.getRole());
        dto.setActive(user.isActive());
        dto.setCreatedAt(user.getCreatedAt());
        return dto;
    }

    private User findEntity(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
    }
}
