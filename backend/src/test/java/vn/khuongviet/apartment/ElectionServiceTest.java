package vn.khuongviet.apartment;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import vn.khuongviet.apartment.common.ApiException;
import vn.khuongviet.apartment.domain.User;
import vn.khuongviet.apartment.domain.enums.RoleName;
import vn.khuongviet.apartment.dto.CommunityDtos.*;
import vn.khuongviet.apartment.repository.UserRepository;
import vn.khuongviet.apartment.service.ElectionService;

import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("dev")
class ElectionServiceTest {

    @Autowired private ElectionService electionService;
    @Autowired private UserRepository userRepository;

    @Test
    void electionVotingAndClosingAssignsBoardRole() {
        User admin = userRepository.findByUsername("quanly").orElseThrow();
        User resident = userRepository.findByUsername("cudan").orElseThrow();
        User bqt = userRepository.findByUsername("bqt").orElseThrow();

        ElectionDto e = electionService.create(
                new ElectionRequest("Bầu BQT test", "Mô tả", LocalDateTime.now().minusHours(1), LocalDateTime.now().plusHours(2), 1),
                admin
        );
        e = electionService.addCandidate(e.id(), new AddCandidateRequest(resident.getId(), "Ứng viên 1", null), admin);
        e = electionService.addCandidate(e.id(), new AddCandidateRequest(bqt.getId(), "Ứng viên 2", null), admin);
        e = electionService.openElection(e.id(), admin);

        Long winnerCandId = e.candidates().stream().filter(c -> c.userId().equals(resident.getId())).findFirst().orElseThrow().id();

        ElectionDto afterVote = electionService.vote(e.id(), new VoteRequest(List.of(winnerCandId)), resident);
        assertThat(afterVote.votedByMyApartment()).isTrue();
        assertThat(afterVote.totalBallots()).isEqualTo(1L);

        // Chặn bỏ phiếu lần 2 từ cùng căn hộ
        Long electionId = e.id();
        assertThatThrownBy(() -> electionService.vote(electionId, new VoteRequest(List.of(winnerCandId)), resident))
                .isInstanceOf(ApiException.class);

        // Đóng bầu cử -> người thắng nhận role BOARD
        ElectionDto closed = electionService.closeElection(e.id(), admin);
        assertThat(closed.candidates().stream().filter(CandidateDto::elected).findFirst().orElseThrow().userId())
                .isEqualTo(resident.getId());

        User refreshedWinner = userRepository.findById(resident.getId()).orElseThrow();
        assertThat(refreshedWinner.getRoles()).contains(RoleName.BOARD);
    }
}
