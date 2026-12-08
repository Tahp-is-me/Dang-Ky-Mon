package com.example.register.courses.section.section;

import com.example.register.courses.catalog.course.Course;
import com.example.register.courses.catalog.course.CourseRepository;
import com.example.register.courses.catalog.lecturer.Lecturer;
import com.example.register.courses.catalog.lecturer.LecturerRepository;
import com.example.register.courses.section.section.dto.CreateSectionRequest;
import com.example.register.courses.section.section.dto.SectionResponseDTO;
import com.example.register.courses.section.section.dto.UpdateSectionRequest;
import com.example.register.courses.catalog.semester.Semester;
import com.example.register.courses.catalog.semester.SemesterRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

@Service
public class SectionService {

    private static final Set<String> VALID_STATUSES = Set.of("open", "closed", "cancelled");

    private final SectionRepository sectionRepository;
    private final CourseRepository courseRepository;
    private final SemesterRepository semesterRepository;
    private final LecturerRepository lecturerRepository;

    public SectionService(SectionRepository sectionRepository,
                          CourseRepository courseRepository,
                          SemesterRepository semesterRepository,
                          LecturerRepository lecturerRepository) {
        this.sectionRepository = sectionRepository;
        this.courseRepository = courseRepository;
        this.semesterRepository = semesterRepository;
        this.lecturerRepository = lecturerRepository;
    }

    // 1. Lấy danh sách lớp học phần (có lọc & tìm kiếm)
    public List<SectionResponseDTO> getSections(Long semesterId, Long courseId, Long lecturerId, String status, String keyword) {
        String cleanKeyword = (keyword != null && !keyword.trim().isEmpty()) ? keyword.trim() : null;
        String cleanStatus = (status != null && !status.trim().isEmpty()) ? status.trim().toLowerCase() : null;

        return sectionRepository.searchSections(semesterId, courseId, lecturerId, cleanStatus, cleanKeyword)
                .stream()
                .map(this::mapToDTO)
                .toList();
    }

    // 2. Lấy chi tiết 1 lớp học phần
    public SectionResponseDTO getSectionById(Long id) {
        Section section = sectionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Lỗi: Không tìm thấy lớp học phần có ID: " + id));
        return mapToDTO(section);
    }

    // 3. Tạo lớp học phần mới
    @Transactional
    public SectionResponseDTO createSection(CreateSectionRequest request) {
        String code = request.getSectionCode().trim();
        if (sectionRepository.existsBySectionCode(code)) {
            throw new RuntimeException("Lỗi: Mã lớp học phần '" + code + "' đã tồn tại!");
        }

        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new RuntimeException("Lỗi: Không tìm thấy môn học!"));
        if (course.getIsPublic() != null && course.getIsPublic() == 0) {
            throw new RuntimeException("Lỗi: Môn học này đã bị ẩn/ngừng hoạt động!");
        }

        Semester semester = semesterRepository.findById(request.getSemesterId())
                .orElseThrow(() -> new RuntimeException("Lỗi: Không tìm thấy học kỳ!"));
        if (semester.getIsPublic() != null && semester.getIsPublic() == 0) {
            throw new RuntimeException("Lỗi: Học kỳ này đã bị ẩn/ngừng hoạt động!");
        }

        Lecturer lecturer = lecturerRepository.findById(request.getLecturerId())
                .orElseThrow(() -> new RuntimeException("Lỗi: Không tìm thấy giảng viên!"));
        if (lecturer.getIsPublic() != null && lecturer.getIsPublic() == 0) {
            throw new RuntimeException("Lỗi: Giảng viên này đã bị ẩn/ngừng hoạt động!");
        }

        Section section = Section.builder()
                .sectionCode(code)
                .course(course)
                .semester(semester)
                .lecturer(lecturer)
                .maxCapacity(request.getMaxCapacity())
                .currentEnrollment(0)
                .status("open")
                .isPublic(1)
                .build();

        return mapToDTO(sectionRepository.save(section));
    }

    // 4. Cập nhật lớp học phần
    @Transactional
    public SectionResponseDTO updateSection(Long id, UpdateSectionRequest request) {
        Section section = sectionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Lỗi: Không tìm thấy lớp học phần có ID: " + id));

        String newCode = request.getSectionCode().trim();
        if (sectionRepository.existsBySectionCodeAndIdNot(newCode, id)) {
            throw new RuntimeException("Lỗi: Mã lớp học phần '" + newCode + "' đã được sử dụng bởi lớp khác!");
        }

        String newStatus = request.getStatus().trim().toLowerCase();
        if (!VALID_STATUSES.contains(newStatus)) {
            throw new RuntimeException("Lỗi: Trạng thái không hợp lệ! Chỉ chấp nhận: open, closed, cancelled.");
        }

        if (request.getMaxCapacity() < section.getCurrentEnrollment()) {
            throw new RuntimeException("Lỗi: Sĩ số tối đa mới (" + request.getMaxCapacity()
                    + ") không được nhỏ hơn số sinh viên đã đăng ký hiện tại (" + section.getCurrentEnrollment() + ")!");
        }

        Lecturer lecturer = lecturerRepository.findById(request.getLecturerId())
                .orElseThrow(() -> new RuntimeException("Lỗi: Không tìm thấy giảng viên!"));
        if (lecturer.getIsPublic() != null && lecturer.getIsPublic() == 0) {
            throw new RuntimeException("Lỗi: Giảng viên này đã bị ẩn/ngừng hoạt động!");
        }

        section.setSectionCode(newCode);
        section.setLecturer(lecturer);
        section.setMaxCapacity(request.getMaxCapacity());
        section.setStatus(newStatus);

        return mapToDTO(sectionRepository.save(section));
    }

    // 5. Xóa mềm lớp học phần (is_public = 0)
    @Transactional
    public void deleteSection(Long id) {
        Section section = sectionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Lỗi: Không tìm thấy lớp học phần có ID: " + id));

        if (section.getCurrentEnrollment() > 0) {
            throw new RuntimeException("Lỗi: Không thể xóa lớp học phần đã có "
                    + section.getCurrentEnrollment() + " sinh viên đăng ký! Hãy chuyển trạng thái sang 'cancelled' nếu muốn hủy lớp.");
        }

        section.setIsPublic(0);
        section.setStatus("cancelled");
        sectionRepository.save(section);
    }

    private SectionResponseDTO mapToDTO(Section s) {
        Course c = s.getCourse();
        Semester sem = s.getSemester();
        Lecturer lec = s.getLecturer();
        int available = Math.max(0, s.getMaxCapacity() - s.getCurrentEnrollment());

        return SectionResponseDTO.builder()
                .id(s.getId())
                .sectionCode(s.getSectionCode())
                .courseId(c.getId())
                .courseCode(c.getCourseCode())
                .courseName(c.getCourseName())
                .credits(c.getCredits())
                .semesterId(sem.getId())
                .semesterCode(sem.getSemesterCode())
                .semesterName(sem.getSemesterName())
                .lecturerId(lec.getId())
                .lecturerCode(lec.getLecturerCode())
                .lecturerName(lec.getFullName())
                .maxCapacity(s.getMaxCapacity())
                .currentEnrollment(s.getCurrentEnrollment())
                .availableSlots(available)
                .status(s.getStatus())
                .isPublic(s.getIsPublic())
                .build();
    }
}