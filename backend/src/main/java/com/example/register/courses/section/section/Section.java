package com.example.register.courses.section.section;

import com.example.register.courses.catalog.course.Course;
import com.example.register.courses.catalog.lecturer.Lecturer;
import com.example.register.courses.catalog.semester.Semester;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "sections")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Section {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "section_code", nullable = false, unique = true)
    private String sectionCode;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "semester_id", nullable = false)
    private Semester semester;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "lecturer_id", nullable = false)
    private Lecturer lecturer;

    @Column(name = "max_capacity", nullable = false)
    private Integer maxCapacity;

    @Column(name = "current_enrollment", nullable = false)
    @Builder.Default
    private Integer currentEnrollment = 0;

    @Column(name = "status", nullable = false)
    @Builder.Default
    private String status = "open"; // open, closed, cancelled

    @Column(name = "is_public", nullable = false)
    @Builder.Default
    private Integer isPublic = 1;

    // Thêm vào bên trong class Section.java
    public void syncStatusWithCapacity() {
        if ("cancelled".equalsIgnoreCase(this.status)) {
            return; // Lớp đã hủy thì giữ nguyên cancelled
        }
        if (this.currentEnrollment != null && this.maxCapacity != null) {
            if (this.currentEnrollment >= this.maxCapacity) {
                this.status = "closed";
            } else if ("closed".equalsIgnoreCase(this.status) && this.currentEnrollment < this.maxCapacity) {
                this.status = "open";
            }
        }
    }
}