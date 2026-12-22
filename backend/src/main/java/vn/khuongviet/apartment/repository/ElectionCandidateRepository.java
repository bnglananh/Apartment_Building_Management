package vn.khuongviet.apartment.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.khuongviet.apartment.domain.ElectionCandidate;
import java.util.List;

public interface ElectionCandidateRepository extends JpaRepository<ElectionCandidate, Long> {
    List<ElectionCandidate> findByElectionId(Long electionId);
    boolean existsByElectionIdAndUserId(Long electionId, Long userId);
}
