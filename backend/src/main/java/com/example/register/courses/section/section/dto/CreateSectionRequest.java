package com.example.register.courses.section.section.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CreateSectionRequest {

    @NotBlank(message = "Mã lớp học phần không được để trống")
    private String sectionCode;

    @NotNull(message = "ID môn học không được để trống")
    private Long courseId;

    @NotNull(message = "ID học kỳ không được để trống")
    private Long semesterId;

    @NotNull(message = "ID giảng viên không được để trống")
    private Long lecturerId;

    @NotNull(message = "Sĩ số tối đa không được để trống")
    @Min(value = 1, message = "Sĩ số tối đa phải lớn hơn 0")
    private Integer maxCapacity;
}