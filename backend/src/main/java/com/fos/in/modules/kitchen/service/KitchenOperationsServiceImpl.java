
package com.fos.in.modules.kitchen.service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fos.in.modules.kitchen.dto.KitchenClosureRequest;
import com.fos.in.modules.kitchen.dto.KitchenClosureResponse;
import com.fos.in.modules.kitchen.dto.KitchenClosureSummaryResponse;
import com.fos.in.modules.kitchen.dto.KitchenOperatingHoursRequest;
import com.fos.in.modules.kitchen.dto.KitchenOperatingHoursResponse;
import com.fos.in.modules.kitchen.dto.KitchenOperationalStatusResponse;
import com.fos.in.modules.kitchen.dto.UpdateKitchenOperatingHoursRequest;
import com.fos.in.modules.kitchen.entity.Kitchen;
import com.fos.in.modules.kitchen.entity.KitchenClosure;
import com.fos.in.modules.kitchen.entity.KitchenOperatingHours;
import com.fos.in.modules.kitchen.repository.KitchenClosureRepository;
import com.fos.in.modules.kitchen.repository.KitchenOperatingHoursRepository;
import com.fos.in.modules.kitchen.repository.KitchenRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class KitchenOperationsServiceImpl implements KitchenOperationsService {

	private final KitchenRepository kitchenRepository;
	private final KitchenOperatingHoursRepository operatingHoursRepository;
	private final KitchenClosureRepository closureRepository;

	private Kitchen findOwnedKitchen(Long kitchenId, Long userId) {
		return kitchenRepository.findByIdAndOwnerId(kitchenId, userId)
				.orElseThrow(() -> new IllegalArgumentException("Kitchen not found or you do not own this kitchen"));
	}

	private Kitchen findKitchen(Long kitchenId) {
		return kitchenRepository.findById(kitchenId)
				.orElseThrow(() -> new IllegalArgumentException("Kitchen not found with ID: " + kitchenId));
	}

	@Override
	@Transactional(readOnly = true)
	public List<KitchenOperatingHoursResponse> getOperatingHours(Long kitchenId, Long userId) {

		findOwnedKitchen(kitchenId, userId);

		return operatingHoursRepository.findAllByKitchenIdOrderByDayOfWeekAsc(kitchenId).stream()
				.map(this::toOperatingHoursResponse).toList();
	}

	@Override
	@Transactional
	public List<KitchenOperatingHoursResponse> updateOperatingHours(Long kitchenId,
			UpdateKitchenOperatingHoursRequest request, Long userId) {

		Kitchen kitchen = findOwnedKitchen(kitchenId, userId);

		if (request.getOperatingHours() == null || request.getOperatingHours().size() != 7) {
			throw new IllegalArgumentException("Operating hours must contain all seven days");
		}

		Set<DayOfWeek> days = new HashSet<>();

		for (KitchenOperatingHoursRequest item : request.getOperatingHours()) {

			if (!days.add(item.getDayOfWeek())) {
				throw new IllegalArgumentException("Duplicate operating day: " + item.getDayOfWeek());
			}

			if (!item.isValidOperatingTime()) {
				throw new IllegalArgumentException(
						"Valid opening and closing times are required for " + item.getDayOfWeek());
			}
		}

		if (days.size() != 7) {
			throw new IllegalArgumentException("Operating hours must contain all seven days");
		}

		List<KitchenOperatingHours> updatedHours = new ArrayList<>();

		for (KitchenOperatingHoursRequest item : request.getOperatingHours()) {

			KitchenOperatingHours hours = operatingHoursRepository
					.findByKitchenIdAndDayOfWeek(kitchenId, item.getDayOfWeek()).orElseGet(KitchenOperatingHours::new);

			hours.setKitchen(kitchen);
			hours.setDayOfWeek(item.getDayOfWeek());
			hours.setClosed(item.isClosed());
			hours.setOpensAt(item.isClosed() ? null : item.getOpensAt());
			hours.setClosesAt(item.isClosed() ? null : item.getClosesAt());

			updatedHours.add(hours);
		}

		return operatingHoursRepository.saveAll(updatedHours).stream().map(this::toOperatingHoursResponse).toList();
	}

	@Override
	@Transactional
	public KitchenClosureResponse createClosure(Long kitchenId, KitchenClosureRequest request, Long userId) {

		Kitchen kitchen = findOwnedKitchen(kitchenId, userId);

		if (!request.isValidTimeRange()) {
			throw new IllegalArgumentException("Closure end time must be after start time");
		}

		boolean overlapping = closureRepository.existsByKitchenIdAndStartsAtLessThanAndEndsAtGreaterThan(kitchenId,
				request.getEndsAt(), request.getStartsAt());

		if (overlapping) {
			throw new IllegalArgumentException("This closure overlaps an existing kitchen closure");
		}
		if (!request.getEndsAt().isAfter(LocalDateTime.now())) {
			throw new IllegalArgumentException("Closure end time must be in the future");
		}
		KitchenClosure closure = KitchenClosure.builder().kitchen(kitchen).startsAt(request.getStartsAt())
				.endsAt(request.getEndsAt()).reason(request.getReason()).createdBy(kitchen.getOwner()).build();

		KitchenClosure saved = closureRepository.save(closure);

		log.info("Kitchen closure created. Kitchen ID: {}, Closure ID: {}", kitchenId, saved.getId());

		return toClosureResponse(saved);
	}

	@Override
	@Transactional(readOnly = true)
	public List<KitchenClosureResponse> getClosures(Long kitchenId, Long userId) {

		findOwnedKitchen(kitchenId, userId);

		return closureRepository.findAllByKitchenIdAndEndsAtAfterOrderByStartsAtAsc(kitchenId, LocalDateTime.now())
				.stream().map(this::toClosureResponse).toList();
	}

	@Override
	@Transactional
	public void cancelClosure(Long kitchenId, Long closureId, Long userId) {

		findOwnedKitchen(kitchenId, userId);

		KitchenClosure closure = closureRepository.findByIdAndKitchenId(closureId, kitchenId)
				.orElseThrow(() -> new IllegalArgumentException("Kitchen closure not found"));

		closureRepository.delete(closure);

		log.info("Kitchen closure cancelled. Kitchen ID: {}, Closure ID: {}", kitchenId, closureId);
	}

	@Override
	@Transactional(readOnly = true)
	public KitchenOperationalStatusResponse getOperationalStatus(Long kitchenId) {

		Kitchen kitchen = findKitchen(kitchenId);

		LocalDateTime now = LocalDateTime.now();

		List<KitchenOperatingHours> hours = operatingHoursRepository.findAllByKitchenIdOrderByDayOfWeekAsc(kitchenId);

		List<KitchenClosure> closures = closureRepository.findAllByKitchenIdAndEndsAtAfterOrderByStartsAtAsc(kitchenId,
				now);

		boolean manuallyOpen = Boolean.TRUE.equals(kitchen.getIsOpen());
		boolean adminEnabled = Boolean.TRUE.equals(kitchen.getAdminEnabled());

		boolean withinHours = isWithinOperatingHours(hours, now);

		boolean temporarilyClosed = closures.stream()
				.anyMatch(closure -> !closure.getStartsAt().isAfter(now) && closure.getEndsAt().isAfter(now));

		boolean acceptingOrders = adminEnabled && manuallyOpen && withinHours && !temporarilyClosed;

		String message;

		if (!adminEnabled) {
			message = "Kitchen is disabled by platform administration";
		} else if (!manuallyOpen) {
			message = "Kitchen is manually closed";
		} else if (temporarilyClosed) {
			message = "Kitchen is temporarily closed";
		} else if (!withinHours) {
			message = "Kitchen is outside operating hours";
		} else {
			message = "Kitchen is accepting orders";
		}

		return KitchenOperationalStatusResponse.builder().kitchenId(kitchenId).adminEnabled(adminEnabled)
				.manuallyOpen(manuallyOpen).withinOperatingHours(withinHours).temporarilyClosed(temporarilyClosed)
				.acceptingOrders(acceptingOrders).statusMessage(message)
				.nextOpeningTime(findNextOpeningTime(hours, now)).build();
	}

	@Override
	@Transactional
	public KitchenOperationalStatusResponse updateManualAvailability(Long kitchenId, Long userId, boolean isOpen) {

		Kitchen kitchen = findOwnedKitchen(kitchenId, userId);
		kitchen.setIsOpen(isOpen);
		kitchenRepository.save(kitchen);

		log.info("Kitchen manual availability updated. Kitchen ID: {}, Open: {}", kitchenId, isOpen);

		return getOperationalStatus(kitchenId);
	}

	@Override
	@Transactional(readOnly = true)
	public KitchenClosureSummaryResponse getClosureSummary(Long kitchenId, Long userId) {

		findOwnedKitchen(kitchenId, userId);

		findKitchen(kitchenId);

		LocalDateTime now = LocalDateTime.now();

		List<KitchenClosure> upcoming = closureRepository
				.findAllByKitchenIdAndEndsAtAfterOrderByStartsAtAsc(kitchenId, now).stream()
				.filter(closure -> closure.getStartsAt().isAfter(now)).toList();

		KitchenClosure next = upcoming.isEmpty() ? null : upcoming.get(0);

		return KitchenClosureSummaryResponse.builder().totalUpcomingClosures((long) upcoming.size())
				.nextClosureStartsAt(next != null ? next.getStartsAt() : null)
				.nextClosureEndsAt(next != null ? next.getEndsAt() : null)
				.nextClosureReason(next != null ? next.getReason() : null).build();
	}

	private boolean isWithinOperatingHours(List<KitchenOperatingHours> hours, LocalDateTime now) {
		if (hours.isEmpty()) {
			return true;
		}
		Map<DayOfWeek, KitchenOperatingHours> schedule = new EnumMap<>(DayOfWeek.class);

		for (KitchenOperatingHours item : hours) {
			schedule.put(item.getDayOfWeek(), item);
		}

		LocalTime currentTime = now.toLocalTime();

		KitchenOperatingHours today = schedule.get(now.getDayOfWeek());

		if (today != null && !today.isClosed() && isTimeInside(today, currentTime)) {
			return true;
		}

		DayOfWeek previousDay = now.getDayOfWeek().minus(1);

		KitchenOperatingHours yesterday = schedule.get(previousDay);

		return yesterday != null && !yesterday.isClosed() && yesterday.getOpensAt() != null
				&& yesterday.getClosesAt() != null && yesterday.getOpensAt().isAfter(yesterday.getClosesAt())
				&& currentTime.isBefore(yesterday.getClosesAt());
	}

	private boolean isTimeInside(KitchenOperatingHours hours, LocalTime currentTime) {

		LocalTime opensAt = hours.getOpensAt();
		LocalTime closesAt = hours.getClosesAt();

		if (opensAt == null || closesAt == null) {
			return false;
		}

		if (opensAt.isBefore(closesAt)) {
			return !currentTime.isBefore(opensAt) && currentTime.isBefore(closesAt);
		}

		// Overnight schedule, for example 8 PM to 2 AM.
		return !currentTime.isBefore(opensAt) || currentTime.isBefore(closesAt);
	}

	private LocalDateTime findNextOpeningTime(List<KitchenOperatingHours> hours, LocalDateTime now) {

		Map<DayOfWeek, KitchenOperatingHours> schedule = new EnumMap<>(DayOfWeek.class);

		for (KitchenOperatingHours item : hours) {
			schedule.put(item.getDayOfWeek(), item);
		}

		for (int i = 0; i <= 7; i++) {

			LocalDate date = now.toLocalDate().plusDays(i);

			KitchenOperatingHours item = schedule.get(date.getDayOfWeek());

			if (item == null || item.isClosed() || item.getOpensAt() == null || item.getClosesAt() == null) {
				continue;
			}

			LocalDateTime opening = LocalDateTime.of(date, item.getOpensAt());

			if (opening.isAfter(now)) {
				return opening;
			}
		}

		return null;
	}

	private KitchenOperatingHoursResponse toOperatingHoursResponse(KitchenOperatingHours hours) {

		return KitchenOperatingHoursResponse.builder().id(hours.getId()).dayOfWeek(hours.getDayOfWeek())
				.opensAt(hours.getOpensAt()).closesAt(hours.getClosesAt()).closed(hours.isClosed()).build();
	}

	private KitchenClosureResponse toClosureResponse(KitchenClosure closure) {

		return KitchenClosureResponse.builder().id(closure.getId()).startsAt(closure.getStartsAt())
				.endsAt(closure.getEndsAt()).reason(closure.getReason()).createdAt(closure.getCreatedAt()).build();
	}
}
