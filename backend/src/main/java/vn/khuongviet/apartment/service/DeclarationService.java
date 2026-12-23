package vn.khuongviet.apartment.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.khuongviet.apartment.common.ApiException;
import vn.khuongviet.apartment.domain.*;
import vn.khuongviet.apartment.domain.enums.DeclarationStatus;
import vn.khuongviet.apartment.dto.CommunityDtos.*;
import vn.khuongviet.apartment.repository.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional
public class DeclarationService {
    private final DeclarationCampaignRepository campaignRepo;
    private final DeclarationSubmissionRepository submissionRepo;
    private final ResidentRepository residentRepo;
    private final UserRepository userRepo;
    private final CurrentUserService currentUserService;
    private final NotificationService notificationService;
    private final ObjectMapper objectMapper;

    public DeclarationService(DeclarationCampaignRepository campaignRepo,
                              DeclarationSubmissionRepository submissionRepo,
                              ResidentRepository residentRepo,
                              UserRepository userRepo,
                              CurrentUserService currentUserService,
                              NotificationService notificationService,
                              ObjectMapper objectMapper) {
        this.campaignRepo = campaignRepo;
        this.submissionRepo = submissionRepo;
        this.residentRepo = residentRepo;
        this.userRepo = userRepo;
        this.currentUserService = currentUserService;
        this.notificationService = notificationService;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public List<CampaignDto> listCampaigns() {
        LocalDate today = LocalDate.now();
        return campaignRepo.findAllByOrderByStartDateDesc().stream()
                .map(c -> toCampaignDto(c, today))
                .toList();
    }

    public CampaignDto createCampaign(CampaignRequest req) {
        DeclarationCampaign c = new DeclarationCampaign();
        c.setTitle(req.title().trim());
        c.setDescription(req.description());
        c.setStartDate(req.startDate());
        c.setEndDate(req.endDate());
        c = campaignRepo.save(c);
        notificationService.notifyAllResidents("Đợt kê khai mới: " + c.getTitle(),
                "Thời hạn nộp: " + c.getStartDate() + " đến " + c.getEndDate(), "DECLARATION", c.getId());
        return toCampaignDto(c, LocalDate.now());
    }

    public DeclarationSubmissionDto submit(Long campaignId, SubmitDeclarationRequest req, User user) {
        if (user.getApartment() == null) throw ApiException.badRequest("Tài khoản chưa gắn căn hộ");
        if (!currentUserService.isHouseholdHead(user)) throw ApiException.forbidden("Chỉ chủ hộ mới được nộp kê khai nhân khẩu");
        DeclarationCampaign c = campaignRepo.findById(campaignId).orElseThrow(() -> ApiException.notFound("Không tìm thấy đợt kê khai"));
        LocalDate today = LocalDate.now();
        if (today.isBefore(c.getStartDate()) || today.isAfter(c.getEndDate())) {
            throw ApiException.badRequest("Đợt kê khai không trong thời gian nhận hồ sơ");
        }
        if (req.members() == null || req.members().isEmpty()) {
            throw ApiException.badRequest("Danh sách nhân khẩu kê khai không được trống");
        }
        long headCount = req.members().stream().filter(DeclarationMemberPayload::householdHead).count();
        if (headCount != 1) {
            throw ApiException.badRequest("Mỗi căn hộ phải có đúng 1 chủ hộ");
        }
        try {
            String json = objectMapper.writeValueAsString(req.members());
            DeclarationSubmission sub = submissionRepo
                    .findByCampaignIdAndApartmentId(campaignId, user.getApartment().getId())
                    .orElseGet(DeclarationSubmission::new);
            if (sub.getId() != null && sub.getStatus() == DeclarationStatus.APPROVED) {
                throw ApiException.conflict("Hồ sơ kê khai kỳ này đã được duyệt, không thể nộp đè");
            }
            sub.setCampaign(c);
            sub.setApartment(user.getApartment());
            sub.setSubmittedBy(user);
            sub.setPayload(json);
            sub.setContactPhone(req.contactPhone());
            sub.setNote(req.note());
            sub.setStatus(DeclarationStatus.SUBMITTED);
            sub.setReviewNote(null);
            return toSubmissionDto(submissionRepo.save(sub));
        } catch (Exception e) {
            throw ApiException.badRequest("Không thể lưu dữ liệu kê khai");
        }
    }

    @Transactional(readOnly = true)
    public List<DeclarationSubmissionDto> listSubmissions(Long campaignId) {
        return submissionRepo.findByCampaignIdOrderByUpdatedAtDesc(campaignId).stream()
                .map(this::toSubmissionDto).toList();
    }

    @Transactional(readOnly = true)
    public DeclarationSubmissionDto mySubmission(Long campaignId, User user) {
        if (user.getApartment() == null) return null;
        return submissionRepo.findByCampaignIdAndApartmentId(campaignId, user.getApartment().getId())
                .map(this::toSubmissionDto)
                .orElse(null);
    }

    public void remindApartment(Long campaignId, Long apartmentId) {
        DeclarationCampaign c = campaignRepo.findById(campaignId)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy đợt kê khai"));
        notificationService.notifyApartment(
                apartmentId,
                "Nhắc kê khai nhân khẩu: " + c.getTitle(),
                "Ban quản lý kính đề nghị chủ hộ hoàn tất kê khai nhân khẩu trước ngày " + c.getEndDate(),
                "DECLARATION",
                c.getId()
        );
    }

    public DeclarationSubmissionDto review(Long submissionId, ReviewDeclarationRequest req, User admin) {
        DeclarationSubmission sub = submissionRepo.findById(submissionId)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy bản kê khai"));
        if (sub.getStatus() != DeclarationStatus.SUBMITTED) {
            throw ApiException.conflict("Chỉ được duyệt hồ sơ đang ở trạng thái Chờ duyệt");
        }
        sub.setReviewedBy(admin);
        sub.setReviewedAt(LocalDateTime.now());
        sub.setReviewNote(req.reviewNote());

        if (req.approve()) {
            sub.setStatus(DeclarationStatus.APPROVED);
            applyMembersToApartment(sub.getApartment(), sub.getPayload());
            notificationService.notifyApartment(sub.getApartment().getId(), "Kê khai nhân khẩu đã được duyệt",
                    "Hồ sơ kê khai cho căn " + sub.getApartment().getCode() + " đã được cập nhật vào hệ thống.", "DECLARATION", sub.getId());
        } else {
            sub.setStatus(DeclarationStatus.REJECTED);
            notificationService.notifyApartment(sub.getApartment().getId(), "Kê khai cần bổ sung",
                    "Lý do: " + (req.reviewNote() != null ? req.reviewNote() : "Vui lòng kiểm tra lại thông tin"), "DECLARATION", sub.getId());
        }
        return toSubmissionDto(submissionRepo.save(sub));
    }

    private void applyMembersToApartment(Apartment apt, String payloadJson) {
        try {
            List<DeclarationMemberPayload> incoming = objectMapper.readValue(payloadJson, new TypeReference<>() {});
            if (incoming == null || incoming.isEmpty() || incoming.stream().filter(DeclarationMemberPayload::householdHead).count() != 1) {
                throw ApiException.badRequest("Danh sách kê khai phải có ít nhất 1 nhân khẩu và đúng 1 chủ hộ");
            }
            List<Resident> existing = residentRepo.findByApartmentId(apt.getId());
            Map<Long, Resident> existingMap = existing.stream().collect(Collectors.toMap(Resident::getId, r -> r));
            Set<Long> keptIds = new HashSet<>();

            for (DeclarationMemberPayload m : incoming) {
                Resident r = (m.id() != null && existingMap.containsKey(m.id())) ? existingMap.get(m.id()) : new Resident();
                if (m.id() != null) keptIds.add(m.id());
                r.setApartment(apt);
                r.setFullName(m.fullName());
                r.setDateOfBirth(m.dateOfBirth());
                if (m.gender() != null && !m.gender().isBlank()) {
                    r.setGender(m.gender());
                } else if (r.getGender() == null) {
                    r.setGender("Khác");
                }
                r.setIdNumber(m.idNumber());
                r.setPhone(m.phone());
                r.setEmail(m.email());
                r.setRelation(m.relation());
                r.setHouseholdHead(m.householdHead());
                residentRepo.save(r);
            }
            for (Resident old : existing) {
                if (!keptIds.contains(old.getId())) {
                    userRepo.findByResidentId(old.getId()).ifPresent(linkedUser -> {
                        linkedUser.setResident(null);
                        userRepo.save(linkedUser);
                    });
                    residentRepo.delete(old);
                }
            }
        } catch (Exception e) {
            throw ApiException.badRequest("Payload kê khai không hợp lệ: " + e.getMessage());
        }
    }

    private CampaignDto toCampaignDto(DeclarationCampaign c, LocalDate today) {
        boolean active = !today.isBefore(c.getStartDate()) && !today.isAfter(c.getEndDate());
        return new CampaignDto(c.getId(), c.getTitle(), c.getDescription(), c.getStartDate(), c.getEndDate(), active);
    }

    private DeclarationSubmissionDto toSubmissionDto(DeclarationSubmission s) {
        return new DeclarationSubmissionDto(
                s.getId(), s.getCampaign().getId(), s.getApartment().getId(), s.getApartment().getCode(),
                s.getSubmittedBy().getFullName(), s.getPayload(), s.getContactPhone(), s.getNote(),
                s.getStatus(), s.getReviewNote(), s.getReviewedAt(), s.getUpdatedAt()
        );
    }
}
