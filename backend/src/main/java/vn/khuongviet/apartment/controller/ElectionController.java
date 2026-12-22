package vn.khuongviet.apartment.controller;

import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import vn.khuongviet.apartment.dto.CommunityDtos.*;
import vn.khuongviet.apartment.service.CurrentUserService;
import vn.khuongviet.apartment.service.ElectionService;

import java.util.List;

@RestController
@RequestMapping("/api/elections")
public class ElectionController {
    private final ElectionService electionService;
    private final CurrentUserService currentUserService;

    public ElectionController(ElectionService electionService, CurrentUserService currentUserService) {
        this.electionService = electionService;
        this.currentUserService = currentUserService;
    }

    @GetMapping
    public List<ElectionDto> list() { return electionService.listAll(currentUserService.requireUser()); }

    @GetMapping("/{id}")
    public ElectionDto getOne(@PathVariable Long id) { return electionService.getOne(id, currentUserService.requireUser()); }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ElectionDto create(@Valid @RequestBody ElectionRequest req) {
        return electionService.create(req, currentUserService.requireUser());
    }

    @PostMapping("/{id}/candidates")
    @PreAuthorize("hasRole('ADMIN')")
    public ElectionDto addCandidate(@PathVariable Long id, @Valid @RequestBody AddCandidateRequest req) {
        return electionService.addCandidate(id, req, currentUserService.requireUser());
    }

    @DeleteMapping("/{id}/candidates/{candidateId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ElectionDto removeCandidate(@PathVariable Long id, @PathVariable Long candidateId) {
        return electionService.removeCandidate(id, candidateId, currentUserService.requireUser());
    }

    @PostMapping("/{id}/open")
    @PreAuthorize("hasRole('ADMIN')")
    public ElectionDto open(@PathVariable Long id) {
        return electionService.openElection(id, currentUserService.requireUser());
    }

    @PostMapping("/{id}/close")
    @PreAuthorize("hasRole('ADMIN')")
    public ElectionDto close(@PathVariable Long id) {
        return electionService.closeElection(id, currentUserService.requireUser());
    }

    @PostMapping("/{id}/vote")
    public ElectionDto vote(@PathVariable Long id, @Valid @RequestBody VoteRequest req) {
        return electionService.vote(id, req, currentUserService.requireUser());
    }
}
