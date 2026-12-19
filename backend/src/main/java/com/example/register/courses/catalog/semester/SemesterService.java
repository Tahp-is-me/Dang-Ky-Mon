package com.example.register.courses.catalog.semester;

import com.example.register.courses.catalog.semester.dto.CreateSemesterRequest;
import com.example.register.courses.catalog.semester.dto.UpdateRegistrationWindowRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class SemesterService {

    private final SemesterRepository semesterRepository;

    public SemesterService(SemesterRepository semesterRepository) {
        this.semesterRepository = semesterRepository;
    }

    // Hàm kiểm tra tính hợp lệ của các mốc thời gian
    private void validateSemesterDates(LocalDate startDate, LocalDate endDate,
                                       LocalDateTime regStart, LocalDateTime regEnd) {
        if (!endDate.isAfter(startDate)) {
            throw new RuntimeException("Lỗi: Ngày kết thúc học kỳ phải sau ngày bắt đầu học kỳ!");
        }

        if ((regStart != null && regEnd == null) || (regStart == null && regEnd != null)) {
            throw new RuntimeException("Lỗi: Phải nhập đầy đủ cả thời gian mở và đóng đăng ký tín chỉ!");
        }

        if (regStart != null && regEnd != null) {
            if (!regEnd.isAfter(regStart)) {
                throw new RuntimeException("Lỗi: Thời gian đóng đăng ký phải sau thời gian mở đăng ký!");
            }
            if (regEnd.toLocalDate().isAfter(endDate)) {
                throw new RuntimeException("Lỗi: Thời gian đóng đăng ký không được vượt quá ngày kết thúc học kỳ!");
            }
        }
    }

    // 1. Tạo mới học kỳ
    @Transactional
    public Semester createSemester(CreateSemesterRequest request) {
        if (semesterRepository.existsBySemesterCode(request.getSemesterCode())) {
            throw new RuntimeException("Lỗi: Mã học kỳ đã tồn tại!");
        }

        validateSemesterDates(
                request.getStartDate(),
                request.getEndDate(),
                request.getRegistrationStart(),
                request.getRegistrationEnd()
        );

        int activeFlag = (request.getIsActive() != null && request.getIsActive() == 1) ? 1 : 0;
        if (activeFlag == 1) {
            semesterRepository.deactivateAllSemesters();
        }

        Semester semester = Semester.builder()
                .semesterCode(request.getSemesterCode())
                .semesterName(request.getSemesterName())
                .startDate(request.getStartDate())
                .endDate(request.getEndDate())
                .registrationStart(request.getRegistrationStart())
                .registrationEnd(request.getRegistrationEnd())
                .isActive(activeFlag)
                .isPublic(1) // Mặc định hiển thị khi tạo mới
                .isRegistrationOpen(0) // Mặc định đóng cổng đăng ký đến khi Admin bật
                .build();

        return semesterRepository.save(semester);
    }

    // 2. Lấy danh sách tất cả học kỳ (sắp xếp mới nhất lên đầu)
    public List<Semester> getAllSemesters() {
        return semesterRepository.findAllByOrderByStartDateDesc();
    }

    // Lấy danh sách học kỳ chưa bị xóa mềm (isPublic = 1)
    public List<Semester> getPublicSemesters() {
        return semesterRepository.findByIsPublicOrderByStartDateDesc(1);
    }

    // 3. Lấy học kỳ hiện hành (isActive = 1)
    public Semester getActiveSemester() {
        return semesterRepository.findFirstByIsActive(1)
                .orElseThrow(() -> new RuntimeException("Hiện chưa có học kỳ nào được kích hoạt!"));
    }

    // 4. Lấy chi tiết 1 học kỳ
    public Semester getSemesterById(Long id) {
        return semesterRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy học kỳ có ID: " + id));
    }

    // 5. Cập nhật toàn bộ thông tin học kỳ
    @Transactional
    public Semester updateSemester(Long id, CreateSemesterRequest request) {
        Semester semester = getSemesterById(id);

        if (!semester.getSemesterCode().equals(request.getSemesterCode())
                && semesterRepository.existsBySemesterCode(request.getSemesterCode())) {
            throw new RuntimeException("Lỗi: Mã học kỳ mới đã tồn tại!");
        }

        LocalDateTime newRegStart = request.getRegistrationStart() != null
                ? request.getRegistrationStart()
                : semester.getRegistrationStart();
        LocalDateTime newRegEnd = request.getRegistrationEnd() != null
                ? request.getRegistrationEnd()
                : semester.getRegistrationEnd();

        validateSemesterDates(
                request.getStartDate(),
                request.getEndDate(),
                newRegStart,
                newRegEnd
        );

        if (request.getIsActive() != null && request.getIsActive() == 1 && !Integer.valueOf(1).equals(semester.getIsActive())) {
            // Không cho phép kích hoạt học kỳ đang bị ẩn (xóa mềm)
            if (Integer.valueOf(0).equals(semester.getIsPublic())) {
                throw new RuntimeException("Lỗi: Học kỳ này đang bị ẩn, vui lòng khôi phục trước khi kích hoạt!");
            }
            semesterRepository.deactivateAllSemesters();
            semester.setIsActive(1);
            semester.setIsRegistrationOpen(0);
        } else if (request.getIsActive() != null) {
            int activeFlag = request.getIsActive() == 1 ? 1 : 0;
            semester.setIsActive(activeFlag);
            if (activeFlag == 0) {
                semester.setIsRegistrationOpen(0);
            }
        }

        semester.setSemesterCode(request.getSemesterCode());
        semester.setSemesterName(request.getSemesterName());
        semester.setStartDate(request.getStartDate());
        semester.setEndDate(request.getEndDate());
        semester.setRegistrationStart(newRegStart);
        semester.setRegistrationEnd(newRegEnd);

        return semesterRepository.save(semester);
    }

    // 6. Cập nhật / gia hạn nhanh khung giờ đăng ký tín chỉ
    @Transactional
    public Semester updateRegistrationWindow(Long id, UpdateRegistrationWindowRequest request) {
        Semester semester = getSemesterById(id);

        validateSemesterDates(
                semester.getStartDate(),
                semester.getEndDate(),
                request.getRegistrationStart(),
                request.getRegistrationEnd()
        );

        semester.setRegistrationStart(request.getRegistrationStart());
        semester.setRegistrationEnd(request.getRegistrationEnd());

        return semesterRepository.save(semester);
    }

    // 7. Kích hoạt 1 học kỳ làm học kỳ hiện hành (tắt các học kỳ khác + đóng đăng ký kỳ cũ)
    @Transactional
    public Semester activateSemester(Long id) {
        Semester semester = getSemesterById(id);
        if (Integer.valueOf(0).equals(semester.getIsPublic())) {
            throw new RuntimeException("Lỗi: Không thể kích hoạt học kỳ đang bị ẩn (xóa mềm)!");
        }
        semesterRepository.deactivateAllSemesters();
        semester.setIsActive(1);
        semester.setIsRegistrationOpen(0);
        return semesterRepository.save(semester);
    }

    // 8. Xóa mềm học kỳ (đổi isPublic = 0)
    @Transactional
    public void deleteSemester(Long id) {
        Semester semester = getSemesterById(id);
        if (Integer.valueOf(1).equals(semester.getIsActive())) {
            throw new RuntimeException("Lỗi: Không thể xóa học kỳ đang được kích hoạt (isActive = 1)!");
        }
        semester.setIsPublic(0);
        semester.setIsRegistrationOpen(0);
        semesterRepository.save(semester);
    }

    // 9. Khôi phục / bật tắt trạng thái hiển thị (isPublic: 1 <-> 0)
    @Transactional
    public Semester toggleSemesterPublicStatus(Long id) {
        Semester semester = getSemesterById(id);
        if (Integer.valueOf(1).equals(semester.getIsActive()) && Integer.valueOf(1).equals(semester.getIsPublic())) {
            throw new RuntimeException("Lỗi: Không thể ẩn học kỳ đang được kích hoạt!");
        }
        int newStatus = Integer.valueOf(1).equals(semester.getIsPublic()) ? 0 : 1;
        semester.setIsPublic(newStatus);
        if (newStatus == 0) {
            semester.setIsRegistrationOpen(0);
        }
        return semesterRepository.save(semester);
    }

    // 10. Bật / tắt trạng thái mở đăng ký học phần (isRegistrationOpen: 1 <-> 0)
    @Transactional
    public Semester toggleRegistrationStatus(Long id) {
        Semester semester = getSemesterById(id);

        if (Integer.valueOf(0).equals(semester.getIsPublic())) {
            throw new RuntimeException("Lỗi: Học kỳ đang bị ẩn, không thể mở/đóng đăng ký!");
        }

        if (!Integer.valueOf(1).equals(semester.getIsActive())) {
            throw new RuntimeException("Lỗi: Chỉ có thể mở cổng đăng ký cho học kỳ đang được kích hoạt (isActive = 1)!");
        }

        int newStatus = Integer.valueOf(1).equals(semester.getIsRegistrationOpen()) ? 0 : 1;
        semester.setIsRegistrationOpen(newStatus);
        return semesterRepository.save(semester);
    }
}