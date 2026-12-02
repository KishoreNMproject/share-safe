package com.sharesafe.scan;

import com.sharesafe.detection.DetectedSpan;
import com.sharesafe.detection.DetectionLimitExceededException;
import com.sharesafe.detection.DetectionRule;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class TxtScanService {
    public static final int MAX_FILE_BYTES = 5 * 1024 * 1024;
    private static final int CONTEXT_CHARS = 32;
    private static final String PRIVATE_KEY_CONTEXT = "Recognized private-key block";

    private final List<DetectionRule> detectionRules;

    public TxtScanService(List<DetectionRule> detectionRules) {
        this.detectionRules = List.copyOf(detectionRules);
    }

    public ScanResponse scan(String filename, String contentType, long contentLength, InputStream body) throws IOException {
        validateFilename(filename);
        validateContentType(contentType);
        if (contentLength > MAX_FILE_BYTES) {
            throw inputError(HttpStatus.PAYLOAD_TOO_LARGE, "FILE_TOO_LARGE", "This file is larger than the 5 MiB limit.");
        }

        byte[] bytes = body.readNBytes(MAX_FILE_BYTES + 1);
        if (bytes.length > MAX_FILE_BYTES) {
            throw inputError(HttpStatus.PAYLOAD_TOO_LARGE, "FILE_TOO_LARGE", "This file is larger than the 5 MiB limit.");
        }
        if (bytes.length == 0) {
            throw inputError(HttpStatus.BAD_REQUEST, "EMPTY_FILE", "Choose a non-empty text file to scan.");
        }

        int offset = hasUtf8Bom(bytes) ? 3 : 0;
        String text = decodeUtf8(bytes, offset);
        if (text.isEmpty()) {
            throw inputError(HttpStatus.BAD_REQUEST, "EMPTY_FILE", "Choose a non-empty text file to scan.");
        }
        if (text.indexOf('\0') >= 0) {
            throw inputError(HttpStatus.BAD_REQUEST, "NUL_BYTE", "This file contains a binary NUL byte and cannot be scanned as text.");
        }

        List<DetectedSpan> spans = new ArrayList<>();
        try {
            for (DetectionRule rule : detectionRules) {
                List<DetectedSpan> ruleSpans = rule.detect(text);
                if (spans.size() + ruleSpans.size() > DetectionRule.MAX_MATCHES) {
                    throw detectionLimitError();
                }
                spans.addAll(ruleSpans);
            }
        } catch (DetectionLimitExceededException exception) {
            throw detectionLimitError();
        }
        spans.sort(Comparator.comparingInt(DetectedSpan::start)
                .thenComparingInt(DetectedSpan::end)
                .thenComparing(span -> span.type().name()));

        List<ScanFinding> findings = toFindings(text, spans);
        return new ScanResponse(UUID.randomUUID(), findings);
    }

    private static void validateFilename(String filename) {
        if (filename == null || filename.isBlank()) {
            throw inputError(HttpStatus.BAD_REQUEST, "MISSING_FILE_NAME", "Provide a .txt filename.");
        }
        if (filename.length() > 255 || filename.contains("/") || filename.contains("\\")
                || filename.chars().anyMatch(Character::isISOControl)) {
            throw inputError(HttpStatus.BAD_REQUEST, "INVALID_FILE_NAME", "Provide a plain .txt filename without a path.");
        }
        if (!filename.toLowerCase(Locale.ROOT).endsWith(".txt")) {
            throw inputError(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "UNSUPPORTED_FILE_TYPE", "Only .txt files are supported.");
        }
    }

    private static void validateContentType(String contentType) {
        try {
            MediaType parsed = contentType == null ? null : MediaType.parseMediaType(contentType);
            if (parsed == null || parsed.isWildcardType() || parsed.isWildcardSubtype()
                    || !MediaType.APPLICATION_OCTET_STREAM.getType().equalsIgnoreCase(parsed.getType())
                    || !MediaType.APPLICATION_OCTET_STREAM.getSubtype().equalsIgnoreCase(parsed.getSubtype())) {
                throw inputError(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "UNSUPPORTED_MEDIA_TYPE",
                        "Send the file as application/octet-stream.");
            }
        } catch (IllegalArgumentException exception) {
            throw inputError(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "UNSUPPORTED_MEDIA_TYPE",
                    "Send the file as application/octet-stream.");
        }
    }

    private static String decodeUtf8(byte[] bytes, int offset) {
        try {
            return StandardCharsets.UTF_8.newDecoder()
                    .onMalformedInput(CodingErrorAction.REPORT)
                    .onUnmappableCharacter(CodingErrorAction.REPORT)
                    .decode(ByteBuffer.wrap(bytes, offset, bytes.length - offset))
                    .toString();
        } catch (CharacterCodingException exception) {
            throw inputError(HttpStatus.BAD_REQUEST, "INVALID_UTF8", "This file is not valid UTF-8 text.");
        }
    }

    private static boolean hasUtf8Bom(byte[] bytes) {
        return bytes.length >= 3 && (bytes[0] & 0xff) == 0xef && (bytes[1] & 0xff) == 0xbb && (bytes[2] & 0xff) == 0xbf;
    }

    private static List<ScanFinding> toFindings(String text, List<DetectedSpan> spans) {
        List<ScanFinding> findings = new ArrayList<>(spans.size());
        int offset = 0;
        int line = 1;
        int column = 1;
        for (DetectedSpan span : spans) {
            while (offset < span.start()) {
                int codePoint = text.codePointAt(offset);
                int width = Character.charCount(codePoint);
                if (codePoint == '\r') {
                    line++;
                    column = 1;
                    offset += width;
                    if (offset < span.start() && text.charAt(offset) == '\n') {
                        offset++;
                    }
                } else if (codePoint == '\n') {
                    line++;
                    column = 1;
                    offset += width;
                } else {
                    column++;
                    offset += width;
                }
            }
            String context = span.type().name().equals("PRIVATE_KEY")
                    ? PRIVATE_KEY_CONTEXT
                    : contextAround(text, span.start(), span.end());
            findings.add(new ScanFinding(UUID.randomUUID(), span.type().name(),
                    new FindingSpan(span.start(), span.end()), line, column, context));
        }
        return List.copyOf(findings);
    }

    private static String contextAround(String text, int start, int end) {
        if (end - start > 96) {
            return "Long detected value";
        }
        int contextStart = Math.max(0, start - CONTEXT_CHARS);
        int contextEnd = Math.min(text.length(), end + CONTEXT_CHARS);
        if (contextStart > 0 && Character.isLowSurrogate(text.charAt(contextStart))) {
            contextStart--;
        }
        if (contextEnd < text.length() && contextEnd > 0 && Character.isHighSurrogate(text.charAt(contextEnd - 1))) {
            contextEnd++;
        }
        String prefix = contextStart > 0 ? "…" : "";
        String suffix = contextEnd < text.length() ? "…" : "";
        return prefix + text.substring(contextStart, contextEnd) + suffix;
    }

    private static ScanInputException inputError(HttpStatus status, String code, String message) {
        return new ScanInputException(status, code, message);
    }

    private static ScanInputException detectionLimitError() {
        return inputError(HttpStatus.PAYLOAD_TOO_LARGE, "TOO_MANY_FINDINGS",
                "This file contains too many findings to return in one scan.");
    }
}
