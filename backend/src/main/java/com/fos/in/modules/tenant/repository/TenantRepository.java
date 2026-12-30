package com.fos.in.modules.tenant.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fos.in.modules.tenant.entity.Tenant;

public interface TenantRepository extends JpaRepository<Tenant, String> {

    Optional<Tenant> findBySlugAndActiveTrue(String slug);

    Optional<Tenant> findByIdAndActiveTrue(String id);

    boolean existsBySlug(String slug);

    Optional<Tenant> findByPrimaryDomainAndActiveTrue(String primaryDomain);
}
