
package com.fos.in.modules.fileupload.service;

import java.io.IOException;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Pattern;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.InputStreamResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import com.fos.in.modules.fileupload.config.FileStorageProperties;
import com.fos.in.modules.tenant.context.TenantContext;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import software.amazon.awssdk.core.ResponseInputStream;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

@Component
@RequiredArgsConstructor
@Slf4j
@ConditionalOnProperty(prefix = "app.file-storage", name = "document-provider", havingValue = "s3")
public class S3FileStorageProvider implements FileStorageProvider {

	private static final Pattern SAFE_PDF_FILENAME = Pattern.compile("^[a-zA-Z0-9][a-zA-Z0-9 _().-]{0,145}\\.pdf$",
			Pattern.CASE_INSENSITIVE);

	private static final Pattern PDF_KEY_PATTERN = Pattern
			.compile("^documents/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\\.pdf$");

	private final S3Client s3Client;
	private final FileStorageProperties properties;

	@Override
	public String upload(MultipartFile file, String folder) {

		if (!"documents".equals(folder)) {
			throw new IllegalArgumentException("Invalid document folder");
		}

		if (file == null || file.isEmpty()) {
			throw new IllegalArgumentException("Please select a PDF document");
		}

		if (file.getSize() > properties.getMaxFileSize()) {
			throw new IllegalArgumentException("File size exceeds the allowed limit");
		}

		String contentType = file.getContentType();

		if (!"application/pdf".equalsIgnoreCase(contentType)) {
			throw new IllegalArgumentException("Only PDF files are allowed");
		}

		validateOriginalFilename(file.getOriginalFilename());

		try {

			byte[] bytes = file.getBytes();

			validatePdfSignature(bytes);

			String bucket = getBucket();
			String key = "documents/" + requireTenantId() + "/" + UUID.randomUUID() + ".pdf";

			PutObjectRequest request = PutObjectRequest.builder().bucket(bucket).key(key).contentType("application/pdf")
					.build();

			s3Client.putObject(request, RequestBody.fromBytes(bytes));

			log.info("PDF uploaded to S3: {}", key);

			return "s3://" + bucket + "/" + key;

		} catch (IOException exception) {

			log.error("Unable to read PDF before S3 upload", exception);

			throw new IllegalStateException("Unable to read PDF file", exception);
		} catch (RuntimeException exception) {

			log.error("S3 PDF upload failed", exception);

			throw exception;
		}
	}

	@Override
	public Resource load(String fileUrl) {

		S3FileReference reference = parseReference(fileUrl);

		try {

			GetObjectRequest request = GetObjectRequest.builder().bucket(reference.bucket()).key(reference.key())
					.build();

			ResponseInputStream<GetObjectResponse> response = s3Client.getObject(request);

			return new InputStreamResource(response);

		} catch (RuntimeException exception) {

			log.error("S3 PDF download failed for key: {}", reference.key(), exception);

			throw new IllegalStateException("Unable to load document from storage", exception);
		}
	}

	@Override
	public void delete(String fileUrl) {

		S3FileReference reference = parseReference(fileUrl);

		try {

			DeleteObjectRequest request = DeleteObjectRequest.builder().bucket(reference.bucket()).key(reference.key())
					.build();

			s3Client.deleteObject(request);

			log.info("PDF deleted from S3: {}", reference.key());

		} catch (RuntimeException exception) {

			log.error("S3 PDF deletion failed for key: {}", reference.key(), exception);

			throw new IllegalStateException("Unable to delete document from storage", exception);
		}
	}

	private void validateOriginalFilename(String filename) {

		if (filename == null || filename.isBlank() || filename.contains("/") || filename.contains("\\")
				|| filename.contains("..") || filename.chars().anyMatch(Character::isISOControl)
				|| !SAFE_PDF_FILENAME.matcher(filename).matches()) {

			throw new IllegalArgumentException("Invalid PDF filename");
		}

		if (!filename.toLowerCase(Locale.ROOT).endsWith(".pdf")) {
			throw new IllegalArgumentException("Only PDF files are allowed");
		}
	}

	private void validatePdfSignature(byte[] bytes) {

		byte[] signature = { '%', 'P', 'D', 'F', '-' };

		if (bytes == null || bytes.length < signature.length) {

			throw new IllegalArgumentException("Invalid PDF file content");
		}

		for (int index = 0; index < signature.length; index++) {

			if (bytes[index] != signature[index]) {
				throw new IllegalArgumentException("Invalid PDF file content");
			}
		}
	}

	private String getBucket() {

		String bucket = properties.getS3().getBucket();

		if (bucket == null || bucket.isBlank() || bucket.contains("/") || bucket.contains("\\")
				|| bucket.contains("..")) {

			throw new IllegalStateException("AWS S3 bucket is not configured correctly");
		}

		return bucket;
	}

    private String requireTenantId() {
        String tenantId = TenantContext.getTenantId();
        if (tenantId == null || tenantId.isBlank() || "__platform__".equals(tenantId)
                || "__no_tenant__".equals(tenantId) || !tenantId.matches("[a-z0-9][a-z0-9-]{0,63}")) {
            throw new IllegalStateException("A valid restaurant tenant context is required for file storage");
        }
        return tenantId;
    }

	private S3FileReference parseReference(String fileUrl) {

		if (fileUrl == null || fileUrl.isBlank()) {
			throw new IllegalArgumentException("S3 file reference is required");
		}

		String bucket = getBucket();
		String prefix = "s3://" + bucket + "/";

		if (!fileUrl.startsWith(prefix)) {
			throw new IllegalArgumentException("Invalid S3 file reference");
		}

		String key = fileUrl.substring(prefix.length());

		String tenantId = requireTenantId();
        boolean tenantScoped = key.matches("documents/" + java.util.regex.Pattern.quote(tenantId)
                + "/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\\.pdf");
        boolean legacyTsKitchen = "ts-kitchen".equals(tenantId) && PDF_KEY_PATTERN.matcher(key).matches();
        if (!tenantScoped && !legacyTsKitchen) {
            throw new IllegalArgumentException("S3 document belongs to a different restaurant");
        }

		return new S3FileReference(bucket, key);
	}

	private record S3FileReference(String bucket, String key) {
	}
}
