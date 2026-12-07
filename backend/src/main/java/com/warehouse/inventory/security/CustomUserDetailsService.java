package com.warehouse.inventory.security;

import com.warehouse.inventory.entity.User;
import com.warehouse.inventory.repository.UserRepository;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    public CustomUserDetailsService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String usernameOrEmail) throws UsernameNotFoundException {
        String key = usernameOrEmail != null ? usernameOrEmail.trim() : "";
        User user = userRepository.findByUsernameIgnoreCaseOrEmailIgnoreCase(key, key)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + key));
        return new CustomUserDetails(user);
    }
}
