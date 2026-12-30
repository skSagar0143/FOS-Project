package com.fos.in.modules.kitchen.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.fos.in.modules.kitchen.entity.Kitchen;

public interface KitchenRepository extends JpaRepository<Kitchen, Long> {

	Optional<Kitchen> findByEmail(String email);

	Optional<Kitchen> findByPhone(String phone);

	boolean existsByEmail(String email);

	boolean existsByPhone(String phone);

	Optional<Kitchen> findFirstByOrderByIdAsc();

	Optional<Kitchen> findByIdAndOwnerId(Long id, Long ownerId);

	List<Kitchen> findAllByOwnerId(Long ownerId);

	boolean existsByOwnerId(Long ownerId);

	long countByAdminEnabled(Boolean adminEnabled);

	long countByIsOpen(Boolean isOpen);

	List<Kitchen> findAllByAdminEnabled(Boolean adminEnabled);

	List<Kitchen> findAllByAdminEnabledTrue();

	Optional<Kitchen> findByIdAndAdminEnabledTrue(Long id);

	@Query("""
			SELECT k FROM Kitchen k
			WHERE (
			    :search IS NULL
			    OR LOWER(k.kitchenName) LIKE LOWER(CONCAT('%', :search, '%'))
			    OR LOWER(k.ownerName) LIKE LOWER(CONCAT('%', :search, '%'))
			    OR LOWER(k.email) LIKE LOWER(CONCAT('%', :search, '%'))
			    OR k.phone LIKE CONCAT('%', :search, '%')
			)
			AND (:adminEnabled IS NULL OR k.adminEnabled = :adminEnabled)
			AND (:isOpen IS NULL OR k.isOpen = :isOpen)
			""")
	Page<Kitchen> searchAdminKitchens(@Param("search") String search, @Param("adminEnabled") Boolean adminEnabled,
			@Param("isOpen") Boolean isOpen, Pageable pageable);

	boolean existsByIdAndOwnerId(Long id, Long ownerId);
}