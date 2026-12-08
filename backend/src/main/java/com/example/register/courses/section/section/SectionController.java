package com.example.register.courses.section.section;

import com.example.register.courses.section.section.dto.CreateSectionRequest;
import com.example.register.courses.section.section.dto.UpdateSectionRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
public class SectionController {

    private final SectionService sectionService;

    public SectionController(SectionService sectionService) {
        this.sectionService = sectionService;
    }

    // 1. Lấy danh sách lớp học phần + lọc
    // Giữ lại API trả về List ban đầu
    @GetMapping(
            value = "/api/admin/sections",
            params = {"!majorId", "!page", "!size"}
    )
    public ResponseEntity<?> getSections(
            @RequestParam(required = false) Long semesterId,
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Long lecturerId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String keyword
    ) {

        return ResponseEntity.ok(
                sectionService.getSections(
                        semesterId,
                        courseId,
                        lecturerId,
                        status,
                        keyword
                )
        );
    }

    //  API tìm kiếm và phân trang
    @GetMapping({
            "/api/sections",
            "/api/admin/sections/search"
    })
    public ResponseEntity<?> getPage(
            @RequestParam(required = false) Long semesterId,
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Long lecturerId,
            @RequestParam(required = false) Long majorId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {

        return ResponseEntity.ok(
                sectionService.getSectionsPaged(
                        semesterId,
                        courseId,
                        lecturerId,
                        majorId,
                        status,
                        keyword,
                        page,
                        size
                )
        );
    }

    // Lọc theo chuyên ngành
    @GetMapping(
            value = "/api/admin/sections",
            params = "majorId"
    )
    public ResponseEntity<?> getByMajor(
            @RequestParam(required = false) Long semesterId,
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Long lecturerId,
            @RequestParam(required = false) Long majorId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {

        return ResponseEntity.ok(
                sectionService.getSectionsPaged(
                        semesterId,
                        courseId,
                        lecturerId,
                        majorId,
                        status,
                        keyword,
                        page,
                        size
                )
        );
    }

    // Lọc có tham số page
    @GetMapping(
            value = "/api/admin/sections",
            params = {"!majorId", "page"}
    )
    public ResponseEntity<?> getByPage(
            @RequestParam(required = false) Long semesterId,
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Long lecturerId,
            @RequestParam(required = false) Long majorId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {

        return ResponseEntity.ok(
                sectionService.getSectionsPaged(
                        semesterId,
                        courseId,
                        lecturerId,
                        majorId,
                        status,
                        keyword,
                        page,
                        size
                )
        );
    }

    // Lọc có tham số size
    @GetMapping(
            value = "/api/admin/sections",
            params = {"!majorId", "!page", "size"}
    )
    public ResponseEntity<?> getBySize(
            @RequestParam(required = false) Long semesterId,
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Long lecturerId,
            @RequestParam(required = false) Long majorId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {

        return ResponseEntity.ok(
                sectionService.getSectionsPaged(
                        semesterId,
                        courseId,
                        lecturerId,
                        majorId,
                        status,
                        keyword,
                        page,
                        size
                )
        );
    }

    // 2. Xem chi tiết 1 lớp học phần
    @GetMapping({
            "/api/admin/sections/{id}",
            "/api/sections/{id}"
    })
    public ResponseEntity<?> getSectionById(
            @PathVariable Long id
    ) {

        return ResponseEntity.ok(
                sectionService.getSectionById(id)
        );
    }

    // 3. Tạo lớp học phần mới (Admin)
    @PostMapping({
            "/api/admin/sections",
            "/api/sections"
    })
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> createSection(
            @Valid @RequestBody CreateSectionRequest request
    ) {

        return ResponseEntity.ok(
                sectionService.createSection(request)
        );
    }

    // 4. Cập nhật lớp học phần (Admin)
    @PutMapping({
            "/api/admin/sections/{id}",
            "/api/sections/{id}"
    })
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> updateSection(
            @PathVariable Long id,
            @Valid @RequestBody UpdateSectionRequest request
    ) {

        return ResponseEntity.ok(
                sectionService.updateSection(id, request)
        );
    }

    // 5. Xóa mềm lớp học phần (Admin)
    @DeleteMapping("/api/admin/sections/{id}")
    public ResponseEntity<?> deleteSection(
            @PathVariable Long id
    ) {

        sectionService.deleteSection(id);

        return ResponseEntity.ok(
                Map.of(
                        "message",
                        "Xóa lớp học phần thành công!"
                )
        );
    }
}