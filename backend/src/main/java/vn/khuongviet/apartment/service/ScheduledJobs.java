package vn.khuongviet.apartment.service;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class ScheduledJobs {
    private final BillingService billingService;
    private final ElectionService electionService;

    public ScheduledJobs(BillingService billingService, ElectionService electionService) {
        this.billingService = billingService;
        this.electionService = electionService;
    }

    /** Chạy lúc 00:05 mỗi ngày: chuyển hóa đơn UNPAID quá hạn sang OVERDUE. */
    @Scheduled(cron = "0 5 0 * * *")
    public void checkOverdueInvoices() {
        billingService.markOverdueInvoices();
    }

    /** Chạy mỗi phút: tự động mở/đóng các cuộc bầu cử đến giờ. */
    @Scheduled(fixedDelay = 60_000)
    public void checkElections() {
        electionService.processScheduledTransitions();
    }
}
