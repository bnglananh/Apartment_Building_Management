package vn.khuongviet.apartment.service;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import vn.khuongviet.apartment.common.ApiException;
import vn.khuongviet.apartment.config.AppProperties;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

@Service
public class FileStorageService {
    private final Path root;

    public FileStorageService(AppProperties props) {
        this.root = Path.of(props.uploadDir()).toAbsolutePath().normalize();
    }

    public String store(MultipartFile file) {
        if (file == null || file.isEmpty()) throw ApiException.badRequest("File rỗng");
        try {
            Files.createDirectories(root);
            String orig = file.getOriginalFilename() != null ? file.getOriginalFilename() : "file";
            String ext = orig.contains(".") ? orig.substring(orig.lastIndexOf('.')) : "";
            String name = UUID.randomUUID() + ext;
            file.transferTo(root.resolve(name));
            return "/uploads/" + name;
        } catch (IOException e) {
            throw new IllegalStateException("Không thể lưu file", e);
        }
    }
}
