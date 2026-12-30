
package com.fos.in.modules.kitchen.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fos.in.modules.kitchen.entity.KitchenClosure;

public interface KitchenClosureRepository extends JpaRepository<KitchenClosure, Long> {

	List<KitchenClosure> findAllByKitchenIdAndEndsAtAfterOrderByStartsAtAsc(Long kitchenId, LocalDateTime dateTime);

	Optional<KitchenClosure> findByIdAndKitchenId(Long id, Long kitchenId);

	boolean existsByKitchenIdAndStartsAtLessThanAndEndsAtGreaterThan(Long kitchenId, LocalDateTime requestedEnd,
			LocalDateTime requestedStart);
}
