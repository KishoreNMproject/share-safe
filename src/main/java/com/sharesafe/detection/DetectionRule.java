package com.sharesafe.detection;

import java.util.List;

public interface DetectionRule {
    int MAX_MATCHES = 1_000;

    List<DetectedSpan> detect(String text);

    static void addBounded(List<DetectedSpan> results, DetectedSpan span) {
        if (results.size() >= MAX_MATCHES) {
            throw new DetectionLimitExceededException();
        }
        results.add(span);
    }
}
