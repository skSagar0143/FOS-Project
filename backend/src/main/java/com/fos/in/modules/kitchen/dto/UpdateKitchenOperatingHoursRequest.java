
package com.fos.in.modules.kitchen.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateKitchenOperatingHoursRequest {

	@NotEmpty
	@Valid
	private List<KitchenOperatingHoursRequest> operatingHours;
}
