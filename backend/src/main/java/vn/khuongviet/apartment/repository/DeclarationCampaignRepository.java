package vn.khuongviet.apartment.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.khuongviet.apartment.domain.DeclarationCampaign;
import java.util.List;

public interface DeclarationCampaignRepository extends JpaRepository<DeclarationCampaign, Long> {
    List<DeclarationCampaign> findAllByOrderByStartDateDesc();
}
