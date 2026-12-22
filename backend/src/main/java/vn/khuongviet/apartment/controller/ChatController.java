package vn.khuongviet.apartment.controller;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import vn.khuongviet.apartment.dto.CommunityDtos.*;
import vn.khuongviet.apartment.service.ChatService;
import vn.khuongviet.apartment.service.CurrentUserService;

import java.util.List;

@RestController
@RequestMapping("/api/chat")
public class ChatController {
    private final ChatService chatService;
    private final CurrentUserService currentUserService;

    public ChatController(ChatService chatService, CurrentUserService currentUserService) {
        this.chatService = chatService;
        this.currentUserService = currentUserService;
    }

    @GetMapping("/rooms")
    public List<ChatRoomDto> rooms() {
        return chatService.listMyRooms(currentUserService.requireUser());
    }

    @GetMapping("/rooms/{roomId}/messages")
    public List<ChatMessageDto> messages(@PathVariable Long roomId) {
        return chatService.recentMessages(roomId, currentUserService.requireUser());
    }

    @PostMapping("/rooms/{roomId}/messages")
    public ChatMessageDto send(@PathVariable Long roomId, @Valid @RequestBody ChatMessageRequest req) {
        return chatService.sendMessage(roomId, req.content(), currentUserService.requireUser());
    }
}
