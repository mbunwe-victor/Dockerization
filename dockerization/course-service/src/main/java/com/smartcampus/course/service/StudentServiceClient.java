package com.smartcampus.course.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

@Service
public class StudentServiceClient {

    private final WebClient webClient;

    public StudentServiceClient(@Value("${student.service.url:http://student-service:8081}") String studentServiceUrl) {
        this.webClient = WebClient.builder()
                .baseUrl(studentServiceUrl)
                .build();
    }

    public Mono<Boolean> studentExists(Long studentId) {
        return webClient.get()
                .uri("/api/students/{id}", studentId)
                .retrieve()
                .bodyToMono(Object.class)
                .map(response -> {
                    System.out.println("Student " + studentId + " exists");
                    return true;
                })
                .onErrorResume(error -> {
                    System.err.println("Error checking if student " + studentId + " exists: " + error.getMessage());
                    return Mono.just(false);
                });
    }
}
