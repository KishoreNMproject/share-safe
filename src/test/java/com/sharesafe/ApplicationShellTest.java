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
        assertTrue(response.getBody().contains("id=\"file-input\""));
        assertTrue(response.getBody().contains("id=\"folder-input\""));
        assertTrue(response.getBody().contains("id=\"scan-button\""));
        assertTrue(response.getBody().contains("id=\"results-panel\""));
        assertTrue(response.getBody().contains("id=\"file-results\""));
        assertTrue(response.getBody().contains("id=\"reset-button\""));
        assertTrue(response.getBody().contains("Files are sent individually only to this localhost application"));
        assertTrue(response.getBody().contains("/workflow.js"));
        assertTrue(response.getBody().contains("/batch-workflow.js"));
        assertTrue(response.getBody().contains("/app.js"));
    }

    @Test
    void browserWorkflowAssetsAreServedByTheLocalApplication() {
        ResponseEntity<String> workflow = restTemplate.getForEntity("/workflow.js", String.class);
        ResponseEntity<String> app = restTemplate.getForEntity("/app.js", String.class);
        ResponseEntity<String> batch = restTemplate.getForEntity("/batch-workflow.js", String.class);
        ResponseEntity<String> styles = restTemplate.getForEntity("/styles.css", String.class);

        assertEquals(200, workflow.getStatusCode().value());
        assertTrue(workflow.getBody().contains("function createWorkflow"));
        assertEquals(200, app.getStatusCode().value());
        assertTrue(app.getBody().contains("Create sanitized copy"));
        assertEquals(200, batch.getStatusCode().value());
        assertTrue(batch.getBody().contains("MAX_TOTAL_BYTES"));
        assertEquals(200, styles.getStatusCode().value());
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
