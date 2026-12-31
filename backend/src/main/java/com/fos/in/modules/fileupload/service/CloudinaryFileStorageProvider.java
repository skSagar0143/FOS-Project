
package com.fos.in.modules.fileupload.service;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.util.Arrays;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.core.io.Resource;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import com.fos.in.modules.fileupload.config.FileStorageProperties;
import com.fos.in.modules.tenant.context.TenantContext;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Component
@RequiredArgsConstructor
@Slf4j
public class CloudinaryFileStorageProvider implements FileStorageProvider {

	private static final Set<String> ALLOWED_FOLDERS = Set.of("kitchens", "food-items");

	private static final Set<String> ALLOWED_TYPES = Set.of("image/jpeg", "image/png", "image/webp");

	private static final Set<String> ALLOWED_EXTENSIONS = Set.of("jpg", "jpeg", "png", "webp");

	private final Cloudinary cloudinary;
	private final FileStorageProperties properties;

	@Override
	public String upload(MultipartFile file, String folder) {

		validateImage(file, folder);

		try {
			byte[] bytes = file.getBytes();

			String tenantId = requireTenantId();
            String publicId = UUID.randomUUID().toString();
            String tenantFolder = folder + "/" + tenantId;

            Map<?, ?> result = cloudinary.uploader().upload(bytes, ObjectUtils.asMap("folder", tenantFolder, "public_id",
                    publicId, "resource_type", "image", "overwrite", false));

			Object secureUrl = result.get("secure_url");

			if (secureUrl == null || secureUrl.toString().isBlank()) {
				throw new IllegalStateException("Cloudinary did not return an image URL");
			}

			log.info("Image uploaded successfully to Cloudinary: {}", folder);

			return secureUrl.toString();

		} catch (IOException exception) {

			log.error("Cloudinary image upload failed", exception);

			throw new IllegalStateException("Unable to upload image to Cloudinary", exception);
		}
	}

	@Override
	public Resource load(String fileUrl) {

		throw new UnsupportedOperationException("Cloudinary provider does not support private document downloads");
	}

	@Override
	public void delete(String fileUrl) {

		String publicId = extractPublicId(fileUrl);

		try {
			Map<?, ?> result = cloudinary.uploader().destroy(publicId, ObjectUtils.asMap("resource_type", "image"));

			Object deletionResult = result.get("result");

			if (!"ok".equals(deletionResult) && !"not found".equals(deletionResult)) {

				throw new IllegalStateException("Cloudinary image deletion was unsuccessful");
			}

			log.info("Cloudinary image deleted successfully: {}", publicId);

		} catch (IOException exception) {

			log.error("Cloudinary image deletion failed: {}", publicId, exception);

			throw new IllegalStateException("Unable to delete Cloudinary image", exception);
		}
	}

	private void validateImage(MultipartFile file, String folder) {

		if (folder == null || !ALLOWED_FOLDERS.contains(folder)) {
			throw new IllegalArgumentException("Invalid image folder");
		}

		if (file == null || file.isEmpty()) {
			throw new IllegalArgumentException("Please select an image");
		}

		if (file.getSize() > properties.getMaxFileSize()) {
			throw new IllegalArgumentException("File size exceeds the maximum allowed size");
		}

		String filename = file.getOriginalFilename();

		if (filename == null || filename.isBlank() || filename.contains("/") || filename.contains("\\")
				|| filename.contains("..")) {

			throw new IllegalArgumentException("Invalid filename");
		}

		String contentType = file.getContentType();

		if (contentType == null || !ALLOWED_TYPES.contains(contentType)) {
			throw new IllegalArgumentException("Only JPEG, PNG and WEBP images are allowed");
		}

		int dotIndex = filename.lastIndexOf('.');

		if (dotIndex <= 0 || dotIndex == filename.length() - 1) {
			throw new IllegalArgumentException("Invalid image extension");
		}

		String extension = filename.substring(dotIndex + 1).toLowerCase(Locale.ROOT);

		boolean validExtension = switch (contentType) {
		case "image/jpeg" -> extension.equals("jpg") || extension.equals("jpeg");
		case "image/png" -> extension.equals("png");
		case "image/webp" -> extension.equals("webp");
		default -> false;
		};

		if (!validExtension) {
			throw new IllegalArgumentException("File extension does not match image content type");
		}

		validateImageSignature(file, contentType);
	}

	private void validateImageSignature(MultipartFile file, String contentType) {

		try (InputStream inputStream = file.getInputStream()) {

			byte[] header = inputStream.readNBytes(12);

			boolean jpeg = header.length >= 3 && (header[0] & 0xFF) == 0xFF && (header[1] & 0xFF) == 0xD8
					&& (header[2] & 0xFF) == 0xFF;

			byte[] pngSignature = { (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A };

			boolean png = header.length >= 8 && Arrays.equals(Arrays.copyOf(header, 8), pngSignature);

			boolean webp = header.length >= 12 && header[0] == 'R' && header[1] == 'I' && header[2] == 'F'
					&& header[3] == 'F' && header[8] == 'W' && header[9] == 'E' && header[10] == 'B'
					&& header[11] == 'P';

			boolean validSignature = switch (contentType) {
			case "image/jpeg" -> jpeg;
			case "image/png" -> png;
			case "image/webp" -> webp;
			default -> false;
			};

			if (!validSignature) {
				throw new IllegalArgumentException("Image content does not match its declared file type");
			}

		} catch (IOException exception) {

			log.error("Cloudinary image validation failed", exception);

			throw new IllegalStateException("Unable to validate image", exception);
		}
	}

    private String requireTenantId() {
        String tenantId = TenantContext.getTenantId();
        if (tenantId == null || tenantId.isBlank() || "__platform__".equals(tenantId)
                || "__no_tenant__".equals(tenantId) || !tenantId.matches("[a-z0-9][a-z0-9-]{0,63}")) {
            throw new IllegalStateException("A valid restaurant tenant context is required for file storage");
        }
        return tenantId;
    }

	private String extractPublicId(String fileUrl) {

		try {
			URI uri = URI.create(fileUrl);

			if (!"https".equalsIgnoreCase(uri.getScheme()) || !"res.cloudinary.com".equalsIgnoreCase(uri.getHost())
					|| uri.getPort() != -1 || uri.getUserInfo() != null || uri.getQuery() != null
					|| uri.getFragment() != null) {

				throw new IllegalArgumentException("Invalid Cloudinary URL");
			}

			String cloudName = properties.getCloudinary().getCloudName();

			if (cloudName == null || cloudName.isBlank()) {
				throw new IllegalStateException("Cloudinary cloud name is not configured");
			}

			String path = uri.getPath();

			String expectedPrefix = "/" + cloudName + "/image/upload/";

			if (path == null || !path.startsWith(expectedPrefix)) {
				throw new IllegalArgumentException("Invalid Cloudinary image URL");
			}

			String publicIdPath = path.substring(expectedPrefix.length());

			if (publicIdPath.matches("^v[0-9]+/.+")) {
				publicIdPath = publicIdPath.substring(publicIdPath.indexOf('/') + 1);
			}

			int extensionIndex = publicIdPath.lastIndexOf('.');

			if (extensionIndex <= 0) {
				throw new IllegalArgumentException("Invalid Cloudinary image path");
			}

			String extension = publicIdPath.substring(extensionIndex + 1).toLowerCase(Locale.ROOT);

			if (!ALLOWED_EXTENSIONS.contains(extension)) {
				throw new IllegalArgumentException("Unsupported Cloudinary image extension");
			}

			String publicId = publicIdPath.substring(0, extensionIndex);

			String tenantId = requireTenantId();
            String uuidPattern = "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}";
            boolean tenantScoped = publicId.matches("(kitchens|food-items)/"
                    + java.util.regex.Pattern.quote(tenantId) + "/" + uuidPattern);
            boolean legacyTsKitchen = "ts-kitchen".equals(tenantId)
                    && publicId.matches("(kitchens|food-items)/" + uuidPattern);
            if (!tenantScoped && !legacyTsKitchen) {
                throw new IllegalArgumentException("Cloudinary image belongs to a different restaurant");
            }

			return publicId;

		} catch (IllegalArgumentException exception) {

			throw new IllegalArgumentException("Invalid Cloudinary image URL", exception);
		}
	}
}
