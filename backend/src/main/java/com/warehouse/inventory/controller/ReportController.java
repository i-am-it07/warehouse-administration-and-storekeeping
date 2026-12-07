package com.warehouse.inventory.controller;

import com.warehouse.inventory.dto.LowStockReportResponse;
import com.warehouse.inventory.dto.StockLevelResponse;
import com.warehouse.inventory.dto.StockMovementResponse;
import com.warehouse.inventory.entity.MovementType;
import com.warehouse.inventory.service.ReportService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/low-stock")
    public ResponseEntity<List<LowStockReportResponse>> getLowStockReport(
            @RequestParam(required = false) Long warehouseId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search
    ) {
        return ResponseEntity.ok(reportService.getLowStockReport(warehouseId, status, search));
    }

    @GetMapping("/stock-by-item")
    public ResponseEntity<List<StockLevelResponse>> getStockByItemReport(
            @RequestParam(required = false) Long itemId,
            @RequestParam(required = false) Long warehouseId,
            @RequestParam(required = false) String search
    ) {
        return ResponseEntity.ok(reportService.getStockByItemReport(itemId, warehouseId, search));
    }

    @GetMapping("/movements")
    public ResponseEntity<List<StockMovementResponse>> getMovementReport(
            @RequestParam(required = false) Long itemId,
            @RequestParam(required = false) Long warehouseId,
            @RequestParam(required = false) MovementType movementType,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) String search
    ) {
        return ResponseEntity.ok(reportService.getMovementReport(itemId, warehouseId, movementType, startDate, endDate, search));
    }
}
