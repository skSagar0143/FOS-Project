package com.fos.in.modules.fileupload.service;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.file.Files;
import java.nio.file.Path;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;

import com.fos.in.modules.fileupload.config.FileStorageProperties;
import com.fos.in.modules.tenant.context.TenantContext;

class LocalFileStorageProviderTenantIsolationTest {

    @TempDir
    Path tempDirectory;

    @AfterEach
    void clearTenantContext() {
        TenantContext.clear();
    }

    @Test
    void storesImagesInsideTheActiveTenantDirectory() {
        TenantContext.setTenantId("restaurant-a");
        FileStorageProperties properties = new FileStorageProperties();
        properties.setLocation(tempDirectory);
        LocalFileStorageProvider provider = new LocalFileStorageProvider(properties);
        byte[] pngHeader = new byte[] {
                (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A
        };
        MockMultipartFile file = new MockMultipartFile("file", "logo.png", "image/png", pngHeader);

        String fileUrl = provider.upload(file, "kitchens");

        assertTrue(fileUrl.startsWith("/uploads/kitchens/restaurant-a/"));
        assertTrue(Files.exists(tempDirectory.resolve("kitchens/restaurant-a")
                .resolve(fileUrl.substring(fileUrl.lastIndexOf('/') + 1))));
    }

    @Test
    void preventsAnotherTenantFromDeletingTheFile() {
        TenantContext.setTenantId("restaurant-a");
        FileStorageProperties properties = new FileStorageProperties();
        properties.setLocation(tempDirectory);
        LocalFileStorageProvider provider = new LocalFileStorageProvider(properties);
        byte[] pngHeader = new byte[] {
                (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A
        };
        MockMultipartFile file = new MockMultipartFile("file", "logo.png", "image/png", pngHeader);
        String fileUrl = provider.upload(file, "kitchens");
        Path storedFile = tempDirectory.resolve("kitchens/restaurant-a")
                .resolve(fileUrl.substring(fileUrl.lastIndexOf('/') + 1));

        TenantContext.setTenantId("restaurant-b");
        assertThrows(IllegalArgumentException.class, () -> provider.delete(fileUrl));
        assertTrue(Files.exists(storedFile));

        TenantContext.setTenantId("restaurant-a");
        provider.delete(fileUrl);
        assertFalse(Files.exists(storedFile));
    }
}
