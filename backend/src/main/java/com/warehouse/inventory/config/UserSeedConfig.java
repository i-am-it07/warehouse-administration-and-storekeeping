package com.warehouse.inventory.config;

import com.warehouse.inventory.entity.Role;
import com.warehouse.inventory.entity.User;
import com.warehouse.inventory.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class UserSeedConfig {

    @Bean
    public CommandLineRunner seedDefaultUsers(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        return args -> {
            if (!userRepository.existsByUsernameIgnoreCase("admin")) {
                User admin = new User();
                admin.setFullName("System Administrator");
                admin.setUsername("admin");
                admin.setEmail("admin@warehouse.com");
                admin.setPasswordHash(passwordEncoder.encode("Admin@123"));
                admin.setRole(Role.ADMIN);
                admin.setActive(true);
                userRepository.save(admin);
            }

            if (!userRepository.existsByUsernameIgnoreCase("storekeeper")) {
                User storekeeper = new User();
                storekeeper.setFullName("Alex Rivera");
                storekeeper.setUsername("storekeeper");
                storekeeper.setEmail("storekeeper@warehouse.com");
                storekeeper.setPasswordHash(passwordEncoder.encode("Store@123"));
                storekeeper.setRole(Role.STOREKEEPER);
                storekeeper.setActive(true);
                userRepository.save(storekeeper);
            }
        };
    }
}
