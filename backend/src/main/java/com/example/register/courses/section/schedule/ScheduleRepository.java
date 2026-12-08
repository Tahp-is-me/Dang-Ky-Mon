package com.example.register.courses.section.schedule;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ScheduleRepository extends JpaRepository<Schedule, Long> {
    List<Schedule> findBySectionIdAndIsPublicOrderByDayOfWeekAscStartPeriodAscStartWeekAscIdAsc(
            Long sectionId, Integer isPublic);

    // Chỉ xét lịch đang sử dụng trong cùng học kỳ;
    // lớp closed vẫn có lịch học.
    @Query("""
        SELECT s FROM Schedule s
        WHERE s.isPublic = 1 AND s.section.isPublic = 1
          AND s.section.status <> 'cancelled'
          AND s.section.semester.id = :semesterId
          AND s.dayOfWeek = :dayOfWeek
          AND (s.room.id = :roomId OR s.section.lecturer.id = :lecturerId)
          AND s.section.id <> :excludedSectionId
        ORDER BY s.id
        """)
    List<Schedule> findCandidates(@Param("semesterId") Long semesterId,
                                  @Param("dayOfWeek") Integer dayOfWeek,
                                  @Param("roomId") Long roomId,
                                  @Param("lecturerId") Long lecturerId,
                                  @Param("excludedSectionId") Long excludedSectionId);
}