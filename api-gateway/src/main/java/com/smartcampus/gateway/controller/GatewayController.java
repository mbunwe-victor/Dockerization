package com.smartcampus.gateway.controller;

import com.smartcampus.gateway.config.GatewayConfig;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

@RestController
public class GatewayController {

    @Autowired
    private GatewayConfig gatewayConfig;

    @Autowired
    private WebClient.Builder webClientBuilder;

    @GetMapping("/")
    public ResponseEntity<String> root() {
        return ResponseEntity.ok("Smart Campus API Gateway is running.\n\n" +
                "Available endpoints:\n" +
                "- GET /api/students\n" +
                "- GET /api/courses\n" +
                "- GET /actuator/health\n\n" +
                "To access the frontend UI, go to: http://localhost:3000");
    }

    @GetMapping("/api/students")
    public Mono<ResponseEntity<Object>> getStudents() {
        return proxyRequest(gatewayConfig.getStudentServiceUrl() + "/api/students", HttpMethod.GET, null);
    }

    @GetMapping("/api/students/{id}")
    public Mono<ResponseEntity<Object>> getStudent(@PathVariable String id) {
        return proxyRequest(gatewayConfig.getStudentServiceUrl() + "/api/students/" + id, HttpMethod.GET, null);
    }

    @PostMapping("/api/students")
    public Mono<ResponseEntity<Object>> createStudent(@RequestBody Object body) {
        return proxyRequest(gatewayConfig.getStudentServiceUrl() + "/api/students", HttpMethod.POST, body);
    }

    @PutMapping("/api/students/{id}")
    public Mono<ResponseEntity<Object>> updateStudent(@PathVariable String id, @RequestBody Object body) {
        return proxyRequest(gatewayConfig.getStudentServiceUrl() + "/api/students/" + id, HttpMethod.PUT, body);
    }

    @DeleteMapping("/api/students/{id}")
    public Mono<ResponseEntity<Object>> deleteStudent(@PathVariable String id) {
        return proxyRequest(gatewayConfig.getStudentServiceUrl() + "/api/students/" + id, HttpMethod.DELETE, null);
    }

    @GetMapping("/api/courses")
    public Mono<ResponseEntity<Object>> getCourses() {
        return proxyRequest(gatewayConfig.getCourseServiceUrl() + "/api/courses", HttpMethod.GET, null);
    }

    @GetMapping("/api/courses/{id}")
    public Mono<ResponseEntity<Object>> getCourse(@PathVariable String id) {
        return proxyRequest(gatewayConfig.getCourseServiceUrl() + "/api/courses/" + id, HttpMethod.GET, null);
    }

    @PostMapping("/api/courses")
    public Mono<ResponseEntity<Object>> createCourse(@RequestBody Object body) {
        return proxyRequest(gatewayConfig.getCourseServiceUrl() + "/api/courses", HttpMethod.POST, body);
    }

    @PutMapping("/api/courses/{id}")
    public Mono<ResponseEntity<Object>> updateCourse(@PathVariable String id, @RequestBody Object body) {
        return proxyRequest(gatewayConfig.getCourseServiceUrl() + "/api/courses/" + id, HttpMethod.PUT, body);
    }

    @DeleteMapping("/api/courses/{id}")
    public Mono<ResponseEntity<Object>> deleteCourse(@PathVariable String id) {
        return proxyRequest(gatewayConfig.getCourseServiceUrl() + "/api/courses/" + id, HttpMethod.DELETE, null);
    }

    @PostMapping("/api/courses/{courseId}/enroll/{studentId}")
    public Mono<ResponseEntity<Object>> enrollStudent(@PathVariable String courseId, @PathVariable String studentId) {
        return proxyRequest(
            gatewayConfig.getCourseServiceUrl() + "/api/courses/" + courseId + "/enroll/" + studentId,
            HttpMethod.POST,
            null
        );
    }

    private Mono<ResponseEntity<Object>> proxyRequest(String url, HttpMethod method, Object body) {
        WebClient webClient = webClientBuilder.build();
        WebClient.RequestHeadersSpec<?> requestSpec;
        
        if (body != null) {
            requestSpec = webClient.method(method)
                    .uri(url)
                    .header("Content-Type", "application/json")
                    .bodyValue(body);
        } else {
            requestSpec = webClient.method(method)
                    .uri(url)
                    .header("Content-Type", "application/json");
        }

        return requestSpec
                .retrieve()
                .toEntity(Object.class)
                .doOnError(error -> {
                    // Only log real errors (not successful status codes)
                    if (!error.getMessage().contains("200") && !error.getMessage().contains("201")) {
                        System.err.println("Error proxying request to " + url + ": " + error.getMessage());
                    }
                })
                .onErrorResume(error -> {
                    // If the status code indicates success but body parsing failed, return success anyway
                    String message = error.getMessage();
                    if (message.contains("200 OK") || message.contains("201 Created")) {
                        // Extract status from message and return successful response
                        int status = message.contains("201") ? 201 : 200;
                        return Mono.just(ResponseEntity.status(status)
                                .body("Operation completed successfully"));
                    }
                    return Mono.just(ResponseEntity.status(502)
                            .body("Service unavailable: " + message));
                });
    }
}
