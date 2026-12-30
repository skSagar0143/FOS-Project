package com.fos.in.modules.admin.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fos.in.modules.admin.entity.PlatformSettings;

public interface PlatformSettingsRepository extends JpaRepository<PlatformSettings, Long> {
}
