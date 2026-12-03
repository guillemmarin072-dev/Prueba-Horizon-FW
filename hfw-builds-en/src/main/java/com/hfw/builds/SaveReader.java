package com.hfw.builds;

import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;

/**
 * Lee un guardado de Horizon Forbidden West (.dat, contenedor GGDS) y devuelve qué objetos del catálogo aparecen en él.
 * El guardado guarda el UUID de cada objeto que la partida conoce; static/hfw-uuids.json enlaza cada objeto con sus UUID.
 */
final class SaveReader {
    private SaveReader() {}

    /** Cabecera del contenedor: magic(4) versión(4) tipo(4) tamaño(4) imagen(4) título(128) descripción(256). */
    private static final int HEADER = 404;

    record Entry(String name, byte[] uuid) {}

    record Result(String file, long modified, String title, List<String> owned) {}

    private static Map<Integer, List<Entry>> table;

    @SuppressWarnings("unchecked")
    static synchronized Map<Integer, List<Entry>> table() {
        if (table != null) return table;
        try (InputStream in = SaveReader.class.getResourceAsStream("/static/hfw-uuids.json")) {
            if (in == null) throw new IllegalStateException("Falta static/hfw-uuids.json");
            Map<String, Object> raw = (Map<String, Object>) Json.parse(new String(in.readAllBytes(), StandardCharsets.UTF_8));
            Map<Integer, List<Entry>> t = new HashMap<>();
            for (Map.Entry<String, Object> e : raw.entrySet()) {
                for (Object u : (List<Object>) e.getValue()) {
                    byte[] b = uuidLE((String) u);
                    t.computeIfAbsent(ByteBuffer.wrap(b).order(ByteOrder.LITTLE_ENDIAN).getInt(), k -> new ArrayList<>()).add(new Entry(e.getKey(), b));
                }
            }
            return table = t;
        } catch (IOException e) {
            throw new IllegalStateException("No se pudo leer hfw-uuids.json", e);
        }
    }

    /** UUID en texto -> 16 bytes con el orden de campos del juego (los tres primeros campos al revés). */
    static byte[] uuidLE(String u) {
        String h = u.replace("-", "");
        byte[] b = new byte[16];
        for (int i = 0; i < 16; i++) b[i] = (byte) Integer.parseInt(h.substring(i * 2, i * 2 + 2), 16);
        byte[] o = new byte[16];
        for (int i = 0; i < 4; i++) o[i] = b[3 - i];
        for (int i = 0; i < 2; i++) { o[4 + i] = b[5 - i]; o[6 + i] = b[7 - i]; }
        System.arraycopy(b, 8, o, 8, 8);
        return o;
    }

    static boolean isSave(byte[] f) {
        return f.length > HEADER && f[0] == 'G' && f[1] == 'G' && f[2] == 'D' && f[3] == 'S';
    }

    /** profile.dat usa tipo 0: no es una partida. */
    static boolean isProfile(byte[] f) {
        return ByteBuffer.wrap(f).order(ByteOrder.LITTLE_ENDIAN).getInt(8) == 0;
    }

    static String title(byte[] f) {
        int end = 20;
        while (end < 148 && f[end] != 0) end++;
        return new String(f, 20, end - 20, StandardCharsets.UTF_8);
    }

    /** Nombres de los objetos del catálogo que aparecen en el guardado, en orden alfabético. */
    static List<String> scan(byte[] f) {
        if (!isSave(f) || isProfile(f)) throw new IllegalArgumentException("No es un guardado de partida");
        ByteBuffer bb = ByteBuffer.wrap(f).order(ByteOrder.LITTLE_ENDIAN);
        int len = bb.getInt(12);
        int start = HEADER;
        int end = (len > 0 && (long) start + len <= f.length) ? start + len : f.length;
        Map<Integer, List<Entry>> t = table();
        Set<String> owned = new LinkedHashSet<>();
        for (int i = start; i + 16 <= end; i++) {
            List<Entry> c = t.get(bb.getInt(i));
            if (c == null) continue;
            for (Entry e : c) {
                boolean ok = true;
                for (int k = 4; k < 16; k++) if (f[i + k] != e.uuid()[k]) { ok = false; break; }
                if (ok) owned.add(e.name());
            }
        }
        return owned.stream().sorted().toList();
    }

    /** Carpetas donde el juego guarda las partidas (una por cuenta, con el id dentro). */
    static List<Path> defaultDirs() {
        List<Path> roots = new ArrayList<>();
        String custom = System.getProperty("hfw.saveDir", System.getenv("HFW_SAVE_DIR"));
        if (custom != null && !custom.isBlank()) { roots.add(Path.of(custom)); return roots; }
        String home = System.getProperty("user.home");
        for (String docs : new String[]{"Documents", "OneDrive/Documents", "OneDrive/Documentos", "Documentos"})
            for (String game : new String[]{"Horizon Forbidden West Complete Edition", "Horizon Forbidden West"})
                roots.add(Path.of(home, docs, game));
        return roots;
    }

    /** El guardado de partida más reciente (ignora profile.dat). */
    static Optional<Result> latest(List<Path> roots) {
        Path best = null; long bestTime = -1;
        for (Path root : roots) {
            if (!Files.isDirectory(root)) continue;
            try (Stream<Path> s = Files.walk(root, 2)) {
                for (Path p : (Iterable<Path>) s::iterator) {
                    String n = p.getFileName().toString().toLowerCase();
                    if (!Files.isRegularFile(p) || !n.endsWith(".dat") || n.equals("profile.dat")) continue;
                    long m = Files.getLastModifiedTime(p).toMillis();
                    if (m > bestTime) { bestTime = m; best = p; }
                }
            } catch (IOException ignored) { /* carpeta ilegible: se salta */ }
        }
        if (best == null) return Optional.empty();
        try {
            byte[] f = Files.readAllBytes(best);
            if (!isSave(f) || isProfile(f)) return Optional.empty();
            return Optional.of(new Result(best.getFileName().toString(), bestTime, title(f), scan(f)));
        } catch (IOException e) {
            return Optional.empty();
        }
    }

    static String iso(long millis) { return Instant.ofEpochMilli(millis).toString(); }
}
