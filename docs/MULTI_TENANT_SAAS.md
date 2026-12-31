# Shared-database multi-tenant SaaS

## Architecture

All restaurants use the same MySQL database, currently named food_order_system. Every restaurant-owned JPA entity uses Hibernate's tenant discriminator and stores a tenant_id column. The tenants table is platform-level and stores tenant identity and brand metadata.

The same backend, web and mobile source code is used by every restaurant. Each restaurant can deploy its own web configuration and a separately branded mobile build with unique store identifiers.

## Request and data isolation

1. Mobile sends X-Tenant-ID on every /api/** request. Web deployments may set NEXT_PUBLIC_TENANT_ID explicitly, or omit it and let the backend resolve the tenant from the browser Origin and the tenant's registered primaryDomain.
2. TenantResolutionFilter resolves the ID/slug or registered domain against the active tenants registry. Localhost resolves to the existing ts-kitchen tenant for development.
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

The script is not automatically executed by Spring Boot. Back up the database, verify the table/index names against the live schema, and run it once before deploying this code. TenantBootstrap creates the initial ts-kitchen registry row if it does not already exist.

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

For a web deployment on the registered custom domain, the browser Origin resolves the tenant automatically; alternatively set NEXT_PUBLIC_TENANT_ID=new-restaurant. For every restaurant's separately branded mobile build, set EXPO_PUBLIC_TENANT_ID=new-restaurant and EXPO_PUBLIC_TENANT_SLUG=new-restaurant. Also set the restaurant's app name, slug, scheme, Android package and iOS bundle identifier to unique values. User email and phone uniqueness is scoped by tenant, so separate restaurants can have the same customer email or phone.

## Important implementation limits before production

- Hibernate @TenantId scopes ORM entity operations. Audit every native SQL/JDBC query, external query, scheduled worker and message listener; these must explicitly establish and apply tenant context.
- Redis keys, Kafka messages, uploads, reports and background jobs must carry tenant identity. The notification worker iterates active tenants and establishes tenant context for each batch. New local images are stored under `uploads/kitchens/{tenantId}` or `uploads/food-items/{tenantId}`; Cloudinary and S3 keys also include the tenant ID. Existing unscoped TS Kitchen file URLs remain readable/deletable only in the `ts-kitchen` tenant context.
- Set a strong, persistent APP_ENCRYPTION_KEY in the backend environment before saving merchant credentials. Keep it backed up and stable; changing it without re-encrypting stored values makes tenant secrets unreadable.
- Razorpay credentials are stored per tenant through GET/PUT /api/kitchen/payment-gateway/razorpay. The key secret and webhook secret are encrypted with the application's AES-GCM encryption key and are never returned by the API. Only KITCHEN_OWNER can update them. The existing ts-kitchen environment credentials remain a temporary fallback for compatibility; new tenants must configure their own merchant credentials before accepting online payments.
- Configure each Razorpay webhook callback URL with the tenant path, for example /api/webhooks/razorpay/new-restaurant. The webhook signature is verified using that tenant's encrypted webhook secret.
- PlatformSettings is intentionally platform-level. Keep platform-only records separate from restaurant business data.
- Super Admin onboarding creates the tenant registry record and provisions its first KITCHEN_OWNER account. The owner then creates the kitchen from the kitchen setup screen/API. Custom-domain DNS/ownership verification, automatic Firebase provisioning and app-store publishing are separate operational steps.
- Run migration and cross-tenant isolation tests against a disposable database before production onboarding. Do not deploy another restaurant until those checks pass.

## Build a branded mobile app on Windows

From the repository root, run the PowerShell helper after creating a separate Expo/EAS project for the restaurant:

```powershell
.\mobile\scripts\build-tenant.ps1 -TenantId "restaurant-slug" -AppName "Restaurant Name" -AppSlug "restaurant-slug" -AndroidPackage "in.restaurant.app" -IosBundleIdentifier "in.restaurant.app" -EasProjectId "00000000-0000-0000-0000-000000000000" -ApiBaseUrl "https://api.your-domain.com/api" -Platform "all"
```

The script sets the tenant ID, app display name, URL scheme, Android package and iOS bundle ID before invoking EAS. Each restaurant needs unique app identifiers and its own EAS project/build credentials. iOS production builds also require the appropriate Apple Developer account and signing credentials. Keep Google Maps and other private build credentials in your local environment or EAS secrets; never commit them.
