package com.sharesafe.web;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.net.URI;
import java.net.URISyntaxException;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class LocalRequestFilter extends OncePerRequestFilter {

    private static final Pattern ALLOWED_HOST = Pattern.compile("(?i)^(127\\.0\\.0\\.1|localhost)(?::([0-9]{1,5}))?$");
    private static final String CONTENT_SECURITY_POLICY =
            "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; " +
                    "object-src 'none'; base-uri 'none'; frame-ancestors 'none'";

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        addSecurityHeaders(response);

        String host = request.getHeader("Host");
        if (!isAllowedHost(host)) {
            response.sendError(HttpServletResponse.SC_BAD_REQUEST, "This host is not allowed.");
            return;
        }

        String origin = request.getHeader("Origin");
        if (origin != null && !isSameOrigin(origin, request)) {
            response.sendError(HttpServletResponse.SC_FORBIDDEN, "This origin is not allowed.");
            return;
        }
        if (isStateChanging(request.getMethod()) && (origin == null || !isSameOrigin(origin, request))) {
            response.sendError(HttpServletResponse.SC_FORBIDDEN, "A same-origin request is required.");
            return;
        }

        filterChain.doFilter(request, response);
    }

    private static void addSecurityHeaders(HttpServletResponse response) {
        response.setHeader("Content-Security-Policy", CONTENT_SECURITY_POLICY);
        response.setHeader("X-Content-Type-Options", "nosniff");
        response.setHeader("Referrer-Policy", "no-referrer");
        response.setHeader("Cache-Control", "no-store");
    }

    private static boolean isAllowedHost(String host) {
        if (host == null) {
            return false;
        }
        Matcher matcher = ALLOWED_HOST.matcher(host);
        if (!matcher.matches()) {
            return false;
        }
        if (matcher.group(2) == null) {
            return true;
        }
        try {
            int port = Integer.parseInt(matcher.group(2));
            return port > 0 && port <= 65535;
        } catch (NumberFormatException ignored) {
            return false;
        }
    }

    private static boolean isSameOrigin(String origin, HttpServletRequest request) {
        try {
            URI uri = new URI(origin);
            if (uri.getUserInfo() != null || uri.getHost() == null || uri.getRawPath() != null && !uri.getRawPath().isEmpty()
                    || uri.getRawQuery() != null || uri.getRawFragment() != null) {
                return false;
            }
            String scheme = request.getScheme();
            if (!scheme.equalsIgnoreCase(uri.getScheme()) || !request.getServerName().equalsIgnoreCase(uri.getHost())) {
                return false;
            }
            int originPort = uri.getPort() >= 0 ? uri.getPort() : defaultPort(uri.getScheme());
            return originPort == request.getServerPort();
        } catch (URISyntaxException | IllegalArgumentException exception) {
            return false;
        }
    }

    private static int defaultPort(String scheme) {
        return switch (scheme.toLowerCase(Locale.ROOT)) {
            case "http" -> 80;
            case "https" -> 443;
            default -> -1;
        };
    }

    private static boolean isStateChanging(String method) {
        return switch (method.toUpperCase(Locale.ROOT)) {
            case "GET", "HEAD", "OPTIONS", "TRACE" -> false;
            default -> true;
        };
    }
}
