package vn.khuongviet.apartment.service;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import vn.khuongviet.apartment.common.ApiException;
import vn.khuongviet.apartment.config.AppProperties;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Set;
import java.util.UUID;

@Service
public class FileStorageService {
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(".jpg", ".jpeg", ".png", ".webp", ".gif", ".pdf");
    private final Path root;

    public FileStorageService(AppProperties props) {
        this.root = Path.of(props.uploadDir()).toAbsolutePath().normalize();
    }

    public String store(MultipartFile file) {
        if (file == null || file.isEmpty()) throw ApiException.badRequest("File rỗng");
        try {
            Files.createDirectories(root);
            String orig = file.getOriginalFilename() != null ? file.getOriginalFilename() : "";
            String ext = orig.contains(".") ? orig.substring(orig.lastIndexOf('.')).toLowerCase().trim() : "";
            if (!ALLOWED_EXTENSIONS.contains(ext)) {
                throw ApiException.badRequest("Chỉ hỗ trợ tải lên ảnh (JPG, PNG, WEBP, GIF) hoặc PDF");
            }
            String name = UUID.randomUUID() + ext;
            Path target = root.resolve(name).normalize();
            if (!target.startsWith(root)) {
                throw ApiException.badRequest("Đường dẫn file không hợp lệ");
            }
            file.transferTo(target);
            return "/uploads/" + name;
        } catch (IOException e) {
            throw new IllegalStateException("Không thể lưu file", e);
        }
    }
}
