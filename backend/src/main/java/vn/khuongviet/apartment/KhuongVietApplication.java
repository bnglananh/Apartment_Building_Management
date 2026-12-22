package vn.khuongviet.apartment;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.scheduling.annotation.EnableScheduling;
import vn.khuongviet.apartment.config.AppProperties;

@SpringBootApplication
@EnableScheduling
@EnableConfigurationProperties(AppProperties.class)
public class KhuongVietApplication {
    public static void main(String[] args) {
        SpringApplication.run(KhuongVietApplication.class, args);
    }
}
