package vn.khuongviet.apartment.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app")
public record AppProperties(
        String jwtSecret,
        long jwtExpirationMs,
        String uploadDir,
        String frontendUrl,
        VnpayProperties vnpay
) {
    public record VnpayProperties(
            String tmnCode,
            String hashSecret,
            String payUrl,
            String returnUrl
    ) {}
}
