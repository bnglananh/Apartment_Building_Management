package vn.khuongviet.apartment.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.khuongviet.apartment.domain.ChatRoom;
import vn.khuongviet.apartment.domain.enums.RoomType;
import java.util.List;
import java.util.Optional;

public interface ChatRoomRepository extends JpaRepository<ChatRoom, Long> {
    Optional<ChatRoom> findByRoomTypeAndBuildingId(RoomType roomType, Long buildingId);
    Optional<ChatRoom> findByRoomTypeAndBuildingIdAndFloorNumber(RoomType roomType, Long buildingId, Integer floorNumber);
    Optional<ChatRoom> findByRoomTypeAndSupportUserId(RoomType roomType, Long supportUserId);
    List<ChatRoom> findAllByOrderByLastMessageAtDesc();
}
