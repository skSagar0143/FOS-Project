# Multi-tenant SaaS architecture

## Product model

FOS is one shared product: one Spring Boot codebase, one Next.js codebase and one Expo/React Native codebase. Each restaurant is a tenant. A restaurant's mobile application is a separately branded build of the same mobile source code, not a fork.

## Data isolation

Use a platform database named `fos_platform` for tenant registry and provisioning metadata. Each restaurant receives a separate MySQL database. The current `food_order_system` database remains the TS Kitchen tenant database during migration.

The platform registry stores immutable tenant ID and unique slug; restaurant display/app name, logo and theme; active/suspended/provisioning status; subdomain and verified custom domains; database host, port, schema name and encrypted credential reference; and app identifiers/EAS build metadata.

Never accept a database name, JDBC URL, or credentials from a client. The client supplies only a tenant identifier or host name. The backend resolves that value through the platform registry and selects the registered tenant database.

## Tenant resolution

- Web: resolve from verified custom domain or `{slug}.your-domain`.
- Mobile: compile tenant ID and public slug into each branded app build using Expo public build variables. The app sends the tenant ID on every API request.
- Backend: resolve tenant before tenant-scoped business code; reject unknown, suspended, or mismatched tenants.
- Authentication: issue access and refresh tokens scoped to the tenant. A user from tenant A must not use their token against tenant B.

Tenant identifiers are routing hints, not authorization. The backend must compare the resolved tenant against the authenticated token and must never trust a client-provided tenant ID by itself.

## Mobile app branding

All restaurant apps use the same `mobile/` source. For each EAS build, set `EXPO_PUBLIC_TENANT_ID`, `EXPO_PUBLIC_TENANT_SLUG`, `EXPO_PUBLIC_APP_NAME`, `EXPO_PUBLIC_APP_SLUG`, `EXPO_PUBLIC_ANDROID_PACKAGE`, and `EXPO_PUBLIC_IOS_BUNDLE_IDENTIFIER`.

Each restaurant needs unique store identifiers, app name, icon/splash assets, signing credentials and store listing. Build profiles can be generated per tenant; do not duplicate source code.

## Easy restaurant onboarding

1. Enter restaurant name, slug, owner details, domain and branding.
2. Backend validates slug/domain and creates a tenant in `fos_platform`.
3. Provisioner creates a new tenant database and applies the current FOS schema/migrations.
4. Provisioner creates the initial owner account and tenant settings.
5. Platform returns the tenant ID, public URL and EAS build configuration.
6. Build the same mobile app with that tenant's public build variables.

Provisioning must be idempotent, auditable and resumable. Do not mark a tenant active until database initialization and owner bootstrap succeed.

## Migration safety

Do not switch production traffic to database-per-tenant until schema migrations can be applied to every tenant database; scheduled jobs, Redis keys, notifications, uploads and payment callbacks are tenant-scoped; every API path is tenant-resolved and authorization-bound; existing TS Kitchen records and refresh tokens are migrated safely; and automated cross-tenant isolation tests pass.

## Current implementation status

This document describes the target architecture. It is not a claim that multi-tenant isolation or provisioning is already implemented. The implementation must be delivered in verified stages.
