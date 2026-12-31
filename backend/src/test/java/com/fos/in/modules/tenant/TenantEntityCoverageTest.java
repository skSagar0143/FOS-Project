package com.fos.in.modules.tenant;

import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.io.InputStream;
import java.lang.reflect.Field;
import java.nio.charset.StandardCharsets;
import java.util.Set;
import java.util.stream.Collectors;

import org.hibernate.annotations.TenantId;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.config.BeanDefinition;
import org.springframework.context.annotation.ClassPathScanningCandidateComponentProvider;
import org.springframework.core.type.filter.AnnotationTypeFilter;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

class TenantEntityCoverageTest {

    private static final Set<String> GLOBAL_ENTITIES = Set.of(
            "com.fos.in.modules.tenant.entity.Tenant",
            "com.fos.in.modules.admin.entity.PlatformSettings");

    @Test
    void everyRestaurantOwnedEntityHasHibernateTenantDiscriminatorAndMigrationColumn() throws Exception {
        ClassPathScanningCandidateComponentProvider scanner =
                new ClassPathScanningCandidateComponentProvider(false);
        scanner.addIncludeFilter(new AnnotationTypeFilter(Entity.class));

        Set<Class<?>> entities = scanner.findCandidateComponents("com.fos.in").stream()
                .map(this::loadClass)
                .collect(Collectors.toSet());

        Set<String> missingTenantDiscriminator = entities.stream()
                .filter(entity -> !GLOBAL_ENTITIES.contains(entity.getName()))
                .filter(entity -> !hasTenantDiscriminator(entity))
                .map(Class::getName)
                .collect(Collectors.toSet());

        assertTrue(missingTenantDiscriminator.isEmpty(),
                () -> "Restaurant-owned entities missing @TenantId: " + missingTenantDiscriminator);

        String migration = readMigration();
        Set<String> missingMigrationColumns = entities.stream()
                .filter(entity -> !GLOBAL_ENTITIES.contains(entity.getName()))
                .map(this::tableName)
                .filter(table -> !hasTenantMigrationColumn(migration, table))
                .collect(Collectors.toSet());

        assertTrue(missingMigrationColumns.isEmpty(),
                () -> "Tenant migration missing tenant_id columns for tables: " + missingMigrationColumns);
    }


    private boolean hasTenantMigrationColumn(String migration, String table) {
        String alterPattern = "(?is).*ALTER\\\\s+TABLE\\\\s+" + table
                + "\\\\s+ADD\\\\s+COLUMN\\\\s+tenant_id\\\\b.*";
        String createPattern = "(?is).*CREATE\\\\s+TABLE(?:\\\\s+IF\\\\s+NOT\\\\s+EXISTS)?\\\\s+"
                + table + "\\\\s*\\\\(.*?tenant_id\\\\s+VARCHAR\\\\(64\\\\)\\\\s+NOT\\\\s+NULL.*";
        return migration.matches(alterPattern) || migration.matches(createPattern);
    }

    private Class<?> loadClass(BeanDefinition definition) {
        try {
            return Class.forName(definition.getBeanClassName());
        } catch (ClassNotFoundException exception) {
            throw new IllegalStateException("Unable to load entity " + definition.getBeanClassName(), exception);
        }
    }

    private boolean hasTenantDiscriminator(Class<?> entityType) {
        for (Field field : entityType.getDeclaredFields()) {
            if (field.isAnnotationPresent(TenantId.class)) {
                Column column = field.getAnnotation(Column.class);
                return column != null && "tenant_id".equals(column.name()) && !column.nullable();
            }
        }
        return false;
    }

    private String tableName(Class<?> entityType) {
        Table table = entityType.getAnnotation(Table.class);
        return table == null || table.name().isBlank()
                ? entityType.getSimpleName().toLowerCase()
                : table.name();
    }

    private String readMigration() throws IOException {
        try (InputStream input = getClass().getResourceAsStream(
                "/db/migration/V1__shared_database_tenant_id.sql")) {
            if (input == null) {
                throw new IllegalStateException("Shared database tenant migration was not found");
            }
            return new String(input.readAllBytes(), StandardCharsets.UTF_8);
        }
    }
}
