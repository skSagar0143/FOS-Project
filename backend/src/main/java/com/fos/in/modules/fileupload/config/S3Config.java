
package com.fos.in.modules.fileupload.config;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.fos.in.modules.fileupload.config.FileStorageProperties.S3;

import lombok.RequiredArgsConstructor;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.AwsCredentialsProvider;
import software.amazon.awssdk.auth.credentials.DefaultCredentialsProvider;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;

@Configuration
@RequiredArgsConstructor
@ConditionalOnProperty(prefix = "app.file-storage", name = "document-provider", havingValue = "s3")
public class S3Config {

	private final FileStorageProperties properties;

	@Bean
	public S3Client s3Client() {

		S3 s3 = properties.getS3();

		if (s3.getRegion() == null || s3.getRegion().isBlank()) {
			throw new IllegalStateException("AWS S3 region is required");
		}

		AwsCredentialsProvider credentialsProvider;

		if (s3.getAccessKey() != null && !s3.getAccessKey().isBlank() && s3.getSecretKey() != null
				&& !s3.getSecretKey().isBlank()) {

			AwsBasicCredentials credentials = AwsBasicCredentials.create(s3.getAccessKey(), s3.getSecretKey());

			credentialsProvider = StaticCredentialsProvider.create(credentials);

		} else {
			credentialsProvider = DefaultCredentialsProvider.create();
		}

		return S3Client.builder().region(Region.of(s3.getRegion())).credentialsProvider(credentialsProvider).build();
	}
}
