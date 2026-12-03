package com.sharesafe.web;

import com.sharesafe.scan.ScanResponse;
import com.sharesafe.scan.ScanInputException;
import com.sharesafe.scan.TxtScanService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;

@RestController
public class ScanController {
    private final TxtScanService scanService;

    public ScanController(TxtScanService scanService) {
        this.scanService = scanService;
    }

    @PostMapping("/api/scans")
    public ScanResponse scan(@RequestHeader(value = "X-File-Name", required = false) String filename,
                             @RequestHeader(value = "X-File-Name-Encoded", required = false) String encodedFilename,
                             HttpServletRequest request) throws IOException {
        String submittedFilename = decodeFilename(filename, encodedFilename);
        return scanService.scan(submittedFilename, request.getContentType(), request.getContentLengthLong(), request.getInputStream());
    }

    private static String decodeFilename(String fallback, String encoded) {
        if (encoded == null || encoded.isBlank()) return fallback;
        try {
            ByteArrayOutputStream bytes = new ByteArrayOutputStream(encoded.length());
            for (int index = 0; index < encoded.length();) {
                char current = encoded.charAt(index);
                if (current == '%') {
                    if (index + 2 >= encoded.length()) throw new IllegalArgumentException();
                    int high = Character.digit(encoded.charAt(index + 1), 16);
                    int low = Character.digit(encoded.charAt(index + 2), 16);
                    if (high < 0 || low < 0) throw new IllegalArgumentException();
                    bytes.write((high << 4) | low);
                    index += 3;
                } else {
                    if (current > 0x7f) throw new IllegalArgumentException();
                    bytes.write(current);
                    index++;
                }
            }
            return StandardCharsets.UTF_8.newDecoder()
                    .onMalformedInput(CodingErrorAction.REPORT)
                    .onUnmappableCharacter(CodingErrorAction.REPORT)
                    .decode(ByteBuffer.wrap(bytes.toByteArray()))
                    .toString();
        } catch (IllegalArgumentException | CharacterCodingException exception) {
            throw new ScanInputException(HttpStatus.BAD_REQUEST, "INVALID_FILE_NAME", "Provide a valid encoded filename.");
        }
    }
}
