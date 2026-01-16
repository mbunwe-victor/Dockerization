package com.smartcampus.course.service;

import com.smartcampus.course.model.Course;
import com.smartcampus.course.repository.CourseRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

import java.util.List;
import java.util.Optional;

@Service
@Transactional
public class CourseService {

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private StudentServiceClient studentServiceClient;

    @Autowired
    private NotificationServiceClient notificationServiceClient;

    public List<Course> getAllCourses() {
        return courseRepository.findAll();
    }

    public Optional<Course> getCourseById(Long id) {
        return courseRepository.findById(id);
    }

    public Course createCourse(Course course) {
        return courseRepository.save(course);
    }

    public Optional<Course> updateCourse(Long id, Course courseDetails) {
        return courseRepository.findById(id)
                .map(course -> {
                    course.setName(courseDetails.getName());
                    course.setDescription(courseDetails.getDescription());
                    return courseRepository.save(course);
                });
    }

    public boolean deleteCourse(Long id) {
        if (courseRepository.existsById(id)) {
            courseRepository.deleteById(id);
            return true;
        }
        return false;
    }

    @Transactional
    public Mono<Boolean> enrollStudent(Long courseId, Long studentId) {
        System.out.println("Attempting to enroll student " + studentId + " in course " + courseId);
        return studentServiceClient.studentExists(studentId)
                .flatMap(exists -> {
                    System.out.println("Student exists check result: " + exists);
                    if (!exists) {
                        System.err.println("Student " + studentId + " does not exist");
                        return Mono.just(false);
                    }
                    return Mono.fromCallable(() -> {
                        System.out.println("Executing enrollment in database...");
                        Course course = courseRepository.findById(courseId)
                                .orElseThrow(() -> new RuntimeException("Course not found"));
                        System.out.println("Found course: " + course.getName());
                        course.enrollStudent(studentId);
                        System.out.println("Added student to course, saving...");
                        Course savedCourse = courseRepository.save(course);
                        System.out.println("Saved course with " + savedCourse.getEnrolledStudentIds().size() + " enrolled students");
                        
                        // Notify notification service asynchronously (fire and forget)
                        notificationServiceClient.sendNotification(
                            "Student " + studentId + " enrolled in course " + savedCourse.getName()
                        ).subscribe(
                            result -> System.out.println("Notification sent successfully"),
                            error -> System.err.println("Failed to send notification: " + error.getMessage())
                        );
                        
                        return true;
                    })
                    .subscribeOn(Schedulers.boundedElastic())
                    .onErrorResume(error -> {
                        System.err.println("Error during enrollment: " + error.getMessage());
                        error.printStackTrace();
                        return Mono.just(false);
                    });
                });
    }
}
