package com.fos.in.modules.fileupload.dto;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class FileUploadResponse {

	private String fileName;
	private String fileUrl;
	private String message;
}