package vn.khuongviet.apartment.controller;

import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import vn.khuongviet.apartment.dto.CommunityDtos.*;
import vn.khuongviet.apartment.service.CurrentUserService;
import vn.khuongviet.apartment.service.SurveyService;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/surveys")
public class SurveyController {
    private final SurveyService surveyService;
    private final CurrentUserService currentUserService;

    public SurveyController(SurveyService surveyService, CurrentUserService currentUserService) {
        this.surveyService = surveyService;
        this.currentUserService = currentUserService;
    }

    @GetMapping
    public List<SurveyDto> list() { return surveyService.listAll(currentUserService.requireUser()); }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','BOARD')")
    public SurveyDto create(@Valid @RequestBody SurveyRequest req) {
        return surveyService.create(req, currentUserService.requireUser());
    }

    @PostMapping("/{id}/responses")
    public Map<String, String> submit(@PathVariable Long id, @Valid @RequestBody SubmitSurveyRequest req) {
        surveyService.submitResponse(id, req, currentUserService.requireUser());
        return Map.of("message", "Đã ghi nhận câu trả lời khảo sát");
    }

    @GetMapping("/{id}/stats")
    @PreAuthorize("hasAnyRole('ADMIN','BOARD')")
    public SurveyStatsDto stats(@PathVariable Long id) { return surveyService.stats(id); }
}
