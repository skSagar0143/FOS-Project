param(
    [Parameter(Mandatory = $true)]
    [ValidatePattern('^[a-z0-9][a-z0-9-]{1,63}$')]
    [string]$TenantId,

    [Parameter(Mandatory = $true)]
    [ValidateNotNullOrEmpty()]
    [string]$AppName,

    [Parameter(Mandatory = $true)]
    [ValidatePattern('^[a-z0-9][a-z0-9-]{1,63}$')]
    [string]$AppSlug,

    [Parameter(Mandatory = $true)]
    [ValidatePattern('^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+$')]
    [string]$AndroidPackage,

    [Parameter(Mandatory = $true)]
    [ValidatePattern('^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+$')]
    [string]$IosBundleIdentifier,

    [Parameter(Mandatory = $true)]
    [ValidatePattern('^[0-9a-fA-F-]{36}$')]
    [string]$EasProjectId,

    [Parameter(Mandatory = $true)]
    [ValidatePattern('^https://')]
    [string]$ApiBaseUrl,

    [ValidateSet("android", "ios", "all")]
    [string]$Platform = "all"
)

$ErrorActionPreference = "Stop"

$env:EXPO_PUBLIC_TENANT_ID = $TenantId
$env:EXPO_PUBLIC_TENANT_SLUG = $TenantId
$env:EXPO_PUBLIC_APP_NAME = $AppName
$env:EXPO_PUBLIC_APP_SLUG = $AppSlug
$env:EXPO_PUBLIC_APP_SCHEME = $AppSlug
$env:EXPO_PUBLIC_ANDROID_PACKAGE = $AndroidPackage
$env:EXPO_PUBLIC_IOS_BUNDLE_IDENTIFIER = $IosBundleIdentifier
$env:EXPO_PUBLIC_EAS_PROJECT_ID = $EasProjectId
$env:EXPO_PUBLIC_API_BASE_URL = $ApiBaseUrl.TrimEnd("/")

$mobileDirectory = Split-Path -Parent $PSScriptRoot
Push-Location $mobileDirectory

try {
    Write-Host "Building $AppName for tenant '$TenantId' ($Platform)..."
    Write-Host "Android package: $AndroidPackage"
    Write-Host "iOS bundle ID:   $IosBundleIdentifier"
    Write-Host "API base URL:    $($env:EXPO_PUBLIC_API_BASE_URL)"
    npx eas-cli build --platform $Platform --profile production
    if ($LASTEXITCODE -ne 0) {
        throw "EAS build failed with exit code $LASTEXITCODE"
    }
}
finally {
    Pop-Location
}
