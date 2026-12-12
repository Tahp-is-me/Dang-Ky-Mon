package com.example.register.courses.section.schedule;

import com.example.register.courses.section.schedule.ScheduleService.CreateScheduleRequest;
import com.example.register.courses.section.schedule.ScheduleService.ScheduleResponseDTO;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class ScheduleController {
    private final ScheduleService service;

    public ScheduleController(ScheduleService service) {
        this.service = service;
    }

    @GetMapping({"/api/admin/sections/{sectionId}/schedules", "/api/sections/{sectionId}/schedules"})
    public List<ScheduleResponseDTO> getSchedules(@PathVariable Long sectionId) {
        return service.getSchedulesBySection(sectionId);
    }

    @PostMapping({"/api/admin/schedules", "/api/schedules"})
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public ScheduleResponseDTO createSchedule(@Valid @RequestBody CreateScheduleRequest request) {
        return service.createSchedule(request);
    }
}