package com.fos.in.modules.kitchen.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fos.in.modules.kitchen.entity.KitchenMember;
import com.fos.in.modules.kitchen.enums.KitchenMemberRole;
import com.fos.in.modules.kitchen.enums.KitchenMemberStatus;

public interface KitchenMemberRepository extends JpaRepository<KitchenMember, Long> {

	List<KitchenMember> findAllByKitchenIdOrderByCreatedAtDesc(Long kitchenId);

	Optional<KitchenMember> findByIdAndKitchenId(Long id, Long kitchenId);

	boolean existsByKitchenIdAndUserId(Long kitchenId, Long userId);

	boolean existsByKitchenIdAndUserIdAndMembershipStatusAndMemberRole(Long kitchenId, Long userId,
			KitchenMemberStatus membershipStatus, KitchenMemberRole memberRole);

	List<KitchenMember> findAllByUserIdAndMembershipStatusAndMemberRole(Long userId,
			KitchenMemberStatus membershipStatus, KitchenMemberRole memberRole);

	long countByKitchenId(Long kitchenId);

	long countByKitchenIdAndMembershipStatus(Long kitchenId, KitchenMemberStatus membershipStatus);
}
