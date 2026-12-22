package vn.khuongviet.apartment.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.khuongviet.apartment.common.ApiException;
import vn.khuongviet.apartment.domain.*;
import vn.khuongviet.apartment.domain.enums.QuestionType;
import vn.khuongviet.apartment.dto.CommunityDtos.*;
import vn.khuongviet.apartment.repository.*;

import java.time.LocalDateTime;
import java.util.*;

@Service
@Transactional
public class SurveyService {
    private final SurveyRepository surveyRepo;
    private final SurveyResponseRepository responseRepo;
    private final NotificationService notificationService;

    public SurveyService(SurveyRepository surveyRepo, SurveyResponseRepository responseRepo, NotificationService notificationService) {
        this.surveyRepo = surveyRepo;
        this.responseRepo = responseRepo;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public List<SurveyDto> listAll(User user) {
        return surveyRepo.findAllByOrderByCreatedAtDesc().stream()
                .map(s -> toDto(s, user))
                .toList();
    }

    public SurveyDto create(SurveyRequest req, User author) {
        Survey s = new Survey();
        s.setTitle(req.title().trim());
        s.setDescription(req.description());
        s.setStartAt(req.startAt());
        s.setEndAt(req.endAt());
        s.setAnonymous(req.anonymous());
        s.setCreatedBy(author);

        int qIdx = 0;
        for (SurveyQuestionRequest qr : req.questions()) {
            SurveyQuestion q = new SurveyQuestion();
            q.setSurvey(s);
            q.setContent(qr.content().trim());
            q.setQuestionType(qr.questionType());
            q.setRequired(qr.required());
            q.setOrderIndex(qIdx++);
            if (qr.options() != null) {
                int oIdx = 0;
                for (String optText : qr.options()) {
                    SurveyOption opt = new SurveyOption();
                    opt.setQuestion(q);
                    opt.setContent(optText.trim());
                    opt.setOrderIndex(oIdx++);
                    q.getOptions().add(opt);
                }
            }
            s.getQuestions().add(q);
        }
        s = surveyRepo.save(s);
        notificationService.notifyAllResidents("Khảo sát mới: " + s.getTitle(),
                "Mời quý cư dân tham gia đóng góp ý kiến.", "SURVEY", s.getId());
        return toDto(s, author);
    }

    public void submitResponse(Long surveyId, SubmitSurveyRequest req, User user) {
        Survey s = surveyRepo.findById(surveyId).orElseThrow(() -> ApiException.notFound("Không tìm thấy khảo sát"));
        LocalDateTime now = LocalDateTime.now();
        if (now.isBefore(s.getStartAt()) || now.isAfter(s.getEndAt())) {
            throw ApiException.badRequest("Khảo sát đã đóng hoặc chưa bắt đầu");
        }
        if (responseRepo.existsBySurveyIdAndUserId(surveyId, user.getId())) {
            throw ApiException.conflict("Bạn đã tham gia khảo sát này");
        }

        Map<Long, SurveyAnswerInput> inputMap = new HashMap<>();
        req.answers().forEach(a -> inputMap.put(a.questionId(), a));

        SurveyResponse resp = new SurveyResponse();
        resp.setSurvey(s);
        resp.setUser(user);

        for (SurveyQuestion q : s.getQuestions()) {
            SurveyAnswerInput in = inputMap.get(q.getId());
            boolean empty = in == null || (q.getQuestionType() == QuestionType.TEXT
                    ? (in.textAnswer() == null || in.textAnswer().isBlank())
                    : (in.optionIds() == null || in.optionIds().isEmpty()));
            if (q.isRequired() && empty) {
                throw ApiException.badRequest("Vui lòng trả lời câu hỏi bắt buộc: " + q.getContent());
            }
            if (empty) continue;

            if (q.getQuestionType() == QuestionType.TEXT) {
                SurveyAnswer ans = new SurveyAnswer();
                ans.setResponse(resp);
                ans.setQuestion(q);
                ans.setTextAnswer(in.textAnswer().trim());
                resp.getAnswers().add(ans);
            } else {
                for (Long optId : in.optionIds()) {
                    SurveyOption opt = q.getOptions().stream().filter(o -> o.getId().equals(optId)).findFirst()
                            .orElseThrow(() -> ApiException.badRequest("Lựa chọn không hợp lệ"));
                    SurveyAnswer ans = new SurveyAnswer();
                    ans.setResponse(resp);
                    ans.setQuestion(q);
                    ans.setOption(opt);
                    resp.getAnswers().add(ans);
                }
            }
        }
        responseRepo.save(resp);
    }

    @Transactional(readOnly = true)
    public SurveyStatsDto stats(Long surveyId) {
        List<SurveyResponse> responses = responseRepo.findBySurveyId(surveyId);
        Map<Long, Map<Long, Long>> optionCounts = new HashMap<>();
        Map<Long, List<String>> textAnswers = new HashMap<>();

        for (SurveyResponse r : responses) {
            for (SurveyAnswer a : r.getAnswers()) {
                Long qId = a.getQuestion().getId();
                if (a.getOption() != null) {
                    optionCounts.computeIfAbsent(qId, k -> new HashMap<>())
                            .merge(a.getOption().getId(), 1L, Long::sum);
                } else if (a.getTextAnswer() != null && !a.getTextAnswer().isBlank()) {
                    textAnswers.computeIfAbsent(qId, k -> new ArrayList<>()).add(a.getTextAnswer());
                }
            }
        }
        return new SurveyStatsDto(surveyId, responses.size(), optionCounts, textAnswers);
    }

    private SurveyDto toDto(Survey s, User user) {
        List<SurveyQuestionDto> qs = s.getQuestions().stream()
                .map(q -> new SurveyQuestionDto(
                        q.getId(), q.getContent(), q.getQuestionType(), q.isRequired(), q.getOrderIndex(),
                        q.getOptions().stream().map(o -> new SurveyOptionDto(o.getId(), o.getContent(), o.getOrderIndex())).toList()
                )).toList();
        return new SurveyDto(
                s.getId(), s.getTitle(), s.getDescription(), s.getStartAt(), s.getEndAt(), s.isAnonymous(),
                responseRepo.countBySurveyId(s.getId()),
                user != null && responseRepo.existsBySurveyIdAndUserId(s.getId(), user.getId()),
                qs
        );
    }
}
