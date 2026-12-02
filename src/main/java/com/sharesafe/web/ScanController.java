package com.sharesafe.web;

import com.sharesafe.scan.ScanResponse;
import com.sharesafe.scan.TxtScanService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;

@RestController
public class ScanController {
    private final TxtScanService scanService;

    public ScanController(TxtScanService scanService) {
        this.scanService = scanService;
    }

    @PostMapping("/api/scans")
    public ScanResponse scan(@RequestHeader(value = "X-File-Name", required = false) String filename,
                             HttpServletRequest request) throws IOException {
        return scanService.scan(filename, request.getContentType(), request.getContentLengthLong(), request.getInputStream());
    }
}
