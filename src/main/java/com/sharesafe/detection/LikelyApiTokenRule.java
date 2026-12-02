package com.sharesafe.detection;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class LikelyApiTokenRule implements DetectionRule {
    private static final Pattern TOKEN = Pattern.compile(
            "\\b(?:sk-[A-Za-z0-9]{16,}|gh[pousr]_[A-Za-z0-9]{12,}|github_pat_[A-Za-z0-9_]{12,}|AKIA[A-Z0-9]{16})\\b");

    @Override
    public List<DetectedSpan> detect(String text) {
        List<DetectedSpan> results = new ArrayList<>();
        Matcher matcher = TOKEN.matcher(text);
        while (matcher.find()) {
            DetectionRule.addBounded(results, new DetectedSpan(DetectionType.API_TOKEN, matcher.start(), matcher.end()));
        }
        return results;
    }
}
