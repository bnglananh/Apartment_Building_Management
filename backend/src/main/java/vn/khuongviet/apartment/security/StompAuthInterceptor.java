package vn.khuongviet.apartment.security;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;
import vn.khuongviet.apartment.domain.User;
import vn.khuongviet.apartment.repository.UserRepository;
import vn.khuongviet.apartment.service.ChatService;

import java.security.Principal;

@Component
public class StompAuthInterceptor implements ChannelInterceptor {
    private final JwtService jwtService;
    private final CustomUserDetailsService userDetailsService;
    private final ObjectProvider<ChatService> chatServiceProvider;
    private final ObjectProvider<UserRepository> userRepoProvider;

    public StompAuthInterceptor(JwtService jwtService,
                                CustomUserDetailsService userDetailsService,
                                ObjectProvider<ChatService> chatServiceProvider,
                                ObjectProvider<UserRepository> userRepoProvider) {
        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
        this.chatServiceProvider = chatServiceProvider;
        this.userRepoProvider = userRepoProvider;
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null) return message;

        if (StompCommand.CONNECT.equals(accessor.getCommand())) {
            String header = accessor.getFirstNativeHeader("Authorization");
            if (header == null || !header.startsWith("Bearer ")) {
                throw new AccessDeniedException("Thiếu token xác thực WebSocket");
            }
            String token = header.substring(7);
            if (!jwtService.isValid(token)) {
                throw new AccessDeniedException("Token WebSocket không hợp lệ hoặc đã hết hạn");
            }
            String username = jwtService.extractUsername(token);
            UserDetails ud = userDetailsService.loadUserByUsername(username);
            if (!ud.isEnabled()) {
                throw new AccessDeniedException("Tài khoản đã bị khóa");
            }
            accessor.setUser(new UsernamePasswordAuthenticationToken(ud, null, ud.getAuthorities()));
        } else if (StompCommand.SUBSCRIBE.equals(accessor.getCommand())) {
            Principal principal = accessor.getUser();
            if (principal == null) {
                throw new AccessDeniedException("Chưa xác thực WebSocket");
            }
            String dest = accessor.getDestination();
            if (dest != null && dest.startsWith("/topic/rooms/")) {
                String idPart = dest.substring("/topic/rooms/".length()).split("/")[0];
                try {
                    Long roomId = Long.parseLong(idPart);
                    UserRepository userRepo = userRepoProvider.getObject();
                    ChatService chatService = chatServiceProvider.getObject();
                    User user = userRepo.findByUsername(principal.getName())
                            .orElseThrow(() -> new AccessDeniedException("Tài khoản không tồn tại"));
                    if (!chatService.canAccessRoom(roomId, user)) {
                        throw new AccessDeniedException("Không có quyền theo dõi phòng chat này");
                    }
                } catch (NumberFormatException ex) {
                    throw new AccessDeniedException("Kênh phòng chat không hợp lệ");
                }
            }
        }
        return message;
    }
}
