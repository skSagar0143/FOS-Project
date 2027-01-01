package com.fos.in.modules.tenant;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.concurrent.atomic.AtomicReference;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import com.fos.in.modules.tenant.context.TenantContext;
import com.fos.in.modules.tenant.entity.Tenant;
import com.fos.in.modules.tenant.filter.TenantResolutionFilter;
import com.fos.in.modules.tenant.repository.TenantRepository;

class TenantResolutionFilterTest {

    @AfterEach
    void clearTenantContext() {
        TenantContext.clear();
    }

    @Test
    void rejectsApiRequestsWithoutTenantIdentity() throws Exception {
        TenantRepository repository = org.mockito.Mockito.mock(TenantRepository.class);
        TenantResolutionFilter filter = new TenantResolutionFilter(repository);
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/orders");
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, (servletRequest, servletResponse) -> {
            throw new AssertionError("Request without tenant must not reach the application");
        });

        assertEquals(404, response.getStatus());
        assertNull(TenantContext.getTenantId());
    }

    @Test
    void resolvesMobileTenantHeaderAndClearsContextAfterward() throws Exception {
        TenantRepository repository = org.mockito.Mockito.mock(TenantRepository.class);
        Tenant tenant = tenant("restaurant-one");
        when(repository.findByIdAndActiveTrue("restaurant-one")).thenReturn(Optional.of(tenant));

        TenantResolutionFilter filter = new TenantResolutionFilter(repository);
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/orders");
        request.addHeader(TenantResolutionFilter.TENANT_HEADER, "restaurant-one");
        MockHttpServletResponse response = new MockHttpServletResponse();
        AtomicReference<String> tenantDuringRequest = new AtomicReference<>();

        filter.doFilter(request, response,
                (servletRequest, servletResponse) -> tenantDuringRequest.set(TenantContext.getTenantId()));

        assertEquals("restaurant-one", tenantDuringRequest.get());
        assertNull(TenantContext.getTenantId());
    }

    @Test
    void resolvesRestaurantFromLocalhostSubdomain() throws Exception {
        TenantRepository repository = org.mockito.Mockito.mock(TenantRepository.class);
        Tenant tenant = tenant("restaurant-one");
        when(repository.findByIdAndActiveTrue("restaurant-one")).thenReturn(Optional.of(tenant));

        TenantResolutionFilter filter = new TenantResolutionFilter(repository);
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/menu/items/available");
        request.addHeader("Origin", "http://restaurant-one.localhost:3000");
        MockHttpServletResponse response = new MockHttpServletResponse();
        AtomicReference<String> tenantDuringRequest = new AtomicReference<>();

        filter.doFilter(request, response,
                (servletRequest, servletResponse) -> tenantDuringRequest.set(TenantContext.getTenantId()));

        assertEquals("restaurant-one", tenantDuringRequest.get());
        assertNull(TenantContext.getTenantId());
    }

    @Test
    void rejectsHeaderThatAttemptsToSwitchAwayFromWebsiteTenant() throws Exception {
        TenantRepository repository = org.mockito.Mockito.mock(TenantRepository.class);
        Tenant tenant = tenant("restaurant-one");
        when(repository.findByIdAndActiveTrue("restaurant-one")).thenReturn(Optional.of(tenant));

        TenantResolutionFilter filter = new TenantResolutionFilter(repository);
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/orders");
        request.addHeader("Origin", "http://restaurant-one.localhost:3000");
        request.addHeader(TenantResolutionFilter.TENANT_HEADER, "restaurant-two");
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, (servletRequest, servletResponse) -> {
            throw new AssertionError("Mismatched tenant header must not reach the application");
        });

        assertEquals(404, response.getStatus());
        assertNull(TenantContext.getTenantId());
    }

    @Test
    void resolvesTenantFromConfiguredCustomDomain() throws Exception {
        TenantRepository repository = org.mockito.Mockito.mock(TenantRepository.class);
        Tenant tenant = tenant("restaurant-one");
        tenant.setPrimaryDomain("https://restaurant-one.example.com");
        when(repository.findByPrimaryDomainAndActiveTrue("https://restaurant-one.example.com"))
                .thenReturn(Optional.of(tenant));

        TenantResolutionFilter filter = new TenantResolutionFilter(repository);
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/menu/items/available");
        request.addHeader("Origin", "https://restaurant-one.example.com");
        MockHttpServletResponse response = new MockHttpServletResponse();
        AtomicReference<String> tenantDuringRequest = new AtomicReference<>();

        filter.doFilter(request, response,
                (servletRequest, servletResponse) -> tenantDuringRequest.set(TenantContext.getTenantId()));

        assertEquals("restaurant-one", tenantDuringRequest.get());
        assertNull(TenantContext.getTenantId());
    }

    @Test
    void platformRoutesUsePlatformContextAndClearItAfterward() throws Exception {
        TenantRepository repository = org.mockito.Mockito.mock(TenantRepository.class);
        TenantResolutionFilter filter = new TenantResolutionFilter(repository);
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/platform/tenants");
        MockHttpServletResponse response = new MockHttpServletResponse();
        AtomicReference<String> tenantDuringRequest = new AtomicReference<>();

        filter.doFilter(request, response,
                (servletRequest, servletResponse) -> tenantDuringRequest.set(TenantContext.getTenantId()));

        assertEquals("__platform__", tenantDuringRequest.get());
        assertNull(TenantContext.getTenantId());
    }

    private Tenant tenant(String id) {
        Tenant tenant = new Tenant();
        tenant.setId(id);
        tenant.setSlug(id);
        tenant.setActive(true);
        return tenant;
    }
}
