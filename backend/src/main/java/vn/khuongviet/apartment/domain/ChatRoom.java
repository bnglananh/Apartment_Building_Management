package vn.khuongviet.apartment.domain;

import jakarta.persistence.*;
import vn.khuongviet.apartment.domain.enums.RoomType;
import java.time.LocalDateTime;

@Entity
@Table(name = "chat_rooms")
public class ChatRoom extends BaseEntity {
    @Enumerated(EnumType.STRING)
    @Column(name = "room_type", nullable = false, length = 20)
    private RoomType roomType;

    @Column(nullable = false, length = 150)
    private String name;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "building_id")
    private Building building;

    @Column(name = "floor_number")
    private Integer floorNumber;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "support_user_id", unique = true)
    private User supportUser;

    @Column(name = "last_message_at")
    private LocalDateTime lastMessageAt;

    public RoomType getRoomType() { return roomType; }
    public void setRoomType(RoomType roomType) { this.roomType = roomType; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public Building getBuilding() { return building; }
    public void setBuilding(Building building) { this.building = building; }
    public Integer getFloorNumber() { return floorNumber; }
    public void setFloorNumber(Integer floorNumber) { this.floorNumber = floorNumber; }
    public User getSupportUser() { return supportUser; }
    public void setSupportUser(User supportUser) { this.supportUser = supportUser; }
    public LocalDateTime getLastMessageAt() { return lastMessageAt; }
    public void setLastMessageAt(LocalDateTime lastMessageAt) { this.lastMessageAt = lastMessageAt; }
}
