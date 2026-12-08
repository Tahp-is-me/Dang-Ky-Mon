package com.example.register.courses.section.section.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class SectionResponseDTO {
    private Long id;
    private String sectionCode;

    private Long courseId;
    private String courseCode;
    private String courseName;
    private Integer credits;

    private Long semesterId;
    private String semesterCode;
    private String semesterName;

    private Long lecturerId;
    private String lecturerCode;
    private String lecturerName;

    private Integer maxCapacity;
    private Integer currentEnrollment;
    private Integer availableSlots;
    private String status;
    private Integer isPublic;
}