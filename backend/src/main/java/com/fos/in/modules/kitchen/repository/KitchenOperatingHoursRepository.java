
package com.fos.in.modules.kitchen.repository;

import java.time.DayOfWeek;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fos.in.modules.kitchen.entity.KitchenOperatingHours;

public interface KitchenOperatingHoursRepository extends JpaRepository<KitchenOperatingHours, Long> {

	List<KitchenOperatingHours> findAllByKitchenIdOrderByDayOfWeekAsc(Long kitchenId);

	Optional<KitchenOperatingHours> findByKitchenIdAndDayOfWeek(Long kitchenId, DayOfWeek dayOfWeek);

	boolean existsByKitchenIdAndDayOfWeek(Long kitchenId, DayOfWeek dayOfWeek);

	void deleteAllByKitchenId(Long kitchenId);
}
