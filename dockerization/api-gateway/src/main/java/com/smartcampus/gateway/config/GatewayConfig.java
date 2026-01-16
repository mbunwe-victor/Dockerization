package com.smartcampus.gateway.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.reactive.function.client.WebClient;

@Configuration
public class GatewayConfig {

    @Value("${student.service.url:http://student-service:8081}")
    private String studentServiceUrl;

    @Value("${course.service.url:http://course-service:8082}")
    private String courseServiceUrl;

    @Bean
    public WebClient.Builder webClientBuilder() {
        return WebClient.builder();
    }

    public String getStudentServiceUrl() {
        return studentServiceUrl;
    }

    public String getCourseServiceUrl() {
        return courseServiceUrl;
    }
}
