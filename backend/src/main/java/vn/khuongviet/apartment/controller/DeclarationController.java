package vn.khuongviet.apartment.controller;

import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import vn.khuongviet.apartment.dto.CommunityDtos.*;
import vn.khuongviet.apartment.service.CurrentUserService;
import vn.khuongviet.apartment.service.DeclarationService;

import java.util.List;

@RestController
@RequestMapping("/api/declarations")
public class DeclarationController {
    private final DeclarationService declarationService;
    private final CurrentUserService currentUserService;

    public DeclarationController(DeclarationService declarationService, CurrentUserService currentUserService) {
        this.declarationService = declarationService;
        this.currentUserService = currentUserService;
    }

    @GetMapping("/campaigns")
    public List<CampaignDto> campaigns() { return declarationService.listCampaigns(); }

    @PostMapping("/campaigns")
    @PreAuthorize("hasRole('ADMIN')")
    public CampaignDto createCampaign(@Valid @RequestBody CampaignRequest req) { return declarationService.createCampaign(req); }

    @PostMapping("/campaigns/{campaignId}/submit")
    public DeclarationSubmissionDto submit(@PathVariable Long campaignId, @Valid @RequestBody SubmitDeclarationRequest req) {
        return declarationService.submit(campaignId, req, currentUserService.requireUser());
    }

    @GetMapping("/campaigns/{campaignId}/submissions")
    @PreAuthorize("hasRole('ADMIN')")
    public List<DeclarationSubmissionDto> submissions(@PathVariable Long campaignId) {
        return declarationService.listSubmissions(campaignId);
    }

    @GetMapping("/campaigns/{campaignId}/my")
    public DeclarationSubmissionDto mySubmission(@PathVariable Long campaignId) {
        return declarationService.mySubmission(campaignId, currentUserService.requireUser());
    }

    @PostMapping("/campaigns/{campaignId}/remind/{apartmentId}")
    @PreAuthorize("hasRole('ADMIN')")
    public void remind(@PathVariable Long campaignId, @PathVariable Long apartmentId) {
        declarationService.remindApartment(campaignId, apartmentId);
    }

    @PutMapping("/submissions/{id}/review")
    @PreAuthorize("hasRole('ADMIN')")
    public DeclarationSubmissionDto review(@PathVariable Long id, @RequestBody ReviewDeclarationRequest req) {
        return declarationService.review(id, req, currentUserService.requireUser());
    }
}
