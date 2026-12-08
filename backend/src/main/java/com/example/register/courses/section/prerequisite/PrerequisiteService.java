package com.example.register.courses.section.prerequisite;

import com.example.register.courses.catalog.course.Course;
import com.example.register.courses.catalog.course.CourseRepository;
import com.example.register.courses.section.prerequisite.dto.AddPrerequisiteRequest;
import com.example.register.courses.section.prerequisite.dto.PrerequisiteResponseDTO;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class PrerequisiteService {

    private final PrerequisiteRepository prerequisiteRepository;
    private final CourseRepository courseRepository;

    public PrerequisiteService(PrerequisiteRepository prerequisiteRepository,
                               CourseRepository courseRepository) {
        this.prerequisiteRepository = prerequisiteRepository;
        this.courseRepository = courseRepository;
    }

    // 1. Lấy danh sách môn tiên quyết của 1 môn học
    public List<PrerequisiteResponseDTO> getPrerequisitesByCourse(Long courseId) {
        if (!courseRepository.existsById(courseId)) {
            throw new RuntimeException("Lỗi: Không tìm thấy môn học có ID: " + courseId);
        }
        return prerequisiteRepository.findByCourseId(courseId).stream()
                .map(this::mapToDTO)
                .toList();
    }

    // 2. Thêm điều kiện môn tiên quyết
    @Transactional
    public PrerequisiteResponseDTO addPrerequisite(AddPrerequisiteRequest request) {
        Long courseId = request.getCourseId();
        Long prereqId = request.getPrerequisiteCourseId();

        if (courseId.equals(prereqId)) {
            throw new RuntimeException("Lỗi: Một môn học không thể làm môn tiên quyết của chính nó!");
        }

        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new RuntimeException("Lỗi: Không tìm thấy môn học chính!"));

        Course prereqCourse = courseRepository.findById(prereqId)
                .orElseThrow(() -> new RuntimeException("Lỗi: Không tìm thấy môn học tiên quyết!"));

        if (prerequisiteRepository.existsByCourseIdAndPrerequisiteCourseId(courseId, prereqId)) {
            throw new RuntimeException("Lỗi: Ràng buộc môn tiên quyết này đã tồn tại!");
        }

        // Kiểm tra phụ thuộc vòng (Ví dụ: A cần B, thì B không được cần A hoặc chuỗi dẫn tới A)
        if (hasCircularDependency(courseId, prereqId)) {
            throw new RuntimeException("Lỗi: Xung đột phụ thuộc vòng! Môn '" + course.getCourseName()
                    + "' đang là điều kiện tiên quyết (trực tiếp hoặc gián tiếp) của môn '"
                    + prereqCourse.getCourseName() + "'.");
        }

        Prerequisite prerequisite = Prerequisite.builder()
                .course(course)
                .prerequisiteCourse(prereqCourse)
                .build();

        return mapToDTO(prerequisiteRepository.save(prerequisite));
    }

    // 3. Xóa ràng buộc tiên quyết
    @Transactional
    public void removePrerequisite(Long id) {
        if (!prerequisiteRepository.existsById(id)) {
            throw new RuntimeException("Lỗi: Không tìm thấy ràng buộc môn tiên quyết có ID: " + id);
        }
        prerequisiteRepository.deleteById(id);
    }

    // Thuật toán kiểm tra xem courseId có đang nằm trong chuỗi tiên quyết của prereqId hay không
    private boolean hasCircularDependency(Long targetCourseId, Long startPrereqId) {
        Set<Long> visited = new HashSet<>();
        Queue<Long> queue = new LinkedList<>();
        queue.add(startPrereqId);

        while (!queue.isEmpty()) {
            Long currentId = queue.poll();
            if (currentId.equals(targetCourseId)) {
                return true;
            }
            if (visited.add(currentId)) {
                List<Prerequisite> parents = prerequisiteRepository.findByCourseId(currentId);
                for (Prerequisite p : parents) {
                    queue.add(p.getPrerequisiteCourse().getId());
                }
            }
        }
        return false;
    }

    private PrerequisiteResponseDTO mapToDTO(Prerequisite p) {
        Course mainCourse = p.getCourse();
        Course preCourse = p.getPrerequisiteCourse();
        return PrerequisiteResponseDTO.builder()
                .id(p.getId())
                .courseId(mainCourse.getId())
                .courseCode(mainCourse.getCourseCode())
                .courseName(mainCourse.getCourseName())
                .prerequisiteCourseId(preCourse.getId())
                .prerequisiteCourseCode(preCourse.getCourseCode())
                .prerequisiteCourseName(preCourse.getCourseName())
                .prerequisiteCredits(preCourse.getCredits())
                .build();
    }
}