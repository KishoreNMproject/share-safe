package com.sharesafe.detection;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class PemPrivateKeyRule implements DetectionRule {
    private static final Pattern PRIVATE_KEY = Pattern.compile(
            "-----BEGIN (?<kind>(?:RSA |EC |OPENSSH )?)PRIVATE KEY-----[\\t ]*\\r?\\n[A-Za-z0-9+/=\\r\\n]{1,8192}?-----END \\k<kind>PRIVATE KEY-----");

    @Override
    public List<DetectedSpan> detect(String text) {
        List<DetectedSpan> results = new ArrayList<>();
        Matcher matcher = PRIVATE_KEY.matcher(text);
        while (matcher.find()) {
            DetectionRule.addBounded(results,
                    new DetectedSpan(DetectionType.PRIVATE_KEY, matcher.start(), matcher.end()));
        }
        return results;
    }
}
