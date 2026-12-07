package com.warehouse.inventory.service;

import com.warehouse.inventory.dto.DashboardSummaryResponse;
import com.warehouse.inventory.dto.LowStockReportResponse;
import com.warehouse.inventory.dto.StockLevelResponse;
import com.warehouse.inventory.dto.StockMovementResponse;
import com.warehouse.inventory.entity.Item;
import com.warehouse.inventory.repository.ItemRepository;
import com.warehouse.inventory.repository.StockIssueRepository;
import com.warehouse.inventory.repository.StockMovementRepository;
import com.warehouse.inventory.repository.StockReceiptRepository;
import com.warehouse.inventory.repository.SupplierRepository;
import com.warehouse.inventory.repository.WarehouseRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class DashboardService {

    private final ItemRepository itemRepository;
    private final WarehouseRepository warehouseRepository;
    private final SupplierRepository supplierRepository;
    private final StockMovementRepository stockMovementRepository;
    private final StockReceiptRepository stockReceiptRepository;
    private final StockIssueRepository stockIssueRepository;
    private final StockCalculationService stockCalculationService;
    private final StockMovementService stockMovementService;

    public DashboardService(
            ItemRepository itemRepository,
            WarehouseRepository warehouseRepository,
            SupplierRepository supplierRepository,
            StockMovementRepository stockMovementRepository,
            StockReceiptRepository stockReceiptRepository,
            StockIssueRepository stockIssueRepository,
            StockCalculationService stockCalculationService,
            StockMovementService stockMovementService
    ) {
        this.itemRepository = itemRepository;
        this.warehouseRepository = warehouseRepository;
        this.supplierRepository = supplierRepository;
        this.stockMovementRepository = stockMovementRepository;
        this.stockReceiptRepository = stockReceiptRepository;
        this.stockIssueRepository = stockIssueRepository;
        this.stockCalculationService = stockCalculationService;
        this.stockMovementService = stockMovementService;
    }

    @Transactional(readOnly = true)
    public DashboardSummaryResponse getSummary() {
        List<Item> allItems = itemRepository.findAll();
        List<StockLevelResponse> stockLevels = stockCalculationService.getStockLevels(null, null, null);
        List<LowStockReportResponse> lowStockItems = stockCalculationService.getLowStockItems(null, null, null);

        long totalStockUnits = 0L;
        BigDecimal totalStockValue = BigDecimal.ZERO;
        Map<Long, Long> itemTotals = new HashMap<>();

        for (StockLevelResponse level : stockLevels) {
            totalStockUnits += level.getAvailableStock();
            totalStockValue = totalStockValue.add(level.getStockValue());
            itemTotals.merge(level.getItemId(), level.getAvailableStock(), Long::sum);
        }

        long inStockCount = 0L;
        long lowBreakdownCount = 0L;
        long outOfStockCount = 0L;

        for (Item item : allItems) {
            long totalForItem = itemTotals.getOrDefault(item.getItemId(), 0L);
            if (totalForItem <= 0) {
                outOfStockCount++;
            } else if (totalForItem < item.getReorderLevel()) {
                lowBreakdownCount++;
            } else {
                inStockCount++;
            }
        }

        DashboardSummaryResponse summary = new DashboardSummaryResponse();
        summary.setTotalItems(allItems.size());
        summary.setTotalWarehouses(warehouseRepository.count());
        summary.setTotalSuppliers(supplierRepository.count());
        summary.setTotalStockUnits(totalStockUnits);
        summary.setTotalStockValue(totalStockValue);
        summary.setLowStockCount(lowStockItems.size());
        summary.setRecentMovementsCount(stockMovementRepository.count());
        summary.setRecentReceiptsCount(stockReceiptRepository.count());
        summary.setRecentIssuesCount(stockIssueRepository.count());
        summary.setInStockCount(inStockCount);
        summary.setLowStockBreakdownCount(lowBreakdownCount);
        summary.setOutOfStockCount(outOfStockCount);
        return summary;
    }

    @Transactional(readOnly = true)
    public List<StockMovementResponse> getRecentMovements(int limit) {
        return stockMovementService.getRecentMovements(limit);
    }

    @Transactional(readOnly = true)
    public List<LowStockReportResponse> getLowStockAlerts() {
        return stockCalculationService.getLowStockItems(null, null, null);
    }
}
