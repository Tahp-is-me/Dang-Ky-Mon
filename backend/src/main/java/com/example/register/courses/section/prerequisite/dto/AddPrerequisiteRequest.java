package com.example.register.courses.section.prerequisite.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class AddPrerequisiteRequest {

    @NotNull(message = "ID môn học chính không được để trống")
    private Long courseId;

    @NotNull(message = "ID môn học tiên quyết không được để trống")
    private Long prerequisiteCourseId;
}