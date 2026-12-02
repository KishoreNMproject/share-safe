package com.sharesafe.detection;

public record DetectedSpan(DetectionType type, int start, int end) {
}
