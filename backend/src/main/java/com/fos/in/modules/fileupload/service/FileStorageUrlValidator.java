
package com.fos.in.modules.fileupload.service;

import java.net.URI;
import java.util.regex.Pattern;

import org.springframework.stereotype.Component;

import com.fos.in.modules.fileupload.config.FileStorageProperties;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class FileStorageUrlValidator {

	private static final Pattern LOCAL_IMAGE_PATTERN = Pattern.compile(
			"^/uploads/(kitchens|food-items)/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\\.(jpg|jpeg|png|webp)$");

	private static final Pattern CLOUDINARY_PATH_PATTERN = Pattern.compile(
			"^/(?:v[0-9]+/)?(kitchens|food-items)/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\\.(jpg|jpeg|png|webp)$");

	private static final Pattern CLOUDINARY_NAME_PATTERN = Pattern.compile("^[a-zA-Z0-9_-]+$");

	private final FileStorageProperties properties;

	public boolean isValidKitchenImageUrl(String imageUrl) {
		return isValidImageUrl(imageUrl, "kitchens");
	}

	public boolean isValidFoodItemImageUrl(String imageUrl) {
		return isValidImageUrl(imageUrl, "food-items");
	}

	private boolean isValidImageUrl(String imageUrl, String expectedFolder) {

		if (imageUrl == null || imageUrl.isBlank()) {
			return false;
		}

		if (LOCAL_IMAGE_PATTERN.matcher(imageUrl).matches()) {
			return imageUrl.startsWith("/uploads/" + expectedFolder + "/");
		}

		try {

			URI uri = URI.create(imageUrl);

			if (!"https".equalsIgnoreCase(uri.getScheme()) || !"res.cloudinary.com".equalsIgnoreCase(uri.getHost())
					|| uri.getPort() != -1 || uri.getUserInfo() != null || uri.getQuery() != null
					|| uri.getFragment() != null) {

				return false;
			}

			String cloudName = properties.getCloudinary().getCloudName();

			if (cloudName == null || cloudName.isBlank() || !CLOUDINARY_NAME_PATTERN.matcher(cloudName).matches()) {

				return false;
			}

			String path = uri.getPath();

			String expectedPrefix = "/" + cloudName + "/image/upload";

			if (path == null || !path.startsWith(expectedPrefix + "/")) {

				return false;
			}

			String remainingPath = path.substring(expectedPrefix.length());

			if (!CLOUDINARY_PATH_PATTERN.matcher(remainingPath).matches()) {
				return false;
			}

			return remainingPath.startsWith("/" + expectedFolder + "/");

		} catch (IllegalArgumentException exception) {
			return false;
		}
	}
}
