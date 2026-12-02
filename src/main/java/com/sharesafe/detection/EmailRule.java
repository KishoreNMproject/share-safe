package com.sharesafe.detection;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class EmailRule implements DetectionRule {
    private static final int MAX_LOCAL_PART = 64;
    private static final int MAX_DOMAIN = 253;

    @Override
    public List<DetectedSpan> detect(String text) {
        List<DetectedSpan> results = new ArrayList<>();
        for (int at = text.indexOf('@'); at >= 0; at = text.indexOf('@', at + 1)) {
            int localStart = at;
            while (localStart > 0 && at - localStart < MAX_LOCAL_PART
                    && isLocalCharacter(text.charAt(localStart - 1))) {
                localStart--;
            }
            if (localStart == at || (localStart > 0 && isLocalCharacter(text.charAt(localStart - 1)))) {
                continue;
            }
            String localPart = text.substring(localStart, at);
            if (localPart.startsWith(".") || localPart.endsWith(".") || localPart.contains("..")) {
                continue;
            }

            int domainStart = at + 1;
            int domainLimit = Math.min(text.length(), domainStart + MAX_DOMAIN);
            int domainEnd = domainStart;
            while (domainEnd < domainLimit && isDomainCharacter(text.charAt(domainEnd))) {
                domainEnd++;
            }
            if (domainEnd == domainLimit && domainEnd < text.length() && isDomainCharacter(text.charAt(domainEnd))) {
                continue;
            }
            while (domainEnd > domainStart && text.charAt(domainEnd - 1) == '.') {
                domainEnd--;
            }
            if (domainEnd == domainStart || !validDomain(text, domainStart, domainEnd)) {
                continue;
            }
            DetectionRule.addBounded(results, new DetectedSpan(DetectionType.EMAIL, localStart, domainEnd));
        }
        return results;
    }

    private static boolean validDomain(String text, int start, int end) {
        boolean hasDot = false;
        int labelStart = start;
        for (int index = start; index <= end; index++) {
            if (index == end || text.charAt(index) == '.') {
                int labelLength = index - labelStart;
                if (labelLength < 1 || labelLength > 63
                        || text.charAt(labelStart) == '-' || text.charAt(index - 1) == '-') {
                    return false;
                }
                if (index < end) {
                    hasDot = true;
                }
                labelStart = index + 1;
            }
        }
        return hasDot;
    }

    private static boolean isLocalCharacter(char character) {
        return (character >= 'A' && character <= 'Z') || (character >= 'a' && character <= 'z')
                || (character >= '0' && character <= '9') || ".!#$%&'*+/=?^_`{|}~-".indexOf(character) >= 0;
    }

    private static boolean isDomainCharacter(char character) {
        return (character >= 'A' && character <= 'Z') || (character >= 'a' && character <= 'z')
                || (character >= '0' && character <= '9') || character == '-' || character == '.';
    }
}
