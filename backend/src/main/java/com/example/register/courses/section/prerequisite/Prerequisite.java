package com.example.register.courses.section.prerequisite;

import com.example.register.courses.catalog.course.Course;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(
        name = "prerequisites",
        uniqueConstraints = @UniqueConstraint(columnNames = {"course_id", "prerequisite_course_id"})
)
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Prerequisite {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "prerequisite_course_id", nullable = false)
    private Course prerequisiteCourse;
}