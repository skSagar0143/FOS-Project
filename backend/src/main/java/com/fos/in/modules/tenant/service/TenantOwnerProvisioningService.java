package com.fos.in.modules.tenant.service;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import com.fos.in.modules.tenant.context.TenantContext;
import com.fos.in.modules.tenant.dto.TenantOwnerCreateRequest;
import com.fos.in.modules.tenant.dto.TenantOwnerResponse;
import com.fos.in.modules.tenant.repository.TenantRepository;
import com.fos.in.modules.user.entity.User;
import com.fos.in.modules.user.enums.UserRole;
import com.fos.in.modules.user.enums.UserStatus;
import com.fos.in.modules.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class TenantOwnerProvisioningService {

    private final TenantRepository tenantRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final PlatformTransactionManager transactionManager;

    public TenantOwnerResponse createOwner(String tenantId, TenantOwnerCreateRequest request) {
        var tenant = tenantRepository.findByIdAndActiveTrue(tenantId)
                .orElseThrow(() -> new IllegalArgumentException("Active restaurant tenant was not found"));

        String email = request.getEmail() == null || request.getEmail().isBlank()
                ? null : request.getEmail().trim().toLowerCase();
        String phone = request.getPhone() == null || request.getPhone().isBlank()
                ? null : request.getPhone().trim();

        if (email == null && phone == null) {
            throw new IllegalArgumentException("Owner email or phone number is required");
        }

        TenantContext.setTenantId(tenant.getId());
        try {
            TransactionTemplate transactionTemplate = new TransactionTemplate(transactionManager);
            return transactionTemplate.execute(status -> {
                if (email != null && userRepository.existsByEmail(email)) {
                    throw new IllegalArgumentException("Owner email is already registered in this restaurant");
                }
                if (phone != null && userRepository.existsByPhone(phone)) {
                    throw new IllegalArgumentException("Owner phone is already registered in this restaurant");
                }

                User owner = User.builder()
                        .fullName(request.getFullName().trim())
                        .email(email)
                        .phone(phone)
                        .passwordHash(passwordEncoder.encode(request.getPassword()))
                        .role(UserRole.KITCHEN_OWNER)
                        .status(UserStatus.ACTIVE)
                        .emailVerified(false)
                        .phoneVerified(false)
                        .failedLoginAttempts(0)
                        .build();

                User saved = userRepository.save(owner);
                return TenantOwnerResponse.builder()
                        .userId(saved.getId())
                        .tenantId(tenant.getId())
                        .fullName(saved.getFullName())
                        .email(saved.getEmail())
                        .phone(saved.getPhone())
                        .role(saved.getRole().name())
                        .status(saved.getStatus().name())
                        .build();
            });
        } finally {
            TenantContext.clear();
        }
    }
}
