package com.warehouse.inventory.service;

import com.warehouse.inventory.dto.CreateUserRequest;
import com.warehouse.inventory.dto.UserResponse;
import com.warehouse.inventory.entity.Role;
import com.warehouse.inventory.entity.User;
import com.warehouse.inventory.exception.BadRequestException;
import com.warehouse.inventory.exception.DuplicateResourceException;
import com.warehouse.inventory.exception.ReferentialIntegrityException;
import com.warehouse.inventory.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    private PasswordEncoder passwordEncoder;
    private UserService userService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        userService = new UserService(userRepository, passwordEncoder);
    }

    @Test
    void createUser_hashesPasswordWithBcrypt() {
        CreateUserRequest req = new CreateUserRequest();
        req.setFullName("Maya Lin");
        req.setUsername("maya.lin");
        req.setEmail("maya@warehouse.com");
        req.setPassword("Secret@123");
        req.setConfirmPassword("Secret@123");
        req.setRole(Role.STOREKEEPER);
        req.setActive(true);

        when(userRepository.existsByUsernameIgnoreCase("maya.lin")).thenReturn(false);
        when(userRepository.existsByEmailIgnoreCase("maya@warehouse.com")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setUserId(10L);
            return u;
        });

        UserResponse response = userService.create(req);

        assertEquals(10L, response.getUserId());
        assertEquals(Role.STOREKEEPER, response.getRole());
        verify(userRepository).save(argThat(u ->
                !u.getPasswordHash().equals("Secret@123")
                        && passwordEncoder.matches("Secret@123", u.getPasswordHash())
        ));
    }

    @Test
    void createUser_duplicateEmail_throwsDuplicateResourceException() {
        CreateUserRequest req = new CreateUserRequest();
        req.setFullName("Dup");
        req.setUsername("dupuser");
        req.setEmail("admin@warehouse.com");
        req.setPassword("Secret@123");
        req.setConfirmPassword("Secret@123");
        req.setRole(Role.STOREKEEPER);

        when(userRepository.existsByUsernameIgnoreCase("dupuser")).thenReturn(false);
        when(userRepository.existsByEmailIgnoreCase("admin@warehouse.com")).thenReturn(true);

        assertThrows(DuplicateResourceException.class, () -> userService.create(req));
        verify(userRepository, never()).save(any());
    }

    @Test
    void updateStatus_selfDeactivation_rejected() {
        User admin = new User();
        admin.setUserId(1L);
        admin.setUsername("admin");
        admin.setRole(Role.ADMIN);
        admin.setActive(true);

        when(userRepository.findById(1L)).thenReturn(Optional.of(admin));

        assertThrows(BadRequestException.class, () -> userService.updateStatus(1L, false, "admin"));
        verify(userRepository, never()).save(any());
    }

    @Test
    void updateStatus_lastActiveAdmin_rejected() {
        User otherAdmin = new User();
        otherAdmin.setUserId(2L);
        otherAdmin.setUsername("admin2");
        otherAdmin.setRole(Role.ADMIN);
        otherAdmin.setActive(true);

        when(userRepository.findById(2L)).thenReturn(Optional.of(otherAdmin));
        when(userRepository.countByRoleAndActiveTrue(Role.ADMIN)).thenReturn(1L);

        assertThrows(ReferentialIntegrityException.class, () -> userService.updateStatus(2L, false, "superadmin"));
        verify(userRepository, never()).save(any());
    }
}
