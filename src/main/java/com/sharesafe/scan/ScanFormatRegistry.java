package com.sharesafe.scan;

import java.util.Locale;
import java.util.Map;
import java.util.Optional;

/** Explicitly supported formats that can safely be treated as UTF-8 source text. */
public final class ScanFormatRegistry {
    private static final Map<String, String> FORMATS = Map.ofEntries(
            Map.entry("txt", "txt"), Map.entry("md", "md"), Map.entry("csv", "csv"),
            Map.entry("log", "log"), Map.entry("ini", "ini"), Map.entry("conf", "conf"),
            Map.entry("properties", "properties"), Map.entry("env", "env"),
            Map.entry("java", "java"), Map.entry("js", "js"), Map.entry("ts", "ts"),
            Map.entry("py", "py"), Map.entry("html", "html"), Map.entry("css", "css"),
            Map.entry("sql", "sql"), Map.entry("sh", "sh"), Map.entry("json", "json"),
            Map.entry("xml", "xml"));

    private ScanFormatRegistry() { }

    public static Optional<String> formatOf(String filename) {
        if (filename == null) return Optional.empty();
        int dot = filename.lastIndexOf('.');
        if (dot < 0 || dot == filename.length() - 1) return Optional.empty();
        String extension = filename.substring(dot == 0 ? 1 : dot + 1).toLowerCase(Locale.ROOT);
        return Optional.ofNullable(FORMATS.get(extension));
    }
}
