package com.fos.in.modules.fileupload.service;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.fos.in.modules.fileupload.config.FileStorageProperties;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class FileStorageServiceImpl implements FileStorageService {

	private final LocalFileStorageProvider localProvider;
	private final CloudinaryFileStorageProvider cloudinaryProvider;
	private final ObjectProvider<S3FileStorageProvider> s3Provider;
	private final FileStorageProperties properties;

	@Override
	public String uploadImage(MultipartFile file, String folder) {

		String provider = properties.getImageProvider();

		return switch (provider.toLowerCase()) {
		case "local" -> localProvider.upload(file, folder);
		case "cloudinary" -> cloudinaryProvider.upload(file, folder);
		default -> throw new IllegalStateException("Unsupported image storage provider: " + provider);
		};
	}

	@Override
	public String uploadDocument(MultipartFile file, String folder) {

		String provider = properties.getDocumentProvider();

		return switch (provider.toLowerCase()) {
		case "local" -> localProvider.upload(file, folder);
		case "s3" -> getS3Provider().upload(file, folder);
		default -> throw new IllegalStateException("Unsupported document storage provider: " + provider);
		};
	}

	@Override
	public Resource loadFssaiDocument(String fileUrl) {

		if (fileUrl == null || fileUrl.isBlank()) {
			throw new IllegalArgumentException("Document reference is required");
		}

		if (fileUrl.startsWith("s3://")) {
			return getS3Provider().load(fileUrl);
		}

		if (fileUrl.startsWith("/uploads/")) {
			return localProvider.load(fileUrl);
		}

		throw new IllegalArgumentException("Unsupported document reference");
	}

	@Override
	public void deleteFile(String fileUrl) {

		if (fileUrl == null || fileUrl.isBlank()) {
			throw new IllegalArgumentException("File URL is required");
		}

		if (fileUrl.startsWith("/uploads/")) {
			localProvider.delete(fileUrl);
			return;
		}

		if (fileUrl.startsWith("https://res.cloudinary.com/")) {
			cloudinaryProvider.delete(fileUrl);
			return;
		}

		if (fileUrl.startsWith("s3://")) {
			getS3Provider().delete(fileUrl);
			return;
		}

		throw new IllegalArgumentException("Unsupported file reference");
	}

	@Override
	public void deleteFssaiDocument(String fileUrl) {

		if (fileUrl == null || fileUrl.isBlank()) {
			return;
		}

		if (fileUrl.startsWith("s3://")) {
			getS3Provider().delete(fileUrl);
			return;
		}

		if (fileUrl.startsWith("/uploads/")) {
			localProvider.delete(fileUrl);
			return;
		}

		throw new IllegalArgumentException("Unsupported document reference");
	}

	private S3FileStorageProvider getS3Provider() {

		S3FileStorageProvider provider = s3Provider.getIfAvailable();

		if (provider == null) {
			throw new IllegalStateException("S3 provider is unavailable. Check document-provider configuration.");
		}

		return provider;
	}
}
