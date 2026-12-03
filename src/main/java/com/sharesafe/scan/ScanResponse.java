package com.sharesafe.scan;

import java.util.List;
import java.util.UUID;

public record ScanResponse(UUID scanId, String filename, String format, List<ScanFinding> findings) {
}
