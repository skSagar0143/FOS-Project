
package com.fos.in.modules.fileupload.config;

import java.nio.file.Path;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import lombok.RequiredArgsConstructor;

@Configuration
@RequiredArgsConstructor
public class FileResourceConfig implements WebMvcConfigurer {

	private final FileStorageProperties properties;

	@Override
	public void addResourceHandlers(ResourceHandlerRegistry registry) {

		Path rootPath = properties.getLocation().toAbsolutePath().normalize();

		String kitchenImagesPath = rootPath.resolve("kitchens").toUri().toString();

		String foodImagesPath = rootPath.resolve("food-items").toUri().toString();

		registry.addResourceHandler("/uploads/kitchens/**").addResourceLocations(kitchenImagesPath);

		registry.addResourceHandler("/uploads/food-items/**").addResourceLocations(foodImagesPath);
	}
}
