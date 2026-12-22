package vn.khuongviet.apartment.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.khuongviet.apartment.domain.SurveyResponse;
import java.util.List;

public interface SurveyResponseRepository extends JpaRepository<SurveyResponse, Long> {
    boolean existsBySurveyIdAndUserId(Long surveyId, Long userId);
    List<SurveyResponse> findBySurveyId(Long surveyId);
    long countBySurveyId(Long surveyId);
}
