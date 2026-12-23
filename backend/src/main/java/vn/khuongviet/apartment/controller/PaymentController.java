package vn.khuongviet.apartment.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import vn.khuongviet.apartment.config.AppProperties;
import vn.khuongviet.apartment.dto.BillingDtos.*;
import vn.khuongviet.apartment.service.CurrentUserService;
import vn.khuongviet.apartment.service.PaymentService;

import java.net.URI;
import java.util.Map;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {
    private final PaymentService paymentService;
    private final CurrentUserService currentUserService;
    private final AppProperties props;

    public PaymentController(PaymentService paymentService, CurrentUserService currentUserService, AppProperties props) {
        this.paymentService = paymentService;
        this.currentUserService = currentUserService;
        this.props = props;
    }

    @PostMapping("/vnpay/{invoiceId}")
    public VnpayUrlResponse createVnpay(@PathVariable Long invoiceId, HttpServletRequest request) {
        return paymentService.createVnpayPayment(invoiceId, currentUserService.requireUser(), request.getRemoteAddr());
    }

    @GetMapping("/vnpay-return")
    public ResponseEntity<Void> vnpayReturn(@RequestParam Map<String, String> allParams) {
        boolean ok = paymentService.handleVnpayReturn(allParams);
        String redirect = props.frontendUrl() + "/resident/invoices?payment=" + (ok ? "success" : "failed");
        return ResponseEntity.status(302).location(URI.create(redirect)).build();
    }

    @PostMapping("/vietqr/{invoiceId}")
    public VietQrResponse createVietQr(@PathVariable Long invoiceId) {
        return paymentService.createVietQrPayment(invoiceId, currentUserService.requireUser());
    }

    @PostMapping("/vietqr/{invoiceId}/confirm")
    public PaymentDto confirmVietQr(@PathVariable Long invoiceId) {
        return paymentService.confirmVietQrByResident(invoiceId, currentUserService.requireUser());
    }

    @PostMapping("/mock/{invoiceId}")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public PaymentDto mockPay(@PathVariable Long invoiceId) {
        return paymentService.mockPay(invoiceId, currentUserService.requireUser());
    }

    @PostMapping("/confirm/{invoiceId}")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public PaymentDto confirmManual(@PathVariable Long invoiceId, @Valid @RequestBody ConfirmPaymentRequest req) {
        return paymentService.confirmManualPayment(invoiceId, req, currentUserService.requireUser());
    }
}
