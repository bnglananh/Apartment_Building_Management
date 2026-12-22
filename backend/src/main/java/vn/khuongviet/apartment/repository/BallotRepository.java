package vn.khuongviet.apartment.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.khuongviet.apartment.domain.Ballot;
import java.util.List;

public interface BallotRepository extends JpaRepository<Ballot, Long> {
    boolean existsByElectionIdAndApartmentId(Long electionId, Long apartmentId);
    long countByElectionId(Long electionId);
    List<Ballot> findByElectionId(Long electionId);
}
