package com.sharesafe.scan;

import java.util.List;
import java.util.UUID;

public record ScanResponse(UUID scanId, List<ScanFinding> findings) {
}
