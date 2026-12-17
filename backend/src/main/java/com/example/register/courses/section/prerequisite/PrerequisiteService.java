package com.example.register.courses.section.prerequisite;

import com.example.register.courses.catalog.course.Course;
import com.example.register.courses.catalog.course.CourseRepository;
import com.example.register.courses.section.prerequisite.dto.AddPrerequisiteRequest;
import com.example.register.courses.section.prerequisite.dto.PrerequisiteResponseDTO;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;

@Service
public class PrerequisiteService {

    private final PrerequisiteRepository prerequisiteRepository;
    private final CourseRepository courseRepository;
    private final JdbcTemplate jdbc;

    public PrerequisiteService(PrerequisiteRepository prerequisiteRepository,
                               CourseRepository courseRepository,
                               JdbcTemplate jdbc) {
        this.prerequisiteRepository = prerequisiteRepository;
        this.courseRepository = courseRepository;
        this.jdbc = jdbc;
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

    // 4. Lấy danh sách môn của ngành sinh viên kèm môn tiên quyết và trạng thái từng môn
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getStudentPrerequisites(String username) {
        if (username == null || username.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Chưa xác thực người dùng");
        }

        StudentInfo student = jdbc.query("""
                SELECT s.id, s.major_id FROM students s JOIN users u ON u.id = s.user_id
                WHERE u.username = ? AND u.status = 'active' AND u.role = 'student'
                  AND u.is_public = 1 AND s.is_public = 1
                """,
                (rs, n) -> new StudentInfo(rs.getLong("id"), rs.getLong("major_id")), username)
                .stream().findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Không tìm thấy hồ sơ sinh viên hợp lệ"));

        Map<Long, String> resultByCourse = resultStatuses(student.id());
        List<MajorCourseRow> courses = majorCourses(student.majorId());
        List<PrerequisiteRow> prerequisiteRows = prerequisiteRows(student.majorId());

        List<Map<String, Object>> response = new ArrayList<>();
        for (MajorCourseRow course : courses) {
            List<Map<String, Object>> prerequisites = new ArrayList<>();
            boolean eligible = true;
            for (PrerequisiteRow p : prerequisiteRows) {
                if (!p.courseId().equals(course.courseId())) continue;
                String status = resultByCourse.get(p.prerequisiteCourseId());
                Map<String, Object> item = new LinkedHashMap<>();
                item.put("id", p.id());
                item.put("prerequisiteCourseId", p.prerequisiteCourseId());
                item.put("prerequisiteCourseCode", p.prerequisiteCourseCode());
                item.put("prerequisiteCourseName", p.prerequisiteCourseName());
                item.put("prerequisiteCredits", p.prerequisiteCredits());
                item.put("resultStatus", status);
                if (!"passed".equals(status)) eligible = false;
                prerequisites.add(item);
            }
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("courseId", course.courseId());
            item.put("courseCode", course.courseCode());
            item.put("courseName", course.courseName());
            item.put("credits", course.credits());
            item.put("courseType", course.courseType());
            item.put("resultStatus", resultByCourse.get(course.courseId()));
            item.put("eligible", eligible);
            item.put("prerequisites", prerequisites);
            response.add(item);
        }
        return response;
    }

    record StudentInfo(Long id, Long majorId) {}
    record MajorCourseRow(Long courseId, String courseCode, String courseName, Integer credits, String courseType) {}
    record PrerequisiteRow(Long id, Long courseId, Long prerequisiteCourseId, String prerequisiteCourseCode,
                           String prerequisiteCourseName, Integer prerequisiteCredits) {}

    // Trạng thái kết quả mới nhất của từng môn: ưu tiên 'passed' nếu đã từng đạt.
    private Map<Long, String> resultStatuses(Long studentId) {
        Map<Long, String> map = new HashMap<>();
        jdbc.query("SELECT course_id, status FROM academic_results WHERE student_id = ?",
                rs -> {
                    Long courseId = rs.getLong("course_id");
                    String status = rs.getString("status");
                    if ("passed".equals(status) || !map.containsKey(courseId)) {
                        map.put(courseId, status);
                    }
                }, studentId);
        return map;
    }

    // Danh sách môn thuộc ngành của sinh viên.
    private List<MajorCourseRow> majorCourses(Long majorId) {
        return jdbc.query("""
                SELECT c.id AS courseId, c.course_code AS courseCode, c.course_name AS courseName,
                       c.credits, mc.course_type AS courseType
                FROM major_courses mc JOIN courses c ON c.id = mc.course_id
                WHERE mc.major_id = ?
                ORDER BY c.course_code
                """,
                (rs, n) -> new MajorCourseRow(
                        rs.getLong("courseId"), rs.getString("courseCode"), rs.getString("courseName"),
                        rs.getInt("credits"), rs.getString("courseType")), majorId);
    }

    // Danh sách môn tiên quyết của các môn thuộc ngành.
    private List<PrerequisiteRow> prerequisiteRows(Long majorId) {
        return jdbc.query("""
                SELECT p.id, p.course_id, p.prerequisite_course_id,
                       c.course_code AS prerequisiteCourseCode, c.course_name AS prerequisiteCourseName,
                       c.credits AS prerequisiteCredits
                FROM prerequisites p
                JOIN courses c ON c.id = p.prerequisite_course_id
                JOIN major_courses mc ON mc.course_id = p.course_id AND mc.major_id = ?
                ORDER BY c.course_code
                """,
                (rs, n) -> new PrerequisiteRow(
                        rs.getLong("id"), rs.getLong("course_id"), rs.getLong("prerequisite_course_id"),
                        rs.getString("prerequisiteCourseCode"), rs.getString("prerequisiteCourseName"),
                        rs.getInt("prerequisiteCredits")), majorId);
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