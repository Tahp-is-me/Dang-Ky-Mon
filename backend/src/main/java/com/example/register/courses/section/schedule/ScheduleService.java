package com.example.register.courses.section.schedule;

import com.example.register.courses.catalog.room.Room;
import com.example.register.courses.catalog.room.RoomRepository;
import com.example.register.courses.section.section.Section;
import com.example.register.courses.section.section.SectionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Propagation;
import jakarta.validation.constraints.*;
import lombok.Data;

@Service
public class ScheduleService {
    private final ScheduleRepository schedules;
    private final SectionRepository sections;
    private final RoomRepository rooms;
    private final JdbcTemplate jdbc;

    public ScheduleService(ScheduleRepository schedules,
                           SectionRepository sections,
                           RoomRepository rooms,
                           JdbcTemplate jdbc) {
        this.schedules = schedules;
        this.sections = sections;
        this.rooms = rooms;
        this.jdbc = jdbc;
    }

    // 1. Lấy danh sách lịch học của lớp học phần
    @Transactional(readOnly = true)
    public List<ScheduleResponseDTO> getSchedulesBySection(Long sectionId) {
        Section section = findSection(sectionId);

        if (!Integer.valueOf(1).equals(section.getIsPublic()))
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Không tìm thấy lớp học phần đang hiển thị"
            );

        return schedules
                .findBySectionIdAndIsPublicOrderByDayOfWeekAscStartPeriodAscStartWeekAscIdAsc(
                        sectionId, 1
                )
                .stream()
                .map(ScheduleResponseDTO::from)
                .toList();
    }

    // 2. Tạo lịch học mới
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public ScheduleResponseDTO createSchedule(CreateScheduleRequest request) {

        // Kiểm tra thời gian học hợp lệ
        if (request.getDayOfWeek() == null
                || request.getStartPeriod() == null
                || request.getEndPeriod() == null
                || request.getStartWeek() == null
                || request.getEndWeek() == null
                || !validRange(
                request.getDayOfWeek(),
                request.getStartPeriod(),
                request.getEndPeriod(),
                request.getStartWeek(),
                request.getEndWeek()
        )) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Thời gian không hợp lệ: thứ 2-8, "
                            + "tiết bắt đầu < tiết kết thúc, "
                            + "tuần bắt đầu <= tuần kết thúc"
            );
        }

        if (request.getSectionId() == null || request.getRoomId() == null)
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Thiếu ID lớp học phần hoặc phòng học"
            );

        Long semesterId = lockSectionAndSemester(request.getSectionId());

        // Kiểm tra lớp học phần
        Section section = findSection(request.getSectionId());

        if (!Integer.valueOf(1).equals(section.getIsPublic())
                || "cancelled".equals(section.getStatus()))
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Không thể xếp lịch cho lớp đã ẩn hoặc đã hủy"
            );

        // Kiểm tra học kỳ và giảng viên
        if (!Integer.valueOf(1).equals(section.getSemester().getIsPublic())
                || !Integer.valueOf(1).equals(section.getLecturer().getIsPublic()))
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Học kỳ hoặc giảng viên đã ngừng hoạt động"
            );

        // Kiểm tra phòng học
        Room room = rooms.findById(request.getRoomId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy phòng học"
                ));

        if (!Integer.valueOf(1).equals(room.getIsPublic()))
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Phòng học đã ngừng hoạt động"
            );

        // Không loại trừ chính lớp đang xếp:
        // Một lớp cũng không thể có hai ca trùng nhau.
        checkOverlap(
                semesterId,
                room.getId(),
                section.getLecturer().getId(),
                request.getDayOfWeek(),
                request.getStartPeriod(),
                request.getEndPeriod(),
                request.getStartWeek(),
                request.getEndWeek(),
                null
        );

        // Tạo lịch học nếu không có xung đột
        Schedule schedule = Schedule.builder()
                .section(section)
                .room(room)
                .dayOfWeek(request.getDayOfWeek())
                .startPeriod(request.getStartPeriod())
                .endPeriod(request.getEndPeriod())
                .startWeek(request.getStartWeek())
                .endWeek(request.getEndWeek())
                .isPublic(1)
                .build();

        return ScheduleResponseDTO.from(
                schedules.saveAndFlush(schedule)
        );
    }

    // 3. Tìm lớp học phần
    private Section findSection(Long id) {
        return sections.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy lớp học phần"
                ));
    }

    // 4. Khóa lớp học phần và học kỳ
    // Cùng thứ tự khóa với EnrollmentService:
    // lớp trước, học kỳ sau.
    // Khóa học kỳ giúp hai yêu cầu xếp lịch cho
    // hai lớp khác nhau không cùng vượt qua check.
    @Transactional(propagation = Propagation.MANDATORY)
    public Long lockSectionAndSemester(Long sectionId) {

        Long semesterId = jdbc.query(
                        "SELECT semester_id FROM sections WHERE id = ? FOR UPDATE",
                        (rs, n) -> rs.getLong(1),
                        sectionId
                )
                .stream()
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy lớp học phần"
                ));

        jdbc.queryForObject(
                "SELECT id FROM semesters WHERE id = ? FOR UPDATE",
                Long.class,
                semesterId
        );

        return semesterId;
    }

    // 5. Kiểm tra trùng phòng học và lịch giảng viên
    public void checkOverlap(
            Long semesterId,
            Long roomId,
            Long lecturerId,
            int day,
            int startPeriod,
            int endPeriod,
            int startWeek,
            int endWeek,
            Long excludedSectionId
    ) {

        for (Schedule old : schedules.findCandidates(
                semesterId,
                day,
                roomId,
                lecturerId,
                excludedSectionId == null ? 0L : excludedSectionId
        )) {

            if (!overlaps(
                    day,
                    startPeriod,
                    endPeriod,
                    startWeek,
                    endWeek,
                    old.getDayOfWeek(),
                    old.getStartPeriod(),
                    old.getEndPeriod(),
                    old.getStartWeek(),
                    old.getEndWeek()
            )) continue;

            boolean sameRoom = roomId.equals(
                    old.getRoom().getId()
            );

            boolean sameLecturer = lecturerId.equals(
                    old.getSection().getLecturer().getId()
            );

            String type = sameRoom && sameLecturer
                    ? "Trùng phòng học và lịch giảng viên"
                    : sameRoom
                    ? "Trùng phòng học"
                    : "Trùng lịch giảng viên";

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    type + " với lớp "
                            + old.getSection().getSectionCode()
                            + " (lịch ID " + old.getId() + ")"
            );
        }
    }

    // 6. Thuật toán Check Overlap
    public static boolean overlaps(
            int dayA,
            int startA,
            int endA,
            int weekStartA,
            int weekEndA,
            int dayB,
            int startB,
            int endB,
            int weekStartB,
            int weekEndB
    ) {

        return dayA == dayB
                && startA <= endB
                && startB <= endA
                && weekStartA <= weekEndB
                && weekStartB <= weekEndA;
    }

    // 7. Kiểm tra khoảng thời gian hợp lệ
    public static boolean validRange(
            int day,
            int start,
            int end,
            int weekStart,
            int weekEnd
    ) {

        return day >= 2
                && day <= 8
                && start >= 1
                && start < end
                && end <= 127
                && weekStart >= 1
                && weekStart <= weekEnd
                && weekEnd <= 127;
    }

    // 8. DTO nhận dữ liệu từ Frontend
    // Đặt trong file Service để không tạo thêm file Java.
    @Data
    public static class CreateScheduleRequest {

        @NotNull
        @Positive
        private Long sectionId;

        @NotNull
        @Positive
        private Long roomId;

        // 2 = thứ Hai, 8 = Chủ nhật
        @NotNull
        @Min(2)
        @Max(8)
        private Integer dayOfWeek;

        @NotNull
        @Min(1)
        @Max(127)
        private Integer startPeriod;

        @NotNull
        @Min(1)
        @Max(127)
        private Integer endPeriod;

        @NotNull
        @Min(1)
        @Max(127)
        private Integer startWeek = 1;

        @NotNull
        @Min(1)
        @Max(127)
        private Integer endWeek = 15;
    }

    // 9. DTO trả về dữ liệu JSON
    public record ScheduleResponseDTO(
            Long id,
            Long sectionId,
            String sectionCode,
            Long roomId,
            String roomCode,
            String roomName,
            String building,
            Long lecturerId,
            String lecturerName,
            Integer dayOfWeek,
            Integer startPeriod,
            Integer endPeriod,
            Integer startWeek,
            Integer endWeek,
            Integer isPublic
    ) {

        public static ScheduleResponseDTO from(Schedule s) {

            return new ScheduleResponseDTO(
                    s.getId(),
                    s.getSection().getId(),
                    s.getSection().getSectionCode(),
                    s.getRoom().getId(),
                    s.getRoom().getRoomCode(),
                    s.getRoom().getRoomName(),
                    s.getRoom().getBuilding(),
                    s.getSection().getLecturer().getId(),
                    s.getSection().getLecturer().getFullName(),
                    s.getDayOfWeek(),
                    s.getStartPeriod(),
                    s.getEndPeriod(),
                    s.getStartWeek(),
                    s.getEndWeek(),
                    s.getIsPublic()
            );
        }
    }
}