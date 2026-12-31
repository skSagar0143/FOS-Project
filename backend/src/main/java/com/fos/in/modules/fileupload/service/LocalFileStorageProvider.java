
package com.fos.in.modules.fileupload.service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.LinkOption;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import com.fos.in.modules.fileupload.config.FileStorageProperties;
import com.fos.in.modules.tenant.context.TenantContext;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Component
@RequiredArgsConstructor
@Slf4j
public class LocalFileStorageProvider implements FileStorageProvider {

	private static final Set<String> ALLOWED_FOLDERS = Set.of("kitchens", "food-items", "documents", "temp");

	private static final Set<String> IMAGE_FOLDERS = Set.of("kitchens", "food-items");

	private static final Set<String> DELETE_IMAGE_FOLDERS = Set.of("kitchens", "food-items", "temp");

	private static final Set<String> IMAGE_EXTENSIONS = Set.of(".jpg", ".jpeg", ".png", ".webp");

	private static final Set<String> DOCUMENT_EXTENSIONS = Set.of(".pdf");

	private static final Pattern UUID_FILENAME_PATTERN = Pattern.compile(
			"^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\\.(jpg|jpeg|png|webp|pdf)$");

	private static final Pattern IMAGE_FILENAME_PATTERN = Pattern.compile(
			"^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\\.(jpg|jpeg|png|webp)$");

	private static final Pattern PDF_FILENAME_PATTERN = Pattern
			.compile("^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\\.pdf$");

	private final FileStorageProperties properties;

	@Override
	public String upload(MultipartFile file, String folder) {

		validateFile(file);
		validateFolder(folder);

		String contentType = file.getContentType();
		String extension = getExtension(file.getOriginalFilename());

		if ("documents".equals(folder)) {

			if (contentType == null || !Set.of(properties.getAllowedDocumentTypes()).contains(contentType)
					|| !DOCUMENT_EXTENSIONS.contains(extension)) {

				throw new IllegalArgumentException("Only PDF documents are allowed");
			}

			validateMimeTypeAndExtension(contentType, extension);
			validateFileContent(file, false);

		} else {

			if (!IMAGE_FOLDERS.contains(folder)) {
				throw new IllegalArgumentException("Direct uploads to this folder are not supported");
			}

			if (contentType == null || !Set.of(properties.getAllowedImageTypes()).contains(contentType)
					|| !IMAGE_EXTENSIONS.contains(extension)) {

				throw new IllegalArgumentException("Only JPEG, PNG and WEBP images are allowed");
			}

			validateMimeTypeAndExtension(contentType, extension);
			validateFileContent(file, true);
		}

		return storeFile(file, folder, extension);
	}

	@Override
	public Resource load(String fileUrl) {

		if (fileUrl == null || !fileUrl.matches(
				"/uploads/documents/(?:[a-z0-9-]+/)?[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\\.pdf")) {

			throw new IllegalArgumentException("Invalid document URL");
		}

		try {

			Path filePath = resolveExistingFile(fileUrl, "documents");

			Resource resource = new UrlResource(filePath.toUri());

			if (!resource.exists() || !resource.isReadable()) {
				throw new IllegalArgumentException("Document is not readable");
			}

			return resource;

		} catch (IOException exception) {

			log.error("Unable to load local document", exception);

			throw new IllegalStateException("Unable to load document", exception);
		}
	}

	@Override
	public void delete(String fileUrl) {
        StoragePath storagePath = parseStoragePath(fileUrl, null);
        String folder = storagePath.folder();
        String filename = storagePath.filename();
        boolean validImage = DELETE_IMAGE_FOLDERS.contains(folder)
                && IMAGE_FILENAME_PATTERN.matcher(filename).matches();
        boolean validDocument = "documents".equals(folder) && PDF_FILENAME_PATTERN.matcher(filename).matches();
        if (!validImage && !validDocument) {
            throw new IllegalArgumentException("Invalid file path or filename");
        }
        try {
            Path filePath = resolveExistingFile(fileUrl, folder);
            Files.deleteIfExists(filePath);
            log.info("Local file deleted for tenant {} from folder {}", storagePath.tenantId(), folder);
        } catch (IOException exception) {
            log.error("Local file deletion failed", exception);
            throw new IllegalStateException("Unable to delete file", exception);
        }
    }

	private String storeFile(MultipartFile file, String folder, String extension) {

		try {

			Path rootPath = properties.getLocation().toAbsolutePath().normalize();

			Files.createDirectories(rootPath);

			if (Files.isSymbolicLink(rootPath) || !Files.isDirectory(rootPath, LinkOption.NOFOLLOW_LINKS)) {

				throw new IllegalArgumentException("Invalid storage directory");
			}

			Path realRoot = rootPath.toRealPath();

			String tenantId = requireTenantId();
			Path uploadDirectory = rootPath.resolve(folder).resolve(tenantId).normalize();

			if (!uploadDirectory.startsWith(rootPath)) {
				throw new IllegalArgumentException("Invalid upload directory");
			}

			Files.createDirectories(uploadDirectory);

			if (Files.isSymbolicLink(uploadDirectory)
					|| !Files.isDirectory(uploadDirectory, LinkOption.NOFOLLOW_LINKS)) {

				throw new IllegalArgumentException("Invalid upload directory");
			}

			Path realDirectory = uploadDirectory.toRealPath();

			if (!realDirectory.startsWith(realRoot)) {
				throw new IllegalArgumentException("Invalid upload directory");
			}

			String filename = UUID.randomUUID() + extension;

			Path destination = realDirectory.resolve(filename).normalize();

			if (!destination.startsWith(realDirectory) || Files.exists(destination, LinkOption.NOFOLLOW_LINKS)) {

				throw new IllegalStateException("Unable to create a unique file destination");
			}

			try (InputStream inputStream = file.getInputStream()) {
				Files.copy(inputStream, destination);
			}

			log.info("File uploaded locally to folder: {}", folder);

			return "/uploads/" + folder + "/" + tenantId + "/" + filename;

		} catch (IOException exception) {

			log.error("Local file upload failed", exception);

			throw new IllegalStateException("Unable to upload file", exception);
		}
	}

	private Path resolveExistingFile(String fileUrl, String expectedFolder) throws IOException {
        StoragePath storagePath = parseStoragePath(fileUrl, expectedFolder);
        Path rootPath = properties.getLocation().toAbsolutePath().normalize();
        if (!Files.exists(rootPath, LinkOption.NOFOLLOW_LINKS) || Files.isSymbolicLink(rootPath)
                || !Files.isDirectory(rootPath, LinkOption.NOFOLLOW_LINKS)) {
            throw new IllegalArgumentException("Invalid storage directory");
        }
        Path directory = storagePath.legacy()
                ? rootPath.resolve(storagePath.folder()).normalize()
                : rootPath.resolve(storagePath.folder()).resolve(storagePath.tenantId()).normalize();
        if (!directory.startsWith(rootPath) || !Files.exists(directory, LinkOption.NOFOLLOW_LINKS)
                || Files.isSymbolicLink(directory) || !Files.isDirectory(directory, LinkOption.NOFOLLOW_LINKS)) {
            throw new IllegalArgumentException("Invalid file directory");
        }
        Path realRoot = rootPath.toRealPath();
        Path realDirectory = directory.toRealPath();
        if (!realDirectory.startsWith(realRoot)) {
            throw new IllegalArgumentException("Invalid file directory");
        }
        Path filePath = realDirectory.resolve(storagePath.filename()).normalize();
        if (!filePath.startsWith(realDirectory) || Files.isSymbolicLink(filePath)
                || !Files.isRegularFile(filePath, LinkOption.NOFOLLOW_LINKS)) {
            throw new IllegalArgumentException("File not found");
        }
        return filePath;
    }

    private StoragePath parseStoragePath(String fileUrl, String expectedFolder) {
        if (fileUrl == null || !fileUrl.startsWith("/uploads/")) {
            throw new IllegalArgumentException("Invalid file URL");
        }
        String[] parts = fileUrl.substring("/uploads/".length()).split("/", -1);
        String tenantId;
        String folder;
        String filename;
        boolean legacy;
        if (parts.length == 3) {
            folder = parts[0];
            tenantId = parts[1];
            filename = parts[2];
            legacy = false;
            if (!tenantId.equals(requireTenantId())) {
                throw new IllegalArgumentException("File belongs to a different restaurant");
            }
        } else if (parts.length == 2 && "ts-kitchen".equals(requireTenantId())) {
            folder = parts[0];
            tenantId = "ts-kitchen";
            filename = parts[1];
            legacy = true;
        } else {
            throw new IllegalArgumentException("Invalid file URL");
        }
        if (!ALLOWED_FOLDERS.contains(folder) || (expectedFolder != null && !expectedFolder.equals(folder))
                || filename.isBlank()) {
            throw new IllegalArgumentException("Invalid file URL");
        }
        return new StoragePath(tenantId, folder, filename, legacy);
    }

    private String requireTenantId() {
        String tenantId = TenantContext.getTenantId();
        if (tenantId == null || tenantId.isBlank() || "__platform__".equals(tenantId)
                || "__no_tenant__".equals(tenantId) || !tenantId.matches("[a-z0-9][a-z0-9-]{0,63}")) {
            throw new IllegalStateException("A valid restaurant tenant context is required for file storage");
        }
        return tenantId;
    }

    private record StoragePath(String tenantId, String folder, String filename, boolean legacy) {}

	private void validateFile(MultipartFile file) {

		if (file == null || file.isEmpty()) {
			throw new IllegalArgumentException("Please select a file");
		}

		if (file.getSize() > properties.getMaxFileSize()) {
			throw new IllegalArgumentException("File size exceeds the maximum allowed size");
		}

		String filename = file.getOriginalFilename();

		if (filename == null || filename.isBlank() || filename.contains("/") || filename.contains("\\")
				|| filename.contains("..") || !StringUtils.cleanPath(filename).equals(filename)
				|| filename.chars().anyMatch(Character::isISOControl)) {

			throw new IllegalArgumentException("Invalid filename");
		}
	}

	private void validateFolder(String folder) {

		if (folder == null || !ALLOWED_FOLDERS.contains(folder)) {
			throw new IllegalArgumentException("Invalid upload folder");
		}
	}

	private String getExtension(String filename) {

		if (filename == null || filename.isBlank()) {
			throw new IllegalArgumentException("Filename is required");
		}

		int index = filename.lastIndexOf('.');

		if (index < 0 || index == filename.length() - 1) {
			throw new IllegalArgumentException("File extension is required");
		}

		String extension = filename.substring(index).toLowerCase(Locale.ROOT);

		if (!IMAGE_EXTENSIONS.contains(extension) && !DOCUMENT_EXTENSIONS.contains(extension)) {

			throw new IllegalArgumentException("Unsupported file extension");
		}

		return extension;
	}

	private void validateMimeTypeAndExtension(String contentType, String extension) {

		boolean valid = switch (contentType) {
		case "image/jpeg" -> ".jpg".equals(extension) || ".jpeg".equals(extension);
		case "image/png" -> ".png".equals(extension);
		case "image/webp" -> ".webp".equals(extension);
		case "application/pdf" -> ".pdf".equals(extension);
		default -> false;
		};

		if (!valid) {
			throw new IllegalArgumentException("File extension does not match the content type");
		}
	}

	private void validateFileContent(MultipartFile file, boolean image) {

		try (InputStream inputStream = file.getInputStream()) {

			byte[] header = inputStream.readNBytes(12);

			if (image) {

				boolean jpeg = header.length >= 3 && (header[0] & 0xFF) == 0xFF && (header[1] & 0xFF) == 0xD8
						&& (header[2] & 0xFF) == 0xFF;

				byte[] pngSignature = { (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A };

				boolean png = header.length >= 8 && Arrays.equals(Arrays.copyOf(header, 8), pngSignature);

				boolean webp = header.length >= 12 && header[0] == 'R' && header[1] == 'I' && header[2] == 'F'
						&& header[3] == 'F' && header[8] == 'W' && header[9] == 'E' && header[10] == 'B'
						&& header[11] == 'P';

				if (!jpeg && !png && !webp) {
					throw new IllegalArgumentException("Invalid image file content");
				}

			} else {

				byte[] pdfSignature = "%PDF-".getBytes(StandardCharsets.US_ASCII);

				boolean pdf = header.length >= pdfSignature.length
						&& Arrays.equals(Arrays.copyOf(header, pdfSignature.length), pdfSignature);

				if (!pdf) {
					throw new IllegalArgumentException("Invalid PDF document content");
				}
			}

		} catch (IOException exception) {

			log.error("File content validation failed", exception);

			throw new IllegalStateException("Unable to validate uploaded file", exception);
		}
	}
}
