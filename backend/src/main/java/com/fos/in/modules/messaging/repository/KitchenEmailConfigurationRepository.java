package com.fos.in.modules.messaging.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fos.in.modules.messaging.entity.KitchenEmailConfiguration;

public interface KitchenEmailConfigurationRepository extends JpaRepository<KitchenEmailConfiguration, Long> {

	Optional<KitchenEmailConfiguration> findByKitchenId(Long kitchenId);
}