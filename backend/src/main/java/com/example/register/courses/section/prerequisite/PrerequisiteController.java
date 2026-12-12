package com.example.register.courses.section.prerequisite;

import com.example.register.courses.section.prerequisite.dto.AddPrerequisiteRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping({"/api/admin", "/api"})
public class PrerequisiteController {

    private final PrerequisiteService prerequisiteService;

    public PrerequisiteController(
            PrerequisiteService prerequisiteService
    ) {
        this.prerequisiteService = prerequisiteService;
    }

    // 1. Lấy danh sách môn tiên quyết
    // Cả sinh viên và Admin đều có thể gọi
    @GetMapping("/courses/{courseId}/prerequisites")
    public ResponseEntity<?> getPrerequisitesByCourse(
            @PathVariable Long courseId
    ) {

        return ResponseEntity.ok(
                prerequisiteService.getPrerequisitesByCourse(
                        courseId
                )
        );
    }

    // 2. Thêm môn tiên quyết (Chỉ Admin)
    @PostMapping("/prerequisites")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> addPrerequisite(
            @Valid @RequestBody AddPrerequisiteRequest request
    ) {

        return ResponseEntity.ok(
                prerequisiteService.addPrerequisite(request)
        );
    }

    // 3. Xóa môn tiên quyết (Chỉ Admin)
    @DeleteMapping("/prerequisites/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> removePrerequisite(
            @PathVariable Long id
    ) {

        prerequisiteService.removePrerequisite(id);

        return ResponseEntity.ok(
                Map.of(
                        "message",
                        "Xóa điều kiện môn tiên quyết thành công!"
                )
        );
    }
}