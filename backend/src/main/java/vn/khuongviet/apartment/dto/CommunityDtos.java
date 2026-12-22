package vn.khuongviet.apartment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import vn.khuongviet.apartment.domain.enums.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public final class CommunityDtos {
    private CommunityDtos() {}

    public record ChatRoomDto(Long id, RoomType roomType, String name, Long buildingId, Integer floorNumber, LocalDateTime lastMessageAt, boolean canSend) {}
    public record ChatMessageRequest(@NotBlank String content) {}
    public record ChatMessageDto(Long id, Long roomId, Long senderId, String senderName, boolean fromBoardOrAdmin, String content, LocalDateTime createdAt) {}

    public record CampaignRequest(@NotBlank String title, String description, @NotNull LocalDate startDate, @NotNull LocalDate endDate) {}
    public record CampaignDto(Long id, String title, String description, LocalDate startDate, LocalDate endDate, boolean active) {}

    public record DeclarationMemberPayload(
            Long id, String fullName, LocalDate dateOfBirth, String gender,
            String idNumber, String phone, String email, String relation, boolean householdHead
    ) {}

    public record SubmitDeclarationRequest(@NotEmpty List<DeclarationMemberPayload> members, @NotBlank String contactPhone, String note) {}
    public record ReviewDeclarationRequest(boolean approve, String reviewNote) {}

    public record DeclarationSubmissionDto(
            Long id, Long campaignId, Long apartmentId, String apartmentCode,
            String submittedByName, String payload, String contactPhone, String note,
            DeclarationStatus status, String reviewNote, LocalDateTime reviewedAt, LocalDateTime updatedAt
    ) {}

    public record SurveyQuestionRequest(@NotBlank String content, @NotNull QuestionType questionType, boolean required, List<String> options) {}
    public record SurveyRequest(@NotBlank String title, String description, @NotNull LocalDateTime startAt, @NotNull LocalDateTime endAt, boolean anonymous, @NotEmpty List<SurveyQuestionRequest> questions) {}
    public record SurveyOptionDto(Long id, String content, int orderIndex) {}
    public record SurveyQuestionDto(Long id, String content, QuestionType questionType, boolean required, int orderIndex, List<SurveyOptionDto> options) {}
    public record SurveyDto(Long id, String title, String description, LocalDateTime startAt, LocalDateTime endAt, boolean anonymous, long responseCount, boolean answeredByMe, List<SurveyQuestionDto> questions) {}

    public record SurveyAnswerInput(@NotNull Long questionId, List<Long> optionIds, String textAnswer) {}
    public record SubmitSurveyRequest(@NotEmpty List<SurveyAnswerInput> answers) {}
    public record SurveyStatsDto(Long surveyId, long totalResponses, Map<Long, Map<Long, Long>> optionCounts, Map<Long, List<String>> textAnswers) {}

    public record ElectionRequest(@NotBlank String title, String description, @NotNull LocalDateTime startAt, @NotNull LocalDateTime endAt, int seats) {}
    public record AddCandidateRequest(@NotNull Long userId, String bio, String photoUrl) {}
    public record VoteRequest(@NotEmpty List<Long> candidateIds) {}

    public record CandidateDto(Long id, Long userId, String fullName, String apartmentCode, String bio, String photoUrl, boolean elected, long votes) {}
    public record ElectionDto(
            Long id, String title, String description, LocalDateTime startAt, LocalDateTime endAt,
            int seats, ElectionStatus status, long totalBallots, boolean votedByMyApartment, List<CandidateDto> candidates
    ) {}
    public record ElectionLiveUpdate(Long electionId, long totalBallots, Map<Long, Long> votes) {}
}
