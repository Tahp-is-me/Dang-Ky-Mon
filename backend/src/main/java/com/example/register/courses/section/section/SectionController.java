package com.example.register.courses.section.section;

import com.example.register.courses.section.section.dto.CreateSectionRequest;
import com.example.register.courses.section.section.dto.UpdateSectionRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin/sections")
public class SectionController {

    private final SectionService sectionService;

    public SectionController(SectionService sectionService) {
        this.sectionService = sectionService;
    }

    // 1. Lấy danh sách lớp học phần + lọc (GET /api/admin/sections?semesterId=1&courseId=2...)
    @GetMapping
    public ResponseEntity<?> getSections(
            @RequestParam(required = false) Long semesterId,
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Long lecturerId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String keyword) {
        return ResponseEntity.ok(sectionService.getSections(semesterId, courseId, lecturerId, status, keyword));
    }

    // 2. Xem chi tiết 1 lớp học phần
    @GetMapping("/{id}")
    public ResponseEntity<?> getSectionById(@PathVariable Long id) {
        return ResponseEntity.ok(sectionService.getSectionById(id));
    }

    // 3. Tạo lớp học phần mới (Admin)
    @PostMapping
    public ResponseEntity<?> createSection(@Valid @RequestBody CreateSectionRequest request) {
        return ResponseEntity.ok(sectionService.createSection(request));
    }

    // 4. Cập nhật lớp học phần (Admin)
    @PutMapping("/{id}")
    public ResponseEntity<?> updateSection(@PathVariable Long id, @Valid @RequestBody UpdateSectionRequest request) {
        return ResponseEntity.ok(sectionService.updateSection(id, request));
    }

    // 5. Xóa mềm lớp học phần (Admin)
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteSection(@PathVariable Long id) {
        sectionService.deleteSection(id);
        return ResponseEntity.ok(Map.of("message", "Xóa lớp học phần thành công!"));
    }
}