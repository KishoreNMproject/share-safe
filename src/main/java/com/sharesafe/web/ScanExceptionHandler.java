package com.sharesafe.web;

import com.sharesafe.scan.ScanInputException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class ScanExceptionHandler {
    @ExceptionHandler(ScanInputException.class)
    public ResponseEntity<ScanError> handleScanInput(ScanInputException exception) {
        return ResponseEntity.status(exception.status())
                .body(new ScanError(exception.code(), exception.getMessage()));
    }

    public record ScanError(String code, String message) {
    }
}
