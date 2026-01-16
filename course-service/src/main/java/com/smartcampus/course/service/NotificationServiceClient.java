package com.smartcampus.course.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

@Service
public class NotificationServiceClient {

    private final WebClient webClient;

    public NotificationServiceClient(@Value("${notification.service.url:http://notification-service:8083}") String notificationServiceUrl) {
        this.webClient = WebClient.builder()
                .baseUrl(notificationServiceUrl)
                .build();
    }

    public Mono<Void> sendNotification(String message) {
        return webClient.post()
                .uri("/api/notifications")
                .bodyValue(new NotificationRequest(message))
                .retrieve()
                .bodyToMono(Void.class)
                .onErrorResume(error -> {
                    // Log error but don't fail the enrollment
                    System.err.println("Failed to send notification: " + error.getMessage());
                    return Mono.empty();
                });
    }

    private static class NotificationRequest {
        private String message;

        public NotificationRequest(String message) {
            this.message = message;
        }

        @SuppressWarnings("unused")
        public String getMessage() {
            return message;
        }

        @SuppressWarnings("unused")
        public void setMessage(String message) {
            this.message = message;
        }
    }
}
