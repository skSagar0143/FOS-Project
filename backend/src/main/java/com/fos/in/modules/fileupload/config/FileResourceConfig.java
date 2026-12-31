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

        registry.addResourceHandler("/uploads/kitchens/**")
                .addResourceLocations(rootPath.resolve("kitchens").toUri().toString());
        registry.addResourceHandler("/uploads/food-items/**")
                .addResourceLocations(rootPath.resolve("food-items").toUri().toString());

        // Only public image folders are mapped. Private documents remain accessible through
        // the authenticated, tenant-scoped download controller.
        registry.addResourceHandler("/uploads/*/kitchens/**")
                .addResourceLocations(rootPath.toUri().toString());
        registry.addResourceHandler("/uploads/*/food-items/**")
                .addResourceLocations(rootPath.toUri().toString());
    }
}
