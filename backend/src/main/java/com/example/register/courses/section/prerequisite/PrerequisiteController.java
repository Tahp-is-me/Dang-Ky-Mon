package com.example.register.courses.section.prerequisite;

import com.example.register.courses.section.prerequisite.dto.AddPrerequisiteRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class PrerequisiteController {

    private final PrerequisiteService prerequisiteService;

    public PrerequisiteController(PrerequisiteService prerequisiteService) {
        this.prerequisiteService = prerequisiteService;
    }

    // 1. GET /api/admin/courses/{courseId}/prerequisites (Cả SV & Admin đều gọi được)
    @GetMapping("/courses/{courseId}/prerequisites")
    public ResponseEntity<?> getPrerequisitesByCourse(@PathVariable Long courseId) {
        return ResponseEntity.ok(prerequisiteService.getPrerequisitesByCourse(courseId));
    }

    // 2. POST /api/admin/prerequisites (Chỉ Admin)
    @PostMapping("/prerequisites")
    public ResponseEntity<?> addPrerequisite(@Valid @RequestBody AddPrerequisiteRequest request) {
        return ResponseEntity.ok(prerequisiteService.addPrerequisite(request));
    }

    // 3. DELETE /api/admin/prerequisites/{id} (Chỉ Admin)
    @DeleteMapping("/prerequisites/{id}")
    public ResponseEntity<?> removePrerequisite(@PathVariable Long id) {
        prerequisiteService.removePrerequisite(id);
        return ResponseEntity.ok(Map.of("message", "Xóa điều kiện môn tiên quyết thành công!"));
    }
}