package vn.khuongviet.apartment.controller;

import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import vn.khuongviet.apartment.dto.BillingDtos.*;
import vn.khuongviet.apartment.service.BillingService;
import vn.khuongviet.apartment.service.CurrentUserService;

import java.util.List;

@RestController
@RequestMapping("/api")
public class BillingController {
    private final BillingService billingService;
    private final CurrentUserService currentUserService;

    public BillingController(BillingService billingService, CurrentUserService currentUserService) {
        this.billingService = billingService;
        this.currentUserService = currentUserService;
    }

    @GetMapping("/fee-types")
    public List<FeeTypeDto> listFeeTypes() { return billingService.listFeeTypes(); }

    @PostMapping("/fee-types")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public FeeTypeDto createFeeType(@Valid @RequestBody FeeTypeRequest req) { return billingService.saveFeeType(null, req); }

    @PutMapping("/fee-types/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public FeeTypeDto updateFeeType(@PathVariable Long id, @Valid @RequestBody FeeTypeRequest req) { return billingService.saveFeeType(id, req); }

    @GetMapping("/meter-readings")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public List<MeterReadingDto> listReadings(@RequestParam String billingPeriod) { return billingService.listReadings(billingPeriod); }

    @PostMapping("/meter-readings")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public MeterReadingDto recordReading(@Valid @RequestBody MeterReadingRequest req) { return billingService.recordMeterReading(req); }

    @PostMapping("/invoices/generate")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public GenerateInvoicesResult generate(@Valid @RequestBody GenerateInvoicesRequest req) {
        return billingService.generateInvoices(req.billingPeriod());
    }

    @GetMapping("/invoices")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT','BOARD')")
    public List<InvoiceDto> listInvoices(@RequestParam(required = false) String billingPeriod) {
        return billingService.listInvoices(billingPeriod);
    }

    @GetMapping("/invoices/my")
    public List<InvoiceDto> myInvoices() {
        return billingService.myInvoices(currentUserService.requireUser());
    }
}
