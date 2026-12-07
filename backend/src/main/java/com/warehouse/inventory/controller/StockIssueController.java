package com.warehouse.inventory.controller;

import com.warehouse.inventory.dto.StockIssueRequest;
import com.warehouse.inventory.dto.StockIssueResponse;
import com.warehouse.inventory.service.StockIssueService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/stock-issues")
public class StockIssueController {

    private final StockIssueService stockIssueService;

    public StockIssueController(StockIssueService stockIssueService) {
        this.stockIssueService = stockIssueService;
    }

    @GetMapping
    public ResponseEntity<List<StockIssueResponse>> getAll() {
        return ResponseEntity.ok(stockIssueService.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<StockIssueResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(stockIssueService.getById(id));
    }

    @PostMapping
    public ResponseEntity<StockIssueResponse> create(@Valid @RequestBody StockIssueRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(stockIssueService.createIssue(request));
    }
}
