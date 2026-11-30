package com.sharesafe.web;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class StatusController {

    @GetMapping("/api/status")
    public ApplicationStatus status() {
        return new ApplicationStatus("ShareSafe", "UP");
    }
}
