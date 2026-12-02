package com.sharesafe.detection;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class PhoneLikeValueRule implements DetectionRule {
    private static final Pattern PHONE_CANDIDATE = Pattern.compile(
            "(?<![\\p{L}\\p{N}])\\+?[0-9][0-9 .()\\-]{6,18}[0-9](?![\\p{L}\\p{N}])");

    @Override
    public List<DetectedSpan> detect(String text) {
        List<DetectedSpan> results = new ArrayList<>();
        Matcher matcher = PHONE_CANDIDATE.matcher(text);
        while (matcher.find()) {
            long digitCount = matcher.group().chars().filter(Character::isDigit).count();
            if (digitCount >= 10 && digitCount <= 15) {
                DetectionRule.addBounded(results, new DetectedSpan(DetectionType.PHONE, matcher.start(), matcher.end()));
            }
        }
        return results;
    }
}
