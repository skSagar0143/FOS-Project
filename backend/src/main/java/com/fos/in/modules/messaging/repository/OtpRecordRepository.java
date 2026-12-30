package com.fos.in.modules.messaging.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fos.in.modules.messaging.entity.OtpRecord;
import com.fos.in.modules.messaging.enums.OtpPurpose;

public interface OtpRecordRepository extends JpaRepository<OtpRecord, Long> {

	List<OtpRecord> findAllByUserIdAndPurposeAndConsumedFalse(Long userId, OtpPurpose purpose);

	Optional<OtpRecord> findFirstByUserIdAndPurposeAndConsumedFalseOrderByCreatedAtDesc(Long userId,
			OtpPurpose purpose);
}
