package com.example.register.courses.section.prerequisite.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class PrerequisiteResponseDTO {
    private Long id;
    private Long courseId;
    private String courseCode;
    private String courseName;
    private Long prerequisiteCourseId;
    private String prerequisiteCourseCode;
    private String prerequisiteCourseName;
    private Integer prerequisiteCredits;
}