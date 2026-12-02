package com.sharesafe.detection;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class CredentialAssignmentRule implements DetectionRule {
    private static final Pattern ASSIGNMENT = Pattern.compile(
            "(?i)\\b(?:password|passwd|pwd|secret|api[_-]?key|access[_-]?token|refresh[_-]?token)\\b\\s*[:=]\\s*(?:\"(?<double>[^\"\\r\\n]{4,256})\"|'(?<single>[^'\\r\\n]{4,256})'|(?<plain>[^\\s,;#\"']{4,256}))");

    @Override
    public List<DetectedSpan> detect(String text) {
        List<DetectedSpan> results = new ArrayList<>();
        Matcher matcher = ASSIGNMENT.matcher(text);
        while (matcher.find()) {
            String group = matcher.group("double") != null ? "double"
                    : matcher.group("single") != null ? "single" : "plain";
            DetectionRule.addBounded(results,
                    new DetectedSpan(DetectionType.CREDENTIAL, matcher.start(group), matcher.end(group)));
        }
        return results;
    }
}
