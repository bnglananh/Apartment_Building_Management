package vn.khuongviet.apartment.service;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.khuongviet.apartment.common.ApiException;
import vn.khuongviet.apartment.domain.*;
import vn.khuongviet.apartment.domain.enums.RoleName;
import vn.khuongviet.apartment.domain.enums.RoomType;
import vn.khuongviet.apartment.dto.CommunityDtos.*;
import vn.khuongviet.apartment.repository.*;

import java.time.LocalDateTime;
import java.util.*;

@Service
@Transactional
public class ChatService {
    private final ChatRoomRepository roomRepo;
    private final ChatMessageRepository msgRepo;
    private final SimpMessagingTemplate messaging;

    public ChatService(ChatRoomRepository roomRepo, ChatMessageRepository msgRepo, SimpMessagingTemplate messaging) {
        this.roomRepo = roomRepo;
        this.msgRepo = msgRepo;
        this.messaging = messaging;
    }

    public List<ChatRoomDto> listMyRooms(User user) {
        boolean isAdminOrBoard = isAdminOrBoard(user);
        if (isAdminOrBoard && user.getApartment() == null) {
            return roomRepo.findAllByOrderByLastMessageAtDesc().stream()
                    .map(r -> toRoomDto(r, true)).toList();
        }
        List<ChatRoom> allowed = new ArrayList<>();
        if (user.getApartment() != null) {
            Building b = user.getApartment().getBuilding();
            int floor = user.getApartment().getFloorNumber();
            allowed.add(roomRepo.findByRoomTypeAndBuildingId(RoomType.BUILDING, b.getId())
                    .orElseGet(() -> createRoom(RoomType.BUILDING, "Kênh chung Khuông Việt", b, null, null)));
            allowed.add(roomRepo.findByRoomTypeAndBuildingIdAndFloorNumber(RoomType.FLOOR, b.getId(), floor)
                    .orElseGet(() -> createRoom(RoomType.FLOOR, "Nhóm tầng " + floor, b, floor, null)));
            allowed.add(roomRepo.findByRoomTypeAndSupportUserId(RoomType.SUPPORT, user.getId())
                    .orElseGet(() -> createRoom(RoomType.SUPPORT, "Hỗ trợ · " + user.getApartment().getCode(), null, null, user)));
        }
        if (isAdminOrBoard) {
            for (ChatRoom r : roomRepo.findAllByOrderByLastMessageAtDesc()) {
                if (allowed.stream().noneMatch(x -> x.getId().equals(r.getId()))) allowed.add(r);
            }
        }
        return allowed.stream().map(r -> toRoomDto(r, canSend(r, user))).toList();
    }

    @Transactional(readOnly = true)
    public List<ChatMessageDto> recentMessages(Long roomId, User user) {
        ChatRoom room = roomRepo.findById(roomId).orElseThrow(() -> ApiException.notFound("Không tìm thấy phòng chat"));
        if (!canAccess(room, user)) throw ApiException.forbidden("Bạn không có quyền xem phòng chat này");
        List<ChatMessage> list = new ArrayList<>(msgRepo.findTop50ByRoomIdOrderByCreatedAtDesc(roomId));
        Collections.reverse(list);
        return list.stream().map(this::toMsgDto).toList();
    }

    public ChatMessageDto sendMessage(Long roomId, String content, User sender) {
        ChatRoom room = roomRepo.findById(roomId).orElseThrow(() -> ApiException.notFound("Không tìm thấy phòng chat"));
        if (!canAccess(room, sender)) throw ApiException.forbidden("Không có quyền truy cập phòng này");
        if (!canSend(room, sender)) throw ApiException.forbidden("Chỉ Ban quản trị / Ban quản lý mới được gửi tin vào kênh chung tòa");

        ChatMessage m = new ChatMessage();
        m.setRoom(room);
        m.setSender(sender);
        m.setContent(content.trim());
        m = msgRepo.save(m);

        room.setLastMessageAt(LocalDateTime.now());
        roomRepo.save(room);

        ChatMessageDto dto = toMsgDto(m);
        messaging.convertAndSend("/topic/rooms/" + roomId, dto);
        return dto;
    }

    private ChatRoom createRoom(RoomType type, String name, Building b, Integer floor, User supportUser) {
        ChatRoom r = new ChatRoom();
        r.setRoomType(type);
        r.setName(name);
        r.setBuilding(b);
        r.setFloorNumber(floor);
        r.setSupportUser(supportUser);
        r.setLastMessageAt(LocalDateTime.now());
        return roomRepo.save(r);
    }

    private boolean isAdminOrBoard(User u) {
        return u.getRoles().contains(RoleName.ADMIN) || u.getRoles().contains(RoleName.BOARD);
    }

    @Transactional(readOnly = true)
    public boolean canAccessRoom(Long roomId, User user) {
        return roomRepo.findById(roomId).map(room -> canAccess(room, user)).orElse(false);
    }

    private boolean canAccess(ChatRoom room, User user) {
        if (isAdminOrBoard(user)) return true;
        if (user.getApartment() == null) return false;
        return switch (room.getRoomType()) {
            case BUILDING -> room.getBuilding() != null && room.getBuilding().getId().equals(user.getApartment().getBuilding().getId());
            case FLOOR -> room.getBuilding() != null && room.getBuilding().getId().equals(user.getApartment().getBuilding().getId())
                    && Objects.equals(room.getFloorNumber(), user.getApartment().getFloorNumber());
            case SUPPORT -> room.getSupportUser() != null && room.getSupportUser().getId().equals(user.getId());
        };
    }

    private boolean canSend(ChatRoom room, User user) {
        if (room.getRoomType() == RoomType.BUILDING) return isAdminOrBoard(user);
        return canAccess(room, user);
    }

    private ChatRoomDto toRoomDto(ChatRoom r, boolean canSend) {
        return new ChatRoomDto(r.getId(), r.getRoomType(), r.getName(),
                r.getBuilding() != null ? r.getBuilding().getId() : null,
                r.getFloorNumber(), r.getLastMessageAt(), canSend);
    }

    private ChatMessageDto toMsgDto(ChatMessage m) {
        return new ChatMessageDto(m.getId(), m.getRoom().getId(), m.getSender().getId(),
                m.getSender().getFullName(), isAdminOrBoard(m.getSender()), m.getContent(), m.getCreatedAt());
    }
}
