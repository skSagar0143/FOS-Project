
package com.fos.in.modules.fileupload.config;

import java.util.HashMap;
import java.util.Map;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.cloudinary.Cloudinary;

import lombok.RequiredArgsConstructor;

@Configuration
@RequiredArgsConstructor
public class CloudinaryConfig {

	private final FileStorageProperties properties;

	@Bean
	public Cloudinary cloudinary() {

		Map<String, String> config = new HashMap<>();

		config.put("cloud_name", properties.getCloudinary().getCloudName());

		config.put("api_key", properties.getCloudinary().getApiKey());

		config.put("api_secret", properties.getCloudinary().getApiSecret());

		return new Cloudinary(config);
	}
}
