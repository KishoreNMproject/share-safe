package com.sharesafe;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import java.io.IOException;
import java.net.InetAddress;
import java.net.Socket;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ApplicationShellTest {

    @LocalServerPort
    private int port;

    @Autowired
    private TestRestTemplate restTemplate;

    @Autowired
    private Environment environment;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void homePageIdentifiesShareSafe() {
        ResponseEntity<String> response = restTemplate.getForEntity("/", String.class);

        assertEquals(200, response.getStatusCode().value());
        assertNotNull(response.getHeaders().getContentType());
        assertTrue(response.getHeaders().getContentType().isCompatibleWith(MediaType.TEXT_HTML));
        assertNotNull(response.getBody());
        assertTrue(response.getBody().contains("ShareSafe"));
        assertTrue(response.getBody().contains("Inspect. Sanitize. Share with confidence."));
        assertTrue(response.getBody().contains("The scan API is available locally."));
        assertTrue(response.getBody().contains("Browser scanning and redaction are not yet available."));
    }

    @Test
    void statusEndpointReportsApplicationUp() throws IOException {
        ResponseEntity<String> response = restTemplate.getForEntity("/api/status", String.class);

        assertEquals(200, response.getStatusCode().value());
        assertNotNull(response.getHeaders().getContentType());
        assertTrue(response.getHeaders().getContentType().isCompatibleWith(MediaType.APPLICATION_JSON));
        JsonNode body = objectMapper.readTree(response.getBody());
        assertEquals("ShareSafe", body.path("application").asText());
        assertEquals("UP", body.path("status").asText());
    }

    @Test
    void serverIsConfiguredForAndReachableOnLoopbackAddress() throws IOException {
        assertEquals("127.0.0.1", environment.getProperty("server.address"));

        try (Socket socket = new Socket(InetAddress.getByName("127.0.0.1"), port)) {
            assertTrue(socket.isConnected());
        }
    }

    @Test
    void responsesIncludeLocalApplicationSecurityHeaders() {
        ResponseEntity<String> response = restTemplate.getForEntity("/api/status", String.class);
        HttpHeaders headers = response.getHeaders();

        assertTrue(headers.getFirst("Content-Security-Policy").contains("default-src 'self'"));
        assertEquals("nosniff", headers.getFirst("X-Content-Type-Options"));
        assertEquals("no-store", headers.getFirst("Cache-Control"));
    }
}
