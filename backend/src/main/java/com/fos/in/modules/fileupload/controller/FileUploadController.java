
package com.fos.in.modules.fileupload.controller;

import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.fos.in.modules.fileupload.dto.FileUploadResponse;
import com.fos.in.modules.fileupload.service.FileStorageService;
import com.fos.in.modules.kitchen.entity.Kitchen;
import com.fos.in.modules.kitchen.repository.KitchenRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@RestController
@RequestMapping("/api/files")
@RequiredArgsConstructor
@Slf4j
public class FileUploadController {

	private final FileStorageService fileStorageService;
	private final KitchenRepository kitchenRepository;

	@PostMapping(value = "/kitchen-image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	@PreAuthorize("hasAnyRole('KITCHEN_OWNER', 'SUPER_ADMIN')")
	@ResponseStatus(HttpStatus.CREATED)
	public FileUploadResponse uploadKitchenImage(@RequestParam Long kitchenId, @RequestPart("file") MultipartFile file,
			@AuthenticationPrincipal Jwt jwt) {

		Kitchen kitchen = getAuthorizedKitchen(kitchenId, jwt);

		String oldFileUrl = kitchen.getLogoUrl();
		String newFileUrl = fileStorageService.uploadImage(file, "kitchens");

		try {
			kitchen.setLogoUrl(newFileUrl);
			kitchenRepository.saveAndFlush(kitchen);
		} catch (RuntimeException exception) {
			cleanupNewFile(newFileUrl, false);
			throw exception;
		}

		deleteOldFile(oldFileUrl, newFileUrl, false);

		log.info("Kitchen image updated successfully. Kitchen ID: {}", kitchenId);

		return buildResponse(file, newFileUrl);
	}

	@PostMapping(value = "/food-image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	@PreAuthorize("hasAnyRole('KITCHEN_OWNER', 'SUPER_ADMIN')")
	@ResponseStatus(HttpStatus.CREATED)
	public FileUploadResponse uploadFoodImage(@RequestParam(required = false) Long kitchenId,
			@RequestPart("file") MultipartFile file, @AuthenticationPrincipal Jwt jwt) {

		if (jwt == null) {
			throw new IllegalArgumentException("Authentication required");
		}
		String role = jwt.getClaimAsString("role");
		if (!"SUPER_ADMIN".equals(role)) {
			if (kitchenId == null) {
				throw new IllegalArgumentException("Kitchen ID is required for kitchen food image uploads");
			}
			getAuthorizedKitchen(kitchenId, jwt);
		}

		String fileUrl = fileStorageService.uploadImage(file, "food-items");

		log.info("Food item image uploaded successfully");

		return buildResponse(file, fileUrl);
	}

	@PostMapping(value = "/fssai-document", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	@PreAuthorize("hasAnyRole('KITCHEN_OWNER', 'SUPER_ADMIN')")
	@ResponseStatus(HttpStatus.CREATED)
	public FileUploadResponse uploadFssaiDocument(@RequestParam Long kitchenId, @RequestPart("file") MultipartFile file,
			@AuthenticationPrincipal Jwt jwt) {

		Kitchen kitchen = getAuthorizedKitchen(kitchenId, jwt);

		String oldFileUrl = kitchen.getFssaiLicenseDocumentUrl();
		String newFileUrl = fileStorageService.uploadDocument(file, "documents");

		try {
			kitchen.setFssaiLicenseDocumentUrl(newFileUrl);
			kitchenRepository.saveAndFlush(kitchen);
		} catch (RuntimeException exception) {
			cleanupNewFile(newFileUrl, true);
			throw exception;
		}

		deleteOldFile(oldFileUrl, newFileUrl, true);

		log.info("FSSAI document uploaded successfully. Kitchen ID: {}", kitchenId);

		return buildResponse(file, newFileUrl);
	}

	@GetMapping("/kitchens/{kitchenId}/fssai-document")
	@PreAuthorize("hasAnyRole('KITCHEN_OWNER', 'SUPER_ADMIN')")
	public ResponseEntity<Resource> downloadFssaiDocument(@PathVariable Long kitchenId,
			@AuthenticationPrincipal Jwt jwt) {

		Kitchen kitchen = getAuthorizedKitchen(kitchenId, jwt);

		String documentUrl = kitchen.getFssaiLicenseDocumentUrl();

		if (documentUrl == null || documentUrl.isBlank()) {
			throw new IllegalArgumentException("FSSAI document has not been uploaded");
		}

		Resource resource = fileStorageService.loadFssaiDocument(documentUrl);

		return ResponseEntity.ok().contentType(MediaType.APPLICATION_PDF).cacheControl(CacheControl.noStore())
				.header(HttpHeaders.PRAGMA, "no-cache").header("X-Content-Type-Options", "nosniff")
				.header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"fssai-license.pdf\"").body(resource);
	}

	private Kitchen getAuthorizedKitchen(Long kitchenId, Jwt jwt) {

		if (jwt == null) {
			throw new IllegalArgumentException("Authentication required");
		}

		Object userIdClaim = jwt.getClaim("userId");

		if (userIdClaim == null) {
			throw new IllegalArgumentException("Invalid authentication token");
		}

		Long userId;

		try {
			userId = Long.valueOf(userIdClaim.toString());
		} catch (NumberFormatException exception) {
			throw new IllegalArgumentException("Invalid authentication token");
		}

		String role = jwt.getClaimAsString("role");

		if ("SUPER_ADMIN".equals(role)) {
			return kitchenRepository.findById(kitchenId)
					.orElseThrow(() -> new IllegalArgumentException("Kitchen not found"));
		}

		return kitchenRepository.findByIdAndOwnerId(kitchenId, userId)
				.orElseThrow(() -> new IllegalArgumentException("Kitchen not found or you do not own this kitchen"));
	}

	private void cleanupNewFile(String fileUrl, boolean document) {

		try {
			if (document) {
				fileStorageService.deleteFssaiDocument(fileUrl);
			} else {
				fileStorageService.deleteFile(fileUrl);
			}
		} catch (RuntimeException cleanupException) {
			log.error("Unable to clean up newly uploaded file: {}", fileUrl, cleanupException);
		}
	}

	private void deleteOldFile(String oldFileUrl, String newFileUrl, boolean document) {

		if (oldFileUrl == null || oldFileUrl.isBlank() || oldFileUrl.equals(newFileUrl)) {
			return;
		}

		try {
			if (document) {
				fileStorageService.deleteFssaiDocument(oldFileUrl);
			} else {
				fileStorageService.deleteFile(oldFileUrl);
			}
		} catch (RuntimeException exception) {
			log.warn("Unable to delete previous file: {}", oldFileUrl, exception);
		}
	}

	private FileUploadResponse buildResponse(MultipartFile file, String fileUrl) {

		String originalFilename = file.getOriginalFilename();

		String safeFilename = originalFilename == null ? "uploaded-file" : originalFilename.replace("\\", "/");

		int lastSeparator = safeFilename.lastIndexOf('/');
		safeFilename = safeFilename.substring(lastSeparator + 1);

		return FileUploadResponse.builder().fileName(safeFilename).fileUrl(fileUrl)
				.message("File uploaded successfully").build();
	}
}
