package vn.khuongviet.apartment;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import vn.khuongviet.apartment.dto.BillingDtos.GenerateInvoicesResult;
import vn.khuongviet.apartment.service.BillingService;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("dev")
class BillingServiceTest {

    @Autowired
    private BillingService billingService;

    @Test
    void tieredElectricityCalculatesCorrectly() {
        String tiers = "50:1984,50:2050,100:2380,100:2998,100:3350,0:3460";
        // 120 kWh = 50*1984 + 50*2050 + 20*2380 = 99200 + 102500 + 47600 = 249300
        BigDecimal total = billingService.calculateTieredElectricity(120, tiers, BigDecimal.valueOf(1984));
        assertThat(total).isEqualByComparingTo("249300");
    }

    @Test
    void generateInvoicesIsIdempotent() {
        GenerateInvoicesResult first = billingService.generateInvoices("2026-12");
        assertThat(first.created()).isGreaterThan(0);

        GenerateInvoicesResult second = billingService.generateInvoices("2026-12");
        assertThat(second.created()).isEqualTo(0);
        assertThat(second.skipped()).isEqualTo(first.created());
    }
}
