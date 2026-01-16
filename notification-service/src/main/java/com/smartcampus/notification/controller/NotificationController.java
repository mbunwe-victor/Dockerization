package com.smartcampus.notification.controller;

import com.smartcampus.notification.dto.NotificationRequest;
import com.smartcampus.notification.service.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    @Autowired
    private NotificationService notificationService;

    @PostMapping
    public ResponseEntity<String> createNotification(@RequestBody NotificationRequest request) {
        notificationService.logNotification(request.getMessage());
        return ResponseEntity.status(HttpStatus.CREATED).body("Notification logged successfully");
    }
}
