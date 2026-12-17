package com.example.register.courses.section.prerequisite;

import org.springframework.web.bind.annotation.*;
import java.security.Principal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/student")
// Cung cấp REST API xem môn học tiên quyết cho sinh viên.
public class StudentPrerequisiteController {

    private final PrerequisiteService prerequisiteService;

    public StudentPrerequisiteController(PrerequisiteService prerequisiteService) {
        this.prerequisiteService = prerequisiteService;
    }

    // Sinh viên xem môn của ngành kèm môn tiên quyết và trạng thái từng môn.
    @GetMapping("/prerequisites")
    public List<Map<String, Object>> myPrerequisites(Principal principal) {
        return prerequisiteService.getStudentPrerequisites(principal == null ? null : principal.getName());
    }
}
