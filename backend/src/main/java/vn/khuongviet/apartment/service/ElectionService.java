package vn.khuongviet.apartment.service;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.khuongviet.apartment.common.ApiException;
import vn.khuongviet.apartment.domain.*;
import vn.khuongviet.apartment.domain.enums.ElectionStatus;
import vn.khuongviet.apartment.domain.enums.RoleName;
import vn.khuongviet.apartment.dto.CommunityDtos.*;
import vn.khuongviet.apartment.repository.*;

import java.time.LocalDateTime;
import java.util.*;

@Service
@Transactional
public class ElectionService {
    private final ElectionRepository electionRepo;
    private final ElectionCandidateRepository candidateRepo;
    private final BallotRepository ballotRepo;
    private final UserRepository userRepo;
    private final CurrentUserService currentUserService;
    private final NotificationService notificationService;
    private final SimpMessagingTemplate messaging;

    public ElectionService(ElectionRepository electionRepo, ElectionCandidateRepository candidateRepo,
                           BallotRepository ballotRepo, UserRepository userRepo,
                           CurrentUserService currentUserService, NotificationService notificationService,
                           SimpMessagingTemplate messaging) {
        this.electionRepo = electionRepo;
        this.candidateRepo = candidateRepo;
        this.ballotRepo = ballotRepo;
        this.userRepo = userRepo;
        this.currentUserService = currentUserService;
        this.notificationService = notificationService;
        this.messaging = messaging;
    }

    @Transactional(readOnly = true)
    public List<ElectionDto> listAll(User user) {
        return electionRepo.findAllByOrderByStartAtDesc().stream().map(e -> toDto(e, user)).toList();
    }

    @Transactional(readOnly = true)
    public ElectionDto getOne(Long id, User user) {
        Election e = electionRepo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy cuộc bầu cử"));
        return toDto(e, user);
    }

    public ElectionDto create(ElectionRequest req, User user) {
        Election e = new Election();
        e.setTitle(req.title().trim());
        e.setDescription(req.description());
        e.setStartAt(req.startAt());
        e.setEndAt(req.endAt());
        e.setSeats(Math.max(1, req.seats()));
        e.setStatus(ElectionStatus.DRAFT);
        return toDto(electionRepo.save(e), user);
    }

    public ElectionDto addCandidate(Long electionId, AddCandidateRequest req, User actor) {
        Election e = electionRepo.findById(electionId).orElseThrow(() -> ApiException.notFound("Không tìm thấy cuộc bầu cử"));
        if (e.getStatus() != ElectionStatus.DRAFT) throw ApiException.badRequest("Chỉ thêm ứng viên khi cuộc bầu ở trạng thái Nháp");
        if (candidateRepo.existsByElectionIdAndUserId(electionId, req.userId())) {
            throw ApiException.conflict("Cư dân này đã là ứng viên");
        }
        User candUser = userRepo.findById(req.userId()).orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản ứng viên"));
        ElectionCandidate c = new ElectionCandidate();
        c.setElection(e);
        c.setUser(candUser);
        c.setBio(req.bio());
        c.setPhotoUrl(req.photoUrl());
        e.getCandidates().add(c);
        return toDto(electionRepo.save(e), actor);
    }

    public ElectionDto removeCandidate(Long electionId, Long candidateId, User actor) {
        Election e = electionRepo.findById(electionId).orElseThrow(() -> ApiException.notFound("Không tìm thấy cuộc bầu cử"));
        if (e.getStatus() != ElectionStatus.DRAFT) {
            throw ApiException.badRequest("Chỉ được xóa ứng viên khi cuộc bầu ở trạng thái Nháp");
        }
        e.getCandidates().removeIf(c -> c.getId().equals(candidateId));
        return toDto(electionRepo.save(e), actor);
    }

    public ElectionDto openElection(Long electionId, User actor) {
        Election e = electionRepo.findById(electionId).orElseThrow(() -> ApiException.notFound("Không tìm thấy cuộc bầu cử"));
        if (e.getStatus() != ElectionStatus.DRAFT) {
            throw ApiException.badRequest("Chỉ được mở cuộc bầu cử ở trạng thái Nháp");
        }
        if (e.getCandidates().size() < e.getSeats()) {
            throw ApiException.badRequest("Cần ít nhất " + e.getSeats() + " ứng viên để mở cuộc bầu cử");
        }
        e.setStatus(ElectionStatus.OPEN);
        e = electionRepo.save(e);
        notificationService.notifyAllResidents("Mở bỏ phiếu: " + e.getTitle(),
                "Mời các chủ hộ thực hiện quyền bỏ phiếu bầu Ban quản trị.", "ELECTION", e.getId());
        return toDto(e, actor);
    }

    public ElectionDto vote(Long electionId, VoteRequest req, User voter) {
        Election e = electionRepo.findById(electionId).orElseThrow(() -> ApiException.notFound("Không tìm thấy cuộc bầu cử"));
        if (e.getStatus() != ElectionStatus.OPEN) throw ApiException.badRequest("Cuộc bầu cử hiện không mở bỏ phiếu");
        if (voter.getApartment() == null || !currentUserService.isHouseholdHead(voter)) {
            throw ApiException.forbidden("Chỉ chủ hộ mới có quyền bỏ phiếu thay căn hộ");
        }
        if (ballotRepo.existsByElectionIdAndApartmentId(electionId, voter.getApartment().getId())) {
            throw ApiException.conflict("Căn hộ của bạn đã bỏ phiếu rồi");
        }
        Set<Long> uniqueIds = new HashSet<>(req.candidateIds());
        if (uniqueIds.isEmpty() || uniqueIds.size() > e.getSeats()) {
            throw ApiException.badRequest("Chỉ được chọn từ 1 đến " + e.getSeats() + " ứng viên");
        }

        Set<ElectionCandidate> chosen = new HashSet<>();
        for (Long cid : uniqueIds) {
            ElectionCandidate c = e.getCandidates().stream().filter(x -> x.getId().equals(cid)).findFirst()
                    .orElseThrow(() -> ApiException.badRequest("Ứng viên không thuộc cuộc bầu cử này"));
            chosen.add(c);
        }

        Ballot ballot = new Ballot();
        ballot.setElection(e);
        ballot.setApartment(voter.getApartment());
        ballot.setVoter(voter);
        ballot.setChoices(chosen);
        ballotRepo.save(ballot);

        Map<Long, Long> counts = countVotes(e);
        long totalBallots = ballotRepo.countByElectionId(electionId);
        messaging.convertAndSend("/topic/elections/" + electionId, new ElectionLiveUpdate(electionId, totalBallots, counts));
        return toDto(e, voter);
    }

    public ElectionDto closeElection(Long electionId, User actor) {
        Election e = electionRepo.findById(electionId).orElseThrow(() -> ApiException.notFound("Không tìm thấy cuộc bầu cử"));
        if (e.getStatus() == ElectionStatus.CLOSED) return toDto(e, actor);
        if (e.getStatus() != ElectionStatus.OPEN) {
            throw ApiException.badRequest("Chỉ được đóng cuộc bầu cử đang mở bỏ phiếu");
        }
        e.setStatus(ElectionStatus.CLOSED);

        Map<Long, Long> counts = countVotes(e);
        List<ElectionCandidate> sorted = e.getCandidates().stream()
                .sorted((a, b) -> Long.compare(counts.getOrDefault(b.getId(), 0L), counts.getOrDefault(a.getId(), 0L)))
                .toList();

        // Gỡ role BOARD của ban cũ
        for (User oldBoard : userRepo.findByRolesContaining(RoleName.BOARD)) {
            oldBoard.getRoles().remove(RoleName.BOARD);
            userRepo.save(oldBoard);
        }

        // Gán BOARD cho top N ứng viên trúng cử
        int limit = Math.min(e.getSeats(), sorted.size());
        for (int i = 0; i < sorted.size(); i++) {
            ElectionCandidate c = sorted.get(i);
            boolean win = i < limit;
            c.setElected(win);
            if (win) {
                User u = c.getUser();
                u.getRoles().add(RoleName.BOARD);
                userRepo.save(u);
            }
        }
        e = electionRepo.save(e);
        long totalBallots = ballotRepo.countByElectionId(electionId);
        messaging.convertAndSend("/topic/elections/" + electionId, new ElectionLiveUpdate(electionId, totalBallots, counts));
        notificationService.notifyAllResidents("Đã có kết quả bầu cử: " + e.getTitle(),
                "Ban quản trị nhiệm kỳ mới đã được xác định. Xem chi tiết tại mục Bầu cử.", "ELECTION", e.getId());
        return toDto(e, actor);
    }

    public void processScheduledTransitions() {
        LocalDateTime now = LocalDateTime.now();
        for (Election e : electionRepo.findByStatusAndStartAtLessThanEqual(ElectionStatus.DRAFT, now)) {
            if (e.getCandidates().size() >= e.getSeats()) {
                openElection(e.getId(), null);
            }
        }
        for (Election e : electionRepo.findByStatusAndEndAtLessThanEqual(ElectionStatus.OPEN, now)) {
            closeElection(e.getId(), null);
        }
    }

    private Map<Long, Long> countVotes(Election e) {
        Map<Long, Long> counts = new HashMap<>();
        e.getCandidates().forEach(c -> counts.put(c.getId(), 0L));
        for (Ballot b : ballotRepo.findByElectionId(e.getId())) {
            for (ElectionCandidate c : b.getChoices()) {
                counts.merge(c.getId(), 1L, Long::sum);
            }
        }
        return counts;
    }

    private ElectionDto toDto(Election e, User user) {
        Map<Long, Long> counts = countVotes(e);
        long totalBallots = ballotRepo.countByElectionId(e.getId());
        boolean voted = user != null && user.getApartment() != null
                && ballotRepo.existsByElectionIdAndApartmentId(e.getId(), user.getApartment().getId());
        List<CandidateDto> cands = e.getCandidates().stream()
                .map(c -> new CandidateDto(
                        c.getId(), c.getUser().getId(), c.getUser().getFullName(),
                        c.getUser().getApartment() != null ? c.getUser().getApartment().getCode() : null,
                        c.getBio(), c.getPhotoUrl(), c.isElected(), counts.getOrDefault(c.getId(), 0L)
                )).toList();
        return new ElectionDto(e.getId(), e.getTitle(), e.getDescription(), e.getStartAt(), e.getEndAt(),
                e.getSeats(), e.getStatus(), totalBallots, voted, cands);
    }
}
