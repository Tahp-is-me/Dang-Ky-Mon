package com.example.register.courses.section.section;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

@Repository
public interface SectionRepository extends JpaRepository<Section, Long> {

    boolean existsBySectionCode(String sectionCode);

    boolean existsBySectionCodeAndIdNot(
            String sectionCode,
            Long id
    );

    // Truy vấn tìm kiếm lớp học phần ban đầu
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

    // Điều kiện lọc theo chuyên ngành
    String FILTER = """
        FROM Section s
        WHERE s.isPublic = 1
          AND (:semesterId IS NULL OR s.semester.id = :semesterId)
          AND (:courseId IS NULL OR s.course.id = :courseId)
          AND (:lecturerId IS NULL OR s.lecturer.id = :lecturerId)
          AND (:status IS NULL OR s.status = :status)
          AND (:keyword IS NULL OR LOWER(s.sectionCode) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(s.course.courseName) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(s.course.courseCode) LIKE LOWER(CONCAT('%', :keyword, '%')))
          AND (:majorId IS NULL OR EXISTS (
               SELECT mc.id FROM MajorCourse mc
               WHERE mc.major.id = :majorId
                 AND mc.course.id = s.course.id))
        """;

    // Tìm kiếm và phân trang
    @Query(
            value = "SELECT s " + FILTER + " ORDER BY s.id DESC",
            countQuery = "SELECT COUNT(s) " + FILTER
    )
    Page<Section> searchSectionsPaged(
            @Param("semesterId") Long semesterId,
            @Param("courseId") Long courseId,
            @Param("lecturerId") Long lecturerId,
            @Param("majorId") Long majorId,
            @Param("status") String status,
            @Param("keyword") String keyword,
            Pageable pageable
    );
}