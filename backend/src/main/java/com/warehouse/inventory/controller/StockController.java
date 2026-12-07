package com.warehouse.inventory.controller;

import com.warehouse.inventory.dto.StockLevelResponse;
import com.warehouse.inventory.service.StockCalculationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/stock")
public class StockController {

    private final StockCalculationService stockCalculationService;

    public StockController(StockCalculationService stockCalculationService) {
        this.stockCalculationService = stockCalculationService;
    }

    @GetMapping
    public ResponseEntity<List<StockLevelResponse>> getStock(
            @RequestParam(required = false) Long itemId,
            @RequestParam(required = false) Long warehouseId,
            @RequestParam(required = false) String search
    ) {
        return ResponseEntity.ok(stockCalculationService.getStockLevels(itemId, warehouseId, search));
    }
}
