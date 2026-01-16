package com.smartcampus.notification.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.FileWriter;
import java.io.IOException;
import java.io.PrintWriter;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

@Service
public class NotificationService {

    @Value("${notification.log.path:/app/logs/notifications.log}")
    private String logPath;

    public void logNotification(String message) {
        try {
            // Ensure directory exists
            java.io.File logFile = new java.io.File(logPath);
            java.io.File parentDir = logFile.getParentFile();
            if (parentDir != null && !parentDir.exists()) {
                parentDir.mkdirs();
            }
            
            // Ensure file is writable
            if (!logFile.exists()) {
                logFile.createNewFile();
            }

            try (PrintWriter writer = new PrintWriter(new FileWriter(logFile, true))) {
                String timestamp = LocalDateTime.now().format(DateTimeFormatter.ISO_LOCAL_DATE_TIME);
                writer.println(String.format("[%s] %s", timestamp, message));
                writer.flush();
            }
        } catch (IOException e) {
            System.err.println("Failed to write notification log: " + e.getMessage());
            // Fallback to console
            System.out.println("[NOTIFICATION] " + message);
        }
    }
}
