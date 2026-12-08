package com.example.register.courses.section.schedule;

import com.example.register.courses.catalog.room.Room;
import com.example.register.courses.section.section.Section;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "schedules")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Schedule {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", columnDefinition = "int")
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "section_id", nullable = false)
    private Section section;

    @Column(name = "day_of_week", nullable = false, columnDefinition = "tinyint")
    private Integer dayOfWeek;

    @Column(name = "start_period", nullable = false, columnDefinition = "tinyint")
    private Integer startPeriod;

    @Column(name = "end_period", nullable = false, columnDefinition = "tinyint")
    private Integer endPeriod;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "room_id", nullable = false)
    private Room room;

    @Builder.Default
    @Column(name = "start_week", nullable = false, columnDefinition = "tinyint")
    private Integer startWeek = 1;

    @Builder.Default
    @Column(name = "end_week", nullable = false, columnDefinition = "tinyint")
    private Integer endWeek = 15;

    @Builder.Default
    @Column(name = "is_public", columnDefinition = "tinyint")
    private Integer isPublic = 1;
}