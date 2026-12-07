package com.warehouse.inventory.controller;

import com.warehouse.inventory.dto.StockReceiptRequest;
import com.warehouse.inventory.dto.StockReceiptResponse;
import com.warehouse.inventory.service.StockReceiptService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/stock-receipts")
public class StockReceiptController {

    private final StockReceiptService stockReceiptService;

    public StockReceiptController(StockReceiptService stockReceiptService) {
        this.stockReceiptService = stockReceiptService;
    }

    @GetMapping
    public ResponseEntity<List<StockReceiptResponse>> getAll() {
        return ResponseEntity.ok(stockReceiptService.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<StockReceiptResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(stockReceiptService.getById(id));
    }

    @PostMapping
    public ResponseEntity<StockReceiptResponse> create(@Valid @RequestBody StockReceiptRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(stockReceiptService.createReceipt(request));
    }
}
