# Shared-database multi-tenant SaaS

## Architecture

All restaurants use the same MySQL database, currently named food_order_system. Every restaurant-owned JPA entity uses Hibernate's tenant discriminator and stores a tenant_id column. The tenants table is platform-level and stores tenant identity and brand metadata.

The same backend, web and mobile source code is used by every restaurant. Each restaurant can deploy its own web configuration and a separately branded mobile build with unique store identifiers.

## Request and data isolation

1. Web/mobile sends X-Tenant-ID on every /api/** request.
2. TenantResolutionFilter resolves the ID or slug against the active tenants registry.
3. TenantContext is set for the request before authentication and business code run.
4. Hibernate applies the tenant discriminator to ORM operations for tenant-owned entities.
5. Access JWTs contain tenantId. Authentication rejects a token used with a different tenant header.
6. TenantContext is cleared in a finally block after each request.

OPTIONS requests bypass tenant resolution so CORS preflight works. Platform tenant registry endpoints use a platform context and require SUPER_ADMIN.

Tenant IDs are routing identifiers, not authorization. Do not trust a request body or query parameter as a substitute for the validated tenant header.

## Existing TS Kitchen data migration

Before deploying the tenant-aware backend to an existing database, back up the database and run:

backend/src/main/resources/db/migration/V1__shared_database_tenant_id.sql

This one-time script creates the tenants registry table, adds tenant_id to tenant-owned tables, assigns all existing rows to ts-kitchen, adds tenant indexes and foreign keys to the tenant registry, and changes user email/phone, coupon code and food-category name uniqueness to be tenant-scoped. It also seeds the ts-kitchen tenant registry row.

The script is not automatically executed by Spring Boot. Run it once before deploying this code. TenantBootstrap creates the initial ts-kitchen registry row if it does not already exist.

## Registering another restaurant

A platform super administrator calls POST /api/platform/tenants with:

```json
{
  "slug": "new-restaurant",
  "displayName": "New Restaurant",
  "appName": "New Restaurant",
  "primaryDomain": "https://new-restaurant.example.com",
  "logoUrl": "https://cdn.example.com/new-restaurant/logo.png"
}
```

The response includes tenantId = new-restaurant. Create the restaurant owner with POST /api/platform/tenants/new-restaurant/owner and a body containing fullName, email or phone, and password. This endpoint creates an active KITCHEN_OWNER inside the new tenant. The owner logs in with X-Tenant-ID: new-restaurant, then calls POST /api/kitchen with the restaurant details; the backend assigns the authenticated owner automatically.

Set NEXT_PUBLIC_TENANT_ID=new-restaurant for the web deployment and EXPO_PUBLIC_TENANT_ID=new-restaurant for the mobile build. Also set the restaurant's app name, slug, scheme, Android package and iOS bundle identifier to unique values. User email and phone uniqueness is scoped by tenant, so separate restaurants can have the same customer email or phone.

## Important implementation limits before production

- Hibernate @TenantId scopes ORM entity operations. Audit every native SQL/JDBC query, external query, scheduled worker and message listener; these must explicitly establish and apply tenant context.
- Redis keys, Kafka messages, notification workers, uploads, payment/webhook lookups, reports and background jobs must carry tenant identity. The notification worker iterates active tenants. Configure Razorpay's callback URL with the tenant path, for example /api/webhooks/razorpay/ts-kitchen; the webhook payload signature is still verified with the configured platform webhook secret. If restaurants use separate Razorpay merchant accounts/secrets, add per-tenant credential storage and signature verification before enabling that model.
- PlatformSettings is intentionally platform-level. Keep platform-only records separate from restaurant business data.
- The current onboarding API registers tenant identity and brand metadata. It does not yet create owner accounts, verify custom domains, provision Firebase/payment credentials, or publish mobile apps.
- Run migration and cross-tenant isolation tests against a disposable database before production onboarding. Do not deploy another restaurant until those checks pass.
