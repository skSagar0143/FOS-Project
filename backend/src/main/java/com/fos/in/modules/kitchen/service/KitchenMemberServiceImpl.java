package com.fos.in.modules.kitchen.service;

import java.util.List;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.kitchen.dto.CreateKitchenMemberRequest;
import com.fos.in.modules.kitchen.dto.KitchenMemberResponse;
import com.fos.in.modules.kitchen.dto.UpdateKitchenMemberRequest;
import com.fos.in.modules.kitchen.entity.Kitchen;
import com.fos.in.modules.kitchen.entity.KitchenMember;
import com.fos.in.modules.kitchen.enums.KitchenMemberRole;
import com.fos.in.modules.kitchen.enums.KitchenMemberStatus;
import com.fos.in.modules.kitchen.repository.KitchenMemberRepository;
import com.fos.in.modules.kitchen.repository.KitchenRepository;
import com.fos.in.modules.user.entity.User;
import com.fos.in.modules.user.enums.UserRole;
import com.fos.in.modules.user.enums.UserStatus;
import com.fos.in.modules.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class KitchenMemberServiceImpl implements KitchenMemberService {

	private final KitchenMemberRepository kitchenMemberRepository;
	private final KitchenRepository kitchenRepository;
	private final UserRepository userRepository;
	private final PasswordEncoder passwordEncoder;

	@Override
	@Transactional(readOnly = true)
	public List<KitchenMemberResponse> getKitchenMembers(Long kitchenId, Long ownerId) {
		log.info("[KITCHEN MEMBER SERVICE] getKitchenMembers() - Kitchen ID: {}, Owner ID: {}", kitchenId, ownerId);

		verifyKitchenOwnership(kitchenId, ownerId);

		return kitchenMemberRepository.findAllByKitchenIdOrderByCreatedAtDesc(kitchenId).stream().map(this::toResponse)
				.toList();
	}

	@Override
	public KitchenMemberResponse createKitchenMember(Long kitchenId, Long ownerId, CreateKitchenMemberRequest request) {
		log.info("[KITCHEN MEMBER SERVICE] createKitchenMember() - Kitchen ID: {}, Owner ID: {}", kitchenId, ownerId);

		Kitchen kitchen = verifyKitchenOwnership(kitchenId, ownerId);

		String fullName = request.getFullName().trim();

		String email = normalizeEmail(request.getEmail());
		String phone = normalizePhone(request.getPhone());

		if (email == null && phone == null) {
			throw new IllegalArgumentException("Email or mobile number is required");
		}

		if (request.getRole() == null) {
			throw new IllegalArgumentException("Kitchen member role is required");
		}

		if (email != null && userRepository.existsByEmail(email)) {
			throw new IllegalArgumentException(
					"Email is already registered. Existing users cannot be added through this endpoint.");
		}

		if (phone != null && userRepository.existsByPhone(phone)) {
			throw new IllegalArgumentException(
					"Mobile number is already registered. Existing users cannot be added through this endpoint.");
		}

		User user = User.builder().fullName(fullName).email(email).phone(phone)
				.passwordHash(passwordEncoder.encode(request.getPassword())).role(UserRole.KITCHEN_STAFF)
				.status(UserStatus.ACTIVE).emailVerified(false).phoneVerified(false).failedLoginAttempts(0).build();

		User savedUser = userRepository.save(user);

		KitchenMember kitchenMember = KitchenMember.builder().kitchen(kitchen).user(savedUser)
				.memberRole(request.getRole()).membershipStatus(KitchenMemberStatus.ACTIVE).build();

		KitchenMember savedMember = kitchenMemberRepository.save(kitchenMember);

		log.info("Kitchen member created. Kitchen ID: {}, Member ID: {}, User ID: {}", kitchenId, savedMember.getId(),
				savedUser.getId());

		return toResponse(savedMember);
	}

	@Override
	public KitchenMemberResponse updateKitchenMember(Long kitchenId, Long memberId, Long ownerId,
			UpdateKitchenMemberRequest request) {
		log.info("[KITCHEN MEMBER SERVICE] updateKitchenMember() - Kitchen ID: {}, Member ID: {}", kitchenId, memberId);

		verifyKitchenOwnership(kitchenId, ownerId);

		if (request.getRole() == null && request.getStatus() == null) {
			throw new IllegalArgumentException("At least one field (role or status) must be provided");
		}

		KitchenMember member = kitchenMemberRepository.findByIdAndKitchenId(memberId, kitchenId)
				.orElseThrow(() -> new IllegalArgumentException("Kitchen member not found"));

		if (request.getRole() != null) {
			member.setMemberRole(request.getRole());
		}

		if (request.getStatus() != null) {
			member.setMembershipStatus(request.getStatus());
		}

		KitchenMember updatedMember = kitchenMemberRepository.save(member);

		log.info("Kitchen member updated. Kitchen ID: {}, Member ID: {}, Role: {}, Status: {}", kitchenId, memberId,
				updatedMember.getMemberRole(), updatedMember.getMembershipStatus());

		return toResponse(updatedMember);
	}

	private Kitchen verifyKitchenOwnership(Long kitchenId, Long ownerId) {

		return kitchenRepository.findByIdAndOwnerId(kitchenId, ownerId).orElseThrow(
				() -> new IllegalArgumentException("Kitchen not found or you do not have permission to manage it"));
	}

	private String normalizeEmail(String email) {

		if (email == null || email.isBlank()) {
			return null;
		}

		return email.trim().toLowerCase();
	}

	private String normalizePhone(String phone) {

		if (phone == null || phone.isBlank()) {
			return null;
		}

		return phone.trim();
	}

	private KitchenMemberResponse toResponse(KitchenMember member) {

		User user = member.getUser();

		return KitchenMemberResponse.builder().id(member.getId()).kitchenId(member.getKitchen().getId())
				.userId(user.getId()).fullName(user.getFullName()).email(user.getEmail()).phone(user.getPhone())
				.role(member.getMemberRole()).status(member.getMembershipStatus()).createdAt(member.getCreatedAt())
				.updatedAt(member.getUpdatedAt()).build();
	}
}