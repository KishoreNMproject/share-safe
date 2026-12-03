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
import java.io.InputStream;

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
        assertEquals("notes.txt", body.path("filename").asText());
        assertEquals("txt", body.path("format").asText());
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
    void everyRegisteredTextFormatScansSyntheticFixtureAndReturnsNormalizedIdentity() throws Exception {
        String[] formats = {"txt", "md", "csv", "log", "ini", "conf", "properties", "env", "java", "js", "ts", "py", "html", "css", "sql", "sh", "json", "xml"};
        for (String format : formats) {
            byte[] fixture = readFixture("fixtures/formats/sample." + format);
            String filename = "sample." + format.toUpperCase(java.util.Locale.ROOT);
            MockHttpServletResponse response = scan(filename, fixture);
            assertEquals(200, response.getStatus(), "format " + format);
            JsonNode body = objectMapper.readTree(response.getContentAsString());
            assertEquals(filename, body.path("filename").asText());
            assertEquals(format, body.path("format").asText());
            assertTrue(body.path("findings").toString().contains("EMAIL"), "format " + format);
        }
    }

    @Test
    void malformedJsonAndXmlAreRejectedWithoutEchoingInput() throws Exception {
        byte[] malformedJson = "{\"contact\":\"alex@example.test\"".getBytes(StandardCharsets.UTF_8);
        byte[] malformedXml = "<account><contact>alex@example.test</account>".getBytes(StandardCharsets.UTF_8);

        MockHttpServletResponse jsonResponse = scan("invalid.json", malformedJson);
        MockHttpServletResponse xmlResponse = scan("invalid.xml", malformedXml);

        assertError(jsonResponse, 400, "MALFORMED_STRUCTURED_TEXT");
        assertError(xmlResponse, 400, "MALFORMED_STRUCTURED_TEXT");
        assertFalse(jsonResponse.getContentAsString().contains("alex@example.test"));
        assertFalse(xmlResponse.getContentAsString().contains("alex@example.test"));
    }

    @Test
    void xmlDoctypeIsRejectedBeforeEntityExpansion() throws Exception {
        byte[] xml = "<!DOCTYPE account [<!ENTITY synthetic \"blocked\">]><account>&synthetic;</account>"
                .getBytes(StandardCharsets.UTF_8);

        MockHttpServletResponse response = scan("unsafe.xml", xml);

        assertError(response, 400, "MALFORMED_STRUCTURED_TEXT");
        assertFalse(response.getContentAsString().contains("blocked"));
    }

    @Test
    void yamlAndUnknownFormatsRemainUnsupported() throws Exception {
        assertError(scan("config.yaml", "contact: alex@example.test".getBytes(StandardCharsets.UTF_8)),
                415, "UNSUPPORTED_FILE_TYPE");
        assertError(scan("archive.pdf", "synthetic".getBytes(StandardCharsets.UTF_8)),
                415, "UNSUPPORTED_FILE_TYPE");
    }

    @Test
    void supportsDotEnvNameAndStrictUtf8BomAcrossFormats() throws Exception {
        MockHttpServletResponse env = scan(".env", "TOKEN=synthetic-value".getBytes(StandardCharsets.UTF_8));
        MockHttpServletResponse json = scan("config.json", withBom("{\"contact\":\"alex@example.test\"}".getBytes(StandardCharsets.UTF_8)));

        assertEquals(200, env.getStatus());
        assertEquals("env", objectMapper.readTree(env.getContentAsString()).path("format").asText());
        assertEquals(200, json.getStatus());
        JsonNode email = objectMapper.readTree(json.getContentAsString()).path("findings").get(0);
        assertEquals(12, email.path("span").path("start").asInt());
        assertEquals(29, email.path("span").path("end").asInt());
    }

    @Test
    void returnsOriginalUnicodeFilenameFromAsciiSafeEncodedHeader() throws Exception {
        MockHttpServletResponse response = mockMvc.perform(post("/api/scans")
                        .header("Host", "localhost")
                        .header("Origin", "http://localhost")
                        .header("X-File-Name", "r_sum_ __.txt")
                        .header("X-File-Name-Encoded", "r%C3%A9sum%C3%A9%20%F0%9F%98%80.txt")
                        .contentType(MediaType.APPLICATION_OCTET_STREAM)
                        .content("plain text".getBytes(StandardCharsets.UTF_8)))
                .andReturn().getResponse();

        assertEquals(200, response.getStatus());
        assertEquals("résumé 😀.txt", objectMapper.readTree(response.getContentAsString()).path("filename").asText());
    }

    @Test
    void rejectsMalformedEncodedFilenameWithoutEchoingIt() throws Exception {
        MockHttpServletResponse response = mockMvc.perform(post("/api/scans")
                        .header("Host", "localhost")
                        .header("Origin", "http://localhost")
                        .header("X-File-Name", "safe.txt")
                        .header("X-File-Name-Encoded", "%ZZ.txt")
                        .contentType(MediaType.APPLICATION_OCTET_STREAM)
                        .content("plain text".getBytes(StandardCharsets.UTF_8)))
                .andReturn().getResponse();

        assertError(response, 400, "INVALID_FILE_NAME");
        assertFalse(response.getContentAsString().contains("%ZZ"));

        MockHttpServletResponse malformedUtf8 = mockMvc.perform(post("/api/scans")
                        .header("Host", "localhost")
                        .header("Origin", "http://localhost")
                        .header("X-File-Name", "safe.txt")
                        .header("X-File-Name-Encoded", "%C3%28.txt")
                        .contentType(MediaType.APPLICATION_OCTET_STREAM)
                        .content("plain text".getBytes(StandardCharsets.UTF_8)))
                .andReturn().getResponse();
        assertError(malformedUtf8, 400, "INVALID_FILE_NAME");
    }

    @Test
    void binaryControlBytesAreRejectedForTextExtensions() throws Exception {
        assertError(scan("notes.md", new byte[]{'a', 0x07, 'b'}), 400, "BINARY_CONTENT");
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
    void wildcardContentTypeIsRejected() throws Exception {
        MockHttpServletResponse response = mockMvc.perform(post("/api/scans")
                        .header("Host", "localhost")
                        .header("Origin", "http://localhost")
                        .header("X-File-Name", "notes.txt")
                        .header("Content-Type", "application/*")
                        .content("synthetic".getBytes(StandardCharsets.UTF_8)))
                .andReturn()
                .getResponse();

        assertError(response, 415, "UNSUPPORTED_MEDIA_TYPE");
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

    @Test
    void spansUseUtf16OffsetsAndColumnsCountUnicodeCodePoints() throws Exception {
        String text = "Hi 😀 alice@example.test\nNext bob@example.test";

        MockHttpServletResponse response = scan("unicode.txt", text.getBytes(StandardCharsets.UTF_8));

        assertEquals(200, response.getStatus());
        JsonNode findings = objectMapper.readTree(response.getContentAsString()).path("findings");
        assertEquals(2, findings.size());
        assertEquals(6, findings.get(0).path("span").path("start").asInt());
        assertEquals(24, findings.get(0).path("span").path("end").asInt());
        assertEquals(1, findings.get(0).path("line").asInt());
        assertEquals(6, findings.get(0).path("column").asInt());
        assertEquals(2, findings.get(1).path("line").asInt());
        assertEquals(6, findings.get(1).path("column").asInt());
    }

    @Test
    void credentialAssignmentIsReportedAsAValueSpan() throws Exception {
        String text = "password=synthetic-pass-123";

        MockHttpServletResponse response = scan("credential.txt", text.getBytes(StandardCharsets.UTF_8));

        JsonNode finding = objectMapper.readTree(response.getContentAsString()).path("findings").get(0);
        assertEquals("CREDENTIAL", finding.path("type").asText());
        assertEquals(text.indexOf("synthetic-pass-123"), finding.path("span").path("start").asInt());
        assertEquals(text.length(), finding.path("span").path("end").asInt());
    }

    @Test
    void likelyApiTokenIsDetected() throws Exception {
        MockHttpServletResponse response = scan("token.txt",
                "token=ghp_0123456789abcdefghijklmnopqrst".getBytes(StandardCharsets.UTF_8));

        JsonNode findings = objectMapper.readTree(response.getContentAsString()).path("findings");
        assertTrue(findings.toString().contains("API_TOKEN"));
    }

    @Test
    void phoneLikeValueIsDetected() throws Exception {
        MockHttpServletResponse response = scan("phone.txt",
                "Call +1 (555) 010-2020".getBytes(StandardCharsets.UTF_8));

        JsonNode findings = objectMapper.readTree(response.getContentAsString()).path("findings");
        assertTrue(findings.toString().contains("PHONE"));
    }

    @Test
    void privateKeyFindingDoesNotReturnKeyMaterialInContext() throws Exception {
        String pem = "-----BEGIN PRIVATE KEY-----\nQUJDREVGR0hJSktMTU5PUA==\n-----END PRIVATE KEY-----";
        MockHttpServletResponse response = scan("key.txt", pem.getBytes(StandardCharsets.UTF_8));

        JsonNode finding = objectMapper.readTree(response.getContentAsString()).path("findings").get(0);
        assertEquals("PRIVATE_KEY", finding.path("type").asText());
        assertFalse(finding.path("context").asText().contains("QUJDREVGR0hJSktMTU5PUA=="));
    }

    @Test
    void filenameContainingAPathIsRejectedWithoutEchoingIt() throws Exception {
        String unsafeFilename = "..\\private.txt";
        MockHttpServletResponse response = scan(unsafeFilename, "synthetic".getBytes(StandardCharsets.UTF_8));

        assertError(response, 400, "INVALID_FILE_NAME");
        assertFalse(response.getContentAsString().contains(unsafeFilename));
    }

    @Test
    void excessiveFindingCountReturnsSafeError() throws Exception {
        String text = "alice@example.test ".repeat(1_001);

        assertError(scan("many.txt", text.getBytes(StandardCharsets.UTF_8)), 413, "TOO_MANY_FINDINGS");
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

    private static byte[] readFixture(String path) throws IOException {
        try (InputStream input = TxtScanContractTest.class.getClassLoader().getResourceAsStream(path)) {
            assertNotNull(input, "missing fixture " + path);
            return input.readAllBytes();
        }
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
