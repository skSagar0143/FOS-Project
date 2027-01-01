param(
    [Parameter(Mandatory = $true)]
    [ValidatePattern('^[a-z0-9][a-z0-9-]{1,63}$')]
    [string]$TenantId,

    [Parameter(Mandatory = $true)]
    [ValidateNotNullOrEmpty()]
    [string]$AppName,

    [Parameter(Mandatory = $true)]
    [ValidatePattern('^[0-9a-fA-F-]{36}$')]
    [string]$EasProjectId,

    [Parameter(Mandatory = $true)]
    [ValidatePattern('^https://')]
    [string]$ApiBaseUrl,

    [string]$AndroidPackage,
    [string]$IosBundleIdentifier,

    [ValidateSet("android", "ios", "all")]
    [string]$Platform = "all"
)

$ErrorActionPreference = "Stop"
$tenantSlug = $TenantId.ToLowerInvariant()
$packageSuffix = "r" + ($tenantSlug -replace "-", ".r")
$defaultPackage = "in.foodordersystem." + $packageSuffix

$env:EXPO_PUBLIC_TENANT_ID = $tenantSlug
$env:EXPO_PUBLIC_TENANT_SLUG = $tenantSlug
$env:EXPO_PUBLIC_APP_NAME = $AppName
$env:EXPO_PUBLIC_APP_SLUG = $tenantSlug
$env:EXPO_PUBLIC_APP_SCHEME = $tenantSlug
$env:EXPO_PUBLIC_ANDROID_PACKAGE = if ($AndroidPackage) { $AndroidPackage } else { $defaultPackage }
$env:EXPO_PUBLIC_IOS_BUNDLE_IDENTIFIER = if ($IosBundleIdentifier) { $IosBundleIdentifier } else { $defaultPackage }
$env:EXPO_PUBLIC_EAS_PROJECT_ID = $EasProjectId
$env:EXPO_PUBLIC_API_BASE_URL = $ApiBaseUrl.TrimEnd("/")

$mobileDirectory = Split-Path -Parent $PSScriptRoot
Push-Location $mobileDirectory

try {
    Write-Host "Building $AppName for tenant '$tenantSlug' ($Platform)..."
    Write-Host "Tenant ID:       $env:EXPO_PUBLIC_TENANT_ID"
    Write-Host "App slug/scheme: $env:EXPO_PUBLIC_APP_SLUG"
    Write-Host "Android package: $env:EXPO_PUBLIC_ANDROID_PACKAGE"
    Write-Host "iOS bundle ID:   $env:EXPO_PUBLIC_IOS_BUNDLE_IDENTIFIER"
    Write-Host "API base URL:    $env:EXPO_PUBLIC_API_BASE_URL"
    npx eas-cli build --platform $Platform --profile production
    if ($LASTEXITCODE -ne 0) {
        throw "EAS build failed with exit code $LASTEXITCODE"
    }
}
finally {
    Pop-Location
}
