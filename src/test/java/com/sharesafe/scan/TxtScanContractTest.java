package com.sharesafe.scan;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.MockMvcPrint;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

@SpringBootTest
@AutoConfigureMockMvc(print = MockMvcPrint.NONE, printOnlyOnFailure = false)
class TxtScanContractTest {

    private static final int MAX_FILE_BYTES = 5 * 1024 * 1024;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void supportedTextReturnsTypedFindingWithEndExclusiveSpan() throws Exception {
        String text = "Contact alice@example.test and call later.";

        MockHttpServletResponse response = scan("notes.txt", text.getBytes(StandardCharsets.UTF_8));

        assertEquals(200, response.getStatus());
        assertJson(response);
        JsonNode body = objectMapper.readTree(response.getContentAsString());
        assertTrue(body.path("scanId").isTextual());
        assertFalse(body.path("scanId").asText().isBlank());
        JsonNode findings = body.path("findings");
        assertTrue(findings.isArray());
        assertEquals(1, findings.size());

        JsonNode finding = findings.get(0);
        assertTrue(finding.path("id").isTextual());
        assertEquals("EMAIL", finding.path("type").asText());
        assertEquals(1, finding.path("line").asInt());
        assertEquals(9, finding.path("column").asInt());
        assertTrue(finding.path("context").asText().contains("alice@example.test"));
        assertEquals(8, finding.path("span").path("start").asInt());
        assertEquals(26, finding.path("span").path("end").asInt());
    }

    @Test
    void leadingUtf8BomIsRemovedBeforeOffsetsAreReported() throws Exception {
        byte[] content = withBom("Contact alice@example.test".getBytes(StandardCharsets.UTF_8));

        MockHttpServletResponse response = scan("bom.txt", content);

        assertEquals(200, response.getStatus());
        JsonNode finding = objectMapper.readTree(response.getContentAsString()).path("findings").get(0);
        assertEquals(8, finding.path("span").path("start").asInt());
        assertEquals(26, finding.path("span").path("end").asInt());
    }

    @Test
    void emptyFileReturnsClearClientError() throws Exception {
        assertError(scan("empty.txt", new byte[0]), 400, "EMPTY_FILE");
    }

    @Test
    void malformedUtf8ReturnsClearClientError() throws Exception {
        assertError(scan("invalid.txt", new byte[]{(byte) 0xC3, 0x28}), 400, "INVALID_UTF8");
    }

    @Test
    void nulByteReturnsClearClientError() throws Exception {
        assertError(scan("nul.txt", new byte[]{'a', 0, 'b'}), 400, "NUL_BYTE");
    }

    @Test
    void unsupportedExtensionIsRejected() throws Exception {
        assertError(scan("notes.pdf", "synthetic input".getBytes(StandardCharsets.UTF_8)),
                415, "UNSUPPORTED_FILE_TYPE");
    }

    @Test
    void fileAtSizeLimitIsAccepted() throws Exception {
        byte[] content = new byte[MAX_FILE_BYTES];
        java.util.Arrays.fill(content, (byte) 'a');

        MockHttpServletResponse response = scan("limit.txt", content);

        assertEquals(200, response.getStatus());
        assertJson(response);
        assertTrue(objectMapper.readTree(response.getContentAsString()).path("findings").isEmpty());
    }

    @Test
    void fileOverSizeLimitIsRejected() throws Exception {
        byte[] content = new byte[MAX_FILE_BYTES + 1];
        java.util.Arrays.fill(content, (byte) 'a');

        assertError(scan("oversized.txt", content), 413, "FILE_TOO_LARGE");
    }

    @Test
    void scanRequestDoesNotModifyTheSelectedOriginal() throws Exception {
        Path original = Files.createTempFile(Path.of("target"), "sharesafe-original-", ".txt");
        byte[] originalBytes = "Contact alice@example.test".getBytes(StandardCharsets.UTF_8);
        try {
            Files.write(original, originalBytes);
            MockHttpServletResponse response = scan("original.txt", Files.readAllBytes(original));

            assertArrayEquals(originalBytes, Files.readAllBytes(original));
            assertEquals(200, response.getStatus());
        } finally {
            Files.deleteIfExists(original);
        }
    }

    private MockHttpServletResponse scan(String filename, byte[] content) throws Exception {
        return mockMvc.perform(post("/api/scans")
                        .header("Host", "localhost")
                        .header("Origin", "http://localhost")
                        .header("X-File-Name", filename)
                        .contentType(MediaType.APPLICATION_OCTET_STREAM)
                        .content(content))
                .andReturn()
                .getResponse();
    }

    private void assertError(MockHttpServletResponse response, int status, String code) throws IOException {
        assertEquals(status, response.getStatus());
        assertJson(response);
        JsonNode error = objectMapper.readTree(response.getContentAsString());
        assertEquals(code, error.path("code").asText());
        assertFalse(error.path("message").asText().isBlank());
    }

    private static void assertJson(MockHttpServletResponse response) {
        assertNotNull(response.getContentType());
        assertTrue(MediaType.parseMediaType(response.getContentType()).isCompatibleWith(MediaType.APPLICATION_JSON));
    }

    private static byte[] withBom(byte[] content) {
        byte[] result = new byte[content.length + 3];
        result[0] = (byte) 0xEF;
        result[1] = (byte) 0xBB;
        result[2] = (byte) 0xBF;
        System.arraycopy(content, 0, result, 3, content.length);
        return result;
    }
}
