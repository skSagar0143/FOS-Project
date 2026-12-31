package com.fos.in.modules.fileupload.service;

import java.net.URI;
import java.util.regex.Pattern;

import org.springframework.stereotype.Component;

import com.fos.in.modules.fileupload.config.FileStorageProperties;
import com.fos.in.modules.tenant.context.TenantContext;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class FileStorageUrlValidator {

    private static final Pattern CLOUDINARY_NAME_PATTERN = Pattern.compile("^[a-zA-Z0-9_-]+$");
    private static final Pattern IMAGE_FILENAME_PATTERN = Pattern.compile(
            "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\\.(jpg|jpeg|png|webp)$");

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

        String tenantId = TenantContext.getTenantId();
        if (tenantId == null || !tenantId.matches("[a-z0-9][a-z0-9-]{0,63}")) {
            return false;
        }

        String scopedLocalPrefix = "/uploads/" + expectedFolder + "/" + tenantId + "/";
        if (imageUrl.startsWith(scopedLocalPrefix)
                && IMAGE_FILENAME_PATTERN.matcher(imageUrl.substring(scopedLocalPrefix.length())).matches()) {
            return true;
        }

        String legacyLocalPrefix = "/uploads/" + expectedFolder + "/";
        if ("ts-kitchen".equals(tenantId) && imageUrl.startsWith(legacyLocalPrefix)
                && IMAGE_FILENAME_PATTERN.matcher(imageUrl.substring(legacyLocalPrefix.length())).matches()) {
            return true;
        }

        try {
            URI uri = URI.create(imageUrl);
            if (!"https".equalsIgnoreCase(uri.getScheme()) || !"res.cloudinary.com".equalsIgnoreCase(uri.getHost())
                    || uri.getPort() != -1 || uri.getUserInfo() != null || uri.getQuery() != null
                    || uri.getFragment() != null) {
                return false;
            }

            String cloudName = properties.getCloudinary().getCloudName();
            if (cloudName == null || cloudName.isBlank()
                    || !CLOUDINARY_NAME_PATTERN.matcher(cloudName).matches()) {
                return false;
            }

            String path = uri.getPath();
            String expectedPrefix = "/" + cloudName + "/image/upload/";
            if (path == null || !path.startsWith(expectedPrefix)) {
                return false;
            }

            String remainingPath = path.substring(expectedPrefix.length());
            if (remainingPath.matches("^v[0-9]+/.+")) {
                remainingPath = remainingPath.substring(remainingPath.indexOf('/') + 1);
            }

            String scopedCloudinaryPrefix = expectedFolder + "/" + tenantId + "/";
            if (remainingPath.startsWith(scopedCloudinaryPrefix)
                    && IMAGE_FILENAME_PATTERN.matcher(remainingPath.substring(scopedCloudinaryPrefix.length())).matches()) {
                return true;
            }

            String legacyCloudinaryPrefix = expectedFolder + "/";
            return "ts-kitchen".equals(tenantId) && remainingPath.startsWith(legacyCloudinaryPrefix)
                    && IMAGE_FILENAME_PATTERN.matcher(remainingPath.substring(legacyCloudinaryPrefix.length())).matches();
        } catch (IllegalArgumentException exception) {
            return false;
        }
    }
}
