package com.fos.in.modules.fileupload.service;

import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

public interface FileStorageService {

	String uploadImage(MultipartFile file, String folder);

	String uploadDocument(MultipartFile file, String folder);

	Resource loadFssaiDocument(String fileUrl);

	void deleteFile(String fileUrl);

	void deleteFssaiDocument(String fileUrl);

}
