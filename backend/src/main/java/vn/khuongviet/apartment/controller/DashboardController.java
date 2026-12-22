package vn.khuongviet.apartment.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.khuongviet.apartment.dto.ServiceDtos.DashboardSummaryDto;
import vn.khuongviet.apartment.service.DashboardService;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {
    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/summary")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT','BOARD')")
    public DashboardSummaryDto summary() {
        return dashboardService.summary();
    }
}
