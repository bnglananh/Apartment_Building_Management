package vn.khuongviet.apartment.controller;

import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Controller;
import vn.khuongviet.apartment.common.ApiException;
import vn.khuongviet.apartment.domain.User;
import vn.khuongviet.apartment.dto.CommunityDtos.ChatMessageRequest;
import vn.khuongviet.apartment.repository.UserRepository;
import vn.khuongviet.apartment.security.UserPrincipal;
import vn.khuongviet.apartment.service.ChatService;

import java.security.Principal;

@Controller
public class ChatSocketController {
    private final ChatService chatService;
    private final UserRepository userRepo;

    public ChatSocketController(ChatService chatService, UserRepository userRepo) {
        this.chatService = chatService;
        this.userRepo = userRepo;
    }

    @MessageMapping("/chat/{roomId}")
    public void handleMessage(@DestinationVariable Long roomId, @Payload ChatMessageRequest req, Principal principal) {
        if (!(principal instanceof UsernamePasswordAuthenticationToken auth)
                || !(auth.getPrincipal() instanceof UserPrincipal up)) {
            throw ApiException.unauthorized("WebSocket chưa xác thực");
        }
        User sender = userRepo.findById(up.getId()).orElseThrow(() -> ApiException.unauthorized("Tài khoản không tồn tại"));
        chatService.sendMessage(roomId, req.content(), sender);
    }
}
