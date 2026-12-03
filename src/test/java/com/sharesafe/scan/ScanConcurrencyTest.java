package com.sharesafe.scan;

import com.sharesafe.detection.DetectionRule;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ScanConcurrencyTest {

    @Test
    void rejectsAConcurrentScanWithoutWaitingForTheActiveRequest() throws Exception {
        CountDownLatch detectorEntered = new CountDownLatch(1);
        CountDownLatch allowDetectorToFinish = new CountDownLatch(1);
        DetectionRule blockingRule = text -> {
            detectorEntered.countDown();
            try {
                if (!allowDetectorToFinish.await(5, TimeUnit.SECONDS)) {
                    throw new IllegalStateException("synthetic test detector timed out");
                }
                return List.of();
            } catch (InterruptedException exception) {
                Thread.currentThread().interrupt();
                throw new IllegalStateException(exception);
            }
        };
        TxtScanService service = new TxtScanService(List.of(blockingRule), new ObjectMapper());
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<ScanResponse> active = executor.submit(() -> service.scan("active.txt", "application/octet-stream", 4,
                    new ByteArrayInputStream("text".getBytes(StandardCharsets.UTF_8))));
            assertTrue(detectorEntered.await(5, TimeUnit.SECONDS));

            Future<ScanResponse> competing = executor.submit(() -> service.scan("second.txt", "application/octet-stream", 4,
                    new ByteArrayInputStream("text".getBytes(StandardCharsets.UTF_8))));
            ExecutionException wrapped = assertThrows(ExecutionException.class, () -> competing.get(1, TimeUnit.SECONDS));
            assertTrue(wrapped.getCause() instanceof ScanInputException);
            ScanInputException busy = (ScanInputException) wrapped.getCause();
            assertEquals(HttpStatus.TOO_MANY_REQUESTS, busy.status());
            assertEquals("SCAN_BUSY", busy.code());
            allowDetectorToFinish.countDown();
            assertNotNull(active.get(5, TimeUnit.SECONDS));
        } finally {
            allowDetectorToFinish.countDown();
            executor.shutdownNow();
        }
    }
}
