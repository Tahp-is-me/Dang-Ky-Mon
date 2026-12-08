package com.example.register.courses.section.section;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SectionRepository extends JpaRepository<Section, Long> {

    boolean existsBySectionCode(String sectionCode);

    boolean existsBySectionCodeAndIdNot(String sectionCode, Long id);

    @Query("""
        SELECT s FROM Section s
        WHERE s.isPublic = 1
          AND (:semesterId IS NULL OR s.semester.id = :semesterId)
          AND (:courseId IS NULL OR s.course.id = :courseId)
          AND (:lecturerId IS NULL OR s.lecturer.id = :lecturerId)
          AND (:status IS NULL OR s.status = :status)
          AND (:keyword IS NULL OR LOWER(s.sectionCode) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(s.course.courseName) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(s.course.courseCode) LIKE LOWER(CONCAT('%', :keyword, '%')))
        ORDER BY s.id DESC
    """)
    List<Section> searchSections(
            @Param("semesterId") Long semesterId,
            @Param("courseId") Long courseId,
            @Param("lecturerId") Long lecturerId,
            @Param("status") String status,
            @Param("keyword") String keyword
    );
}