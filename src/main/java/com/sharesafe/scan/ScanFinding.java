package com.sharesafe.scan;

import java.util.UUID;

public record ScanFinding(UUID id, String type, FindingSpan span, int line, int column, String context) {
}
