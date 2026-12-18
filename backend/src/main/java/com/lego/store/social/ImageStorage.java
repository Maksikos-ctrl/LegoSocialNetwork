package com.lego.store.social;

import com.lego.store.common.BusinessException;
import com.lego.store.config.AppProperties;
import org.springframework.core.io.PathResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;

/** Stores build photos on disk. Files are checked by their magic bytes, never by the client's content type. */
@Component
public class ImageStorage {

    private static final Pattern NAME = Pattern.compile("[0-9a-f-]{36}\\.(jpg|png|webp)");

    private final Path dir;
    private final long maxBytes;

    public ImageStorage(AppProperties props) {
        this.dir = Path.of(props.uploads().dir()).toAbsolutePath().normalize();
        this.maxBytes = props.uploads().maxBytes();
        try {
            Files.createDirectories(dir);
        } catch (IOException e) {
            throw new UncheckedIOException("Cannot create uploads directory " + dir, e);
        }
    }

    public String store(MultipartFile file) {
        if (file == null || file.isEmpty()) throw new BusinessException("error.imageRequired");
        if (file.getSize() > maxBytes) throw new BusinessException("error.imageTooLarge", maxBytes / 1_000_000);
        try {
            byte[] bytes = file.getBytes();
            String ext = detect(bytes).orElseThrow(() -> new BusinessException("error.imageType"));
            String name = UUID.randomUUID() + "." + ext;
            Files.write(dir.resolve(name), bytes);
            return name;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    public Optional<Resource> load(String name) {
        if (name == null || !NAME.matcher(name).matches()) return Optional.empty();
        Path path = dir.resolve(name).normalize();
        if (!path.startsWith(dir) || !Files.isRegularFile(path)) return Optional.empty();
        return Optional.of(new PathResource(path));
    }

    public void delete(String name) {
        load(name).ifPresent(r -> {
            try {
                Files.deleteIfExists(dir.resolve(name));
            } catch (IOException ignored) {
                // a stray file is harmless
            }
        });
    }

    public static String contentType(String name) {
        if (name.endsWith(".png")) return "image/png";
        if (name.endsWith(".webp")) return "image/webp";
        return "image/jpeg";
    }

    static Optional<String> detect(byte[] b) {
        if (b.length > 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) return Optional.of("jpg");
        if (b.length > 8 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') return Optional.of("png");
        if (b.length > 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') return Optional.of("webp");
        return Optional.empty();
    }
}
