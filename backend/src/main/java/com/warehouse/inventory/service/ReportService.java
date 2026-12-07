package com.warehouse.inventory.service;

import com.warehouse.inventory.dto.LowStockReportResponse;
import com.warehouse.inventory.dto.StockLevelResponse;
import com.warehouse.inventory.dto.StockMovementResponse;
import com.warehouse.inventory.entity.MovementType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class ReportService {

    private final StockCalculationService stockCalculationService;
    private final StockMovementService stockMovementService;

    public ReportService(StockCalculationService stockCalculationService, StockMovementService stockMovementService) {
        this.stockCalculationService = stockCalculationService;
        this.stockMovementService = stockMovementService;
    }

    @Transactional(readOnly = true)
    public List<StockLevelResponse> getStockByItemReport(Long itemId, Long warehouseId, String search) {
        return stockCalculationService.getStockLevels(itemId, warehouseId, search);
    }

    @Transactional(readOnly = true)
    public List<StockMovementResponse> getMovementReport(
            Long itemId,
            Long warehouseId,
            MovementType movementType,
            LocalDate startDate,
            LocalDate endDate,
            String search
    ) {
        return stockMovementService.getMovements(itemId, warehouseId, movementType, startDate, endDate, search);
    }

    @Transactional(readOnly = true)
    public List<LowStockReportResponse> getLowStockReport(Long warehouseId, String status, String search) {
        return stockCalculationService.getLowStockItems(warehouseId, status, search);
    }
}
