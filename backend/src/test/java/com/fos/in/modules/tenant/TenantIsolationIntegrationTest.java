package com.fos.in.modules.tenant;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.UUID;
import java.util.function.Supplier;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import com.fos.in.modules.tenant.context.TenantContext;
import com.fos.in.modules.tenant.entity.Tenant;
import com.fos.in.modules.tenant.repository.TenantRepository;
import com.fos.in.modules.user.entity.User;
import com.fos.in.modules.user.enums.UserRole;
import com.fos.in.modules.user.enums.UserStatus;
import com.fos.in.modules.user.repository.UserRepository;

@SpringBootTest
class TenantIsolationIntegrationTest {

    @Autowired
    private PlatformTransactionManager transactionManager;

    @Autowired
    private TenantRepository tenantRepository;

    @Autowired
    private UserRepository userRepository;

    @Test
    void sameEmailCanExistInDifferentTenantsAndReadsStayIsolated() {
        String tenantId = "tenant-test-" + UUID.randomUUID().toString().substring(0, 8);
        String email = "tenant-isolation-" + UUID.randomUUID() + "@example.test";

        inTenant("__platform__", () -> {
            Tenant tenant = new Tenant();
            tenant.setId(tenantId);
            tenant.setSlug(tenantId);
            tenant.setDisplayName("Tenant Isolation Test");
            tenant.setAppName("Tenant Isolation Test");
            tenant.setActive(true);
            tenantRepository.save(tenant);
            return null;
        });

        Long tsKitchenUserId = inTenant("ts-kitchen",
                () -> userRepository.save(buildUser(email, "TS Kitchen User")).getId());

        Long otherTenantUserId = inTenant(tenantId,
                () -> userRepository.save(buildUser(email, "Other Tenant User")).getId());

        assertEquals(tsKitchenUserId,
                inTenant("ts-kitchen", () -> userRepository.findByEmail(email).orElseThrow().getId()));
        assertEquals(otherTenantUserId,
                inTenant(tenantId, () -> userRepository.findByEmail(email).orElseThrow().getId()));

        inTenant("ts-kitchen", () -> {
            userRepository.deleteById(tsKitchenUserId);
            return null;
        });
        inTenant(tenantId, () -> {
            userRepository.deleteById(otherTenantUserId);
            return null;
        });
        inTenant("__platform__", () -> {
            tenantRepository.deleteById(tenantId);
            return null;
        });
    }

    private User buildUser(String email, String fullName) {
        return User.builder()
                .fullName(fullName)
                .email(email)
                .passwordHash("test-password-hash")
                .role(UserRole.CUSTOMER)
                .status(UserStatus.ACTIVE)
                .deliveryAvailable(true)
                .emailVerified(false)
                .phoneVerified(false)
                .failedLoginAttempts(0)
                .build();
    }

    private <T> T inTenant(String tenantId, Supplier<T> action) {
        TenantContext.setTenantId(tenantId);
        try {
            return new TransactionTemplate(transactionManager).execute(status -> action.get());
        } finally {
            TenantContext.clear();
        }
    }
}
