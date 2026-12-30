
package com.fos.in.modules.fileupload.config;

import java.nio.file.Path;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Component
@ConfigurationProperties(prefix = "app.file-storage")
public class FileStorageProperties {

	private Path location = Path.of("uploads");

	private long maxFileSize = 10 * 1024 * 1024;

	private String[] allowedImageTypes = { "image/jpeg", "image/png", "image/webp" };

	private String[] allowedDocumentTypes = { "application/pdf" };

	// Storage provider selection
	private String imageProvider = "local";

	private String documentProvider = "local";

	// Cloudinary configuration
	private Cloudinary cloudinary = new Cloudinary();

	// AWS S3 configuration
	private S3 s3 = new S3();

	@Getter
	@Setter
	public static class Cloudinary {

		private String cloudName;

		private String apiKey;

		private String apiSecret;
	}

	@Getter
	@Setter
	public static class S3 {

		private String bucket;

		private String region;

		private String accessKey;

		private String secretKey;
	}
}
