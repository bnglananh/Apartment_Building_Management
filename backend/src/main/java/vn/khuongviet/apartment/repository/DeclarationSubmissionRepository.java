package vn.khuongviet.apartment.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.khuongviet.apartment.domain.DeclarationSubmission;
import java.util.List;
import java.util.Optional;

public interface DeclarationSubmissionRepository extends JpaRepository<DeclarationSubmission, Long> {
    List<DeclarationSubmission> findByCampaignIdOrderByUpdatedAtDesc(Long campaignId);
    Optional<DeclarationSubmission> findByCampaignIdAndApartmentId(Long campaignId, Long apartmentId);
}
