
package com.fos.in.modules.fileupload.service;

import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

public interface FileStorageProvider {

    String upload(MultipartFile file, String folder);

    Resource load(String fileUrl);

    void delete(String fileUrl);
}
