package vn.khuongviet.apartment.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.khuongviet.apartment.common.ApiException;
import vn.khuongviet.apartment.config.AppProperties;
import vn.khuongviet.apartment.domain.Invoice;
import vn.khuongviet.apartment.domain.Payment;
import vn.khuongviet.apartment.domain.User;
import vn.khuongviet.apartment.domain.enums.InvoiceStatus;
import vn.khuongviet.apartment.domain.enums.PaymentMethod;
import vn.khuongviet.apartment.domain.enums.PaymentStatus;
import vn.khuongviet.apartment.domain.enums.RoleName;
import vn.khuongviet.apartment.dto.BillingDtos.*;
import vn.khuongviet.apartment.repository.InvoiceRepository;
import vn.khuongviet.apartment.repository.PaymentRepository;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@Transactional
public class PaymentService {
    private final InvoiceRepository invoiceRepo;
    private final PaymentRepository paymentRepo;
    private final AppProperties props;
    private final NotificationService notificationService;

    public PaymentService(InvoiceRepository invoiceRepo, PaymentRepository paymentRepo,
                          AppProperties props, NotificationService notificationService) {
        this.invoiceRepo = invoiceRepo;
        this.paymentRepo = paymentRepo;
        this.props = props;
        this.notificationService = notificationService;
    }

    public VnpayUrlResponse createVnpayPayment(Long invoiceId, User payer, String clientIp) {
        Invoice inv = requirePayableInvoice(invoiceId, payer);
        String txnRef = "KV" + inv.getId() + "_" + System.currentTimeMillis();

        Payment p = new Payment();
        p.setInvoice(inv);
        p.setAmount(inv.getTotalAmount());
        p.setMethod(PaymentMethod.VNPAY);
        p.setStatus(PaymentStatus.PENDING);
        p.setTxnRef(txnRef);
        paymentRepo.save(p);

        Map<String, String> params = new TreeMap<>();
        params.put("vnp_Version", "2.1.0");
        params.put("vnp_Command", "pay");
        params.put("vnp_TmnCode", props.vnpay().tmnCode());
        params.put("vnp_Amount", inv.getTotalAmount().multiply(BigDecimal.valueOf(100)).toBigInteger().toString());
        params.put("vnp_CurrCode", "VND");
        params.put("vnp_TxnRef", txnRef);
        params.put("vnp_OrderInfo", "Thanh toan hoa don " + inv.getBillingPeriod() + " can " + inv.getApartment().getCode());
        params.put("vnp_OrderType", "billpayment");
        params.put("vnp_Locale", "vn");
        params.put("vnp_ReturnUrl", props.vnpay().returnUrl());
        params.put("vnp_IpAddr", clientIp != null ? clientIp : "127.0.0.1");
        params.put("vnp_CreateDate", LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMddHHmmss")));

        String query = buildQuery(params);
        String secureHash = hmacSha512(props.vnpay().hashSecret(), query);
        String url = props.vnpay().payUrl() + "?" + query + "&vnp_SecureHash=" + secureHash;
        return new VnpayUrlResponse(txnRef, url);
    }

    public boolean handleVnpayReturn(Map<String, String> allParams) {
        String receivedHash = allParams.get("vnp_SecureHash");
        String txnRef = allParams.get("vnp_TxnRef");
        String respCode = allParams.get("vnp_ResponseCode");
        String amountStr = allParams.get("vnp_Amount");

        Payment p = paymentRepo.findByTxnRef(txnRef)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy giao dịch"));
        if (p.getStatus() == PaymentStatus.SUCCESS) return true;

        Map<String, String> verifyParams = new TreeMap<>();
        allParams.forEach((k, v) -> {
            if (!"vnp_SecureHash".equals(k) && !"vnp_SecureHashType".equals(k) && v != null && !v.isEmpty()) {
                verifyParams.put(k, v);
            }
        });
        String expectedHash = hmacSha512(props.vnpay().hashSecret(), buildQuery(verifyParams));
        BigDecimal expectedVnpAmount = p.getAmount().multiply(BigDecimal.valueOf(100));
        boolean amountOk = amountStr != null && new BigDecimal(amountStr).compareTo(expectedVnpAmount) == 0;

        p.setResponseCode(respCode);
        p.setBankCode(allParams.get("vnp_BankCode"));

        if (expectedHash.equalsIgnoreCase(receivedHash) && amountOk && "00".equals(respCode)) {
            p.setStatus(PaymentStatus.SUCCESS);
            markInvoicePaid(p.getInvoice(), PaymentMethod.VNPAY);
            paymentRepo.save(p);
            return true;
        } else {
            p.setStatus(PaymentStatus.FAILED);
            paymentRepo.save(p);
            return false;
        }
    }

    public PaymentDto mockPay(Long invoiceId, User payer) {
        Invoice inv = requirePayableInvoice(invoiceId, payer);
        Payment p = new Payment();
        p.setInvoice(inv);
        p.setAmount(inv.getTotalAmount());
        p.setMethod(PaymentMethod.MOCK);
        p.setStatus(PaymentStatus.SUCCESS);
        p.setTxnRef("MOCK_" + inv.getId() + "_" + System.currentTimeMillis());
        p.setResponseCode("00");
        p = paymentRepo.save(p);
        markInvoicePaid(inv, PaymentMethod.MOCK);
        return toDto(p);
    }

    public VietQrResponse createVietQrPayment(Long invoiceId, User payer) {
        Invoice inv = requirePayableInvoice(invoiceId, payer);
        String txnRef = "VQ" + inv.getId() + "_" + System.currentTimeMillis();
        String content = "KHUONGVIET " + inv.getApartment().getCode() + " " + inv.getBillingPeriod();

        Payment p = new Payment();
        p.setInvoice(inv);
        p.setAmount(inv.getTotalAmount());
        p.setMethod(PaymentMethod.VIETQR);
        p.setStatus(PaymentStatus.PENDING);
        p.setTxnRef(txnRef);
        paymentRepo.save(p);

        var cfg = props.vietqr();
        String qrUrl = "https://img.vietqr.io/image/" + cfg.bankBin() + "-" + cfg.accountNumber()
                + "-compact2.png?amount=" + inv.getTotalAmount().toBigInteger()
                + "&addInfo=" + URLEncoder.encode(content, StandardCharsets.UTF_8)
                + "&accountName=" + URLEncoder.encode(cfg.accountName(), StandardCharsets.UTF_8);

        return new VietQrResponse(
                txnRef,
                qrUrl,
                cfg.bankName(),
                cfg.accountNumber(),
                cfg.accountName(),
                inv.getTotalAmount(),
                content
        );
    }

    public PaymentDto confirmVietQrByResident(Long invoiceId, User payer) {
        Invoice inv = requirePayableInvoice(invoiceId, payer);
        Payment p = paymentRepo.findByInvoiceIdOrderByCreatedAtDesc(invoiceId).stream()
                .filter(x -> x.getMethod() == PaymentMethod.VIETQR && x.getStatus() == PaymentStatus.PENDING)
                .findFirst()
                .orElseThrow(() -> ApiException.badRequest("Vui lòng tạo mã VietQR trước khi báo đã chuyển khoản"));
        p.setResponseCode("WAITING_VERIFY");
        p = paymentRepo.save(p);
        return toDto(p);
    }

    public PaymentDto confirmManualPayment(Long invoiceId, ConfirmPaymentRequest req, User accountant) {
        Invoice inv = invoiceRepo.findById(invoiceId).orElseThrow(() -> ApiException.notFound("Không tìm thấy hóa đơn"));
        if (inv.getStatus() == InvoiceStatus.PAID || inv.getStatus() == InvoiceStatus.CANCELLED) {
            throw ApiException.conflict("Hóa đơn không ở trạng thái chờ thanh toán");
        }
        Payment p = new Payment();
        p.setInvoice(inv);
        p.setAmount(inv.getTotalAmount());
        p.setMethod(req.method());
        p.setStatus(PaymentStatus.SUCCESS);
        p.setTxnRef("MAN_" + inv.getId() + "_" + System.currentTimeMillis());
        p.setBankCode(req.bankCode());
        p.setConfirmedBy(accountant);
        p = paymentRepo.save(p);
        markInvoicePaid(inv, req.method());
        return toDto(p);
    }

    private Invoice requirePayableInvoice(Long invoiceId, User payer) {
        Invoice inv = invoiceRepo.findById(invoiceId).orElseThrow(() -> ApiException.notFound("Không tìm thấy hóa đơn"));
        if (inv.getStatus() == InvoiceStatus.PAID || inv.getStatus() == InvoiceStatus.CANCELLED) {
            throw ApiException.conflict("Hóa đơn không ở trạng thái chờ thanh toán");
        }
        boolean isFinanceStaff = payer.getRoles().contains(RoleName.ADMIN) || payer.getRoles().contains(RoleName.ACCOUNTANT);
        if (!isFinanceStaff) {
            if (payer.getApartment() == null || !payer.getApartment().getId().equals(inv.getApartment().getId())) {
                throw ApiException.forbidden("Hóa đơn không thuộc căn hộ của bạn");
            }
        }
        return inv;
    }

    private void markInvoicePaid(Invoice inv, PaymentMethod method) {
        inv.setStatus(InvoiceStatus.PAID);
        inv.setPaidAt(LocalDateTime.now());
        inv.setPaymentMethod(method.name());
        invoiceRepo.save(inv);
        notificationService.notifyApartment(
                inv.getApartment().getId(),
                "Thanh toán hóa đơn thành công",
                "Hóa đơn kỳ " + inv.getBillingPeriod() + " đã được thanh toán (" + method.name() + ").",
                "PAYMENT",
                inv.getId()
        );
    }

    private String buildQuery(Map<String, String> params) {
        StringBuilder sb = new StringBuilder();
        for (var e : params.entrySet()) {
            if (sb.length() > 0) sb.append('&');
            sb.append(URLEncoder.encode(e.getKey(), StandardCharsets.US_ASCII))
              .append('=')
              .append(URLEncoder.encode(e.getValue(), StandardCharsets.US_ASCII));
        }
        return sb.toString();
    }

    private String hmacSha512(String key, String data) {
        try {
            Mac hmac = Mac.getInstance("HmacSHA512");
            hmac.init(new SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), "HmacSHA512"));
            byte[] bytes = hmac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder();
            for (byte b : bytes) hex.append(String.format("%02x", b));
            return hex.toString();
        } catch (Exception e) {
            throw new IllegalStateException("Lỗi ký HMAC-SHA512", e);
        }
    }

    private PaymentDto toDto(Payment p) {
        return new PaymentDto(p.getId(), p.getInvoice().getId(), p.getAmount(), p.getMethod(),
                p.getStatus(), p.getTxnRef(), p.getBankCode(), p.getResponseCode(), p.getCreatedAt());
    }
}
