package com.warehouse.inventory.service;

import com.warehouse.inventory.dto.LowStockReportResponse;
import com.warehouse.inventory.dto.StockLevelResponse;
import com.warehouse.inventory.entity.Item;
import com.warehouse.inventory.entity.Warehouse;
import com.warehouse.inventory.exception.ResourceNotFoundException;
import com.warehouse.inventory.repository.ItemRepository;
import com.warehouse.inventory.repository.StockAggregationProjection;
import com.warehouse.inventory.repository.StockMovementRepository;
import com.warehouse.inventory.repository.WarehouseRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;

@Service
public class StockCalculationService {

    private final StockMovementRepository stockMovementRepository;
    private final ItemRepository itemRepository;
    private final WarehouseRepository warehouseRepository;

    public StockCalculationService(
            StockMovementRepository stockMovementRepository,
            ItemRepository itemRepository,
            WarehouseRepository warehouseRepository
    ) {
        this.stockMovementRepository = stockMovementRepository;
        this.itemRepository = itemRepository;
        this.warehouseRepository = warehouseRepository;
    }

    @Transactional(readOnly = true)
    public long getAvailableStock(Long itemId, Long warehouseId) {
        Long available = stockMovementRepository.calculateAvailableStock(itemId, warehouseId);
        return available != null ? available : 0L;
    }

    @Transactional(readOnly = true)
    public List<StockLevelResponse> getStockLevels(Long itemId, Long warehouseId, String search) {
        if (itemId != null && warehouseId != null) {
            Item item = itemRepository.findByIdWithCategory(itemId)
                    .orElseThrow(() -> new ResourceNotFoundException("Item not found with id: " + itemId));
            Warehouse warehouse = warehouseRepository.findById(warehouseId)
                    .orElseThrow(() -> new ResourceNotFoundException("Warehouse not found with id: " + warehouseId));

            List<StockAggregationProjection> match = stockMovementRepository.aggregateStockByItemAndWarehouse().stream()
                    .filter(p -> p.getItemId().equals(itemId) && p.getWarehouseId().equals(warehouseId))
                    .toList();

            if (!match.isEmpty()) {
                return match.stream().map(this::toStockLevelResponse).toList();
            }

            StockLevelResponse zeroResponse = new StockLevelResponse();
            zeroResponse.setItemId(item.getItemId());
            zeroResponse.setItemName(item.getItemName());
            zeroResponse.setCategoryName(item.getCategory().getCategoryName());
            zeroResponse.setUnit(item.getUnit());
            zeroResponse.setReorderLevel(item.getReorderLevel());
            zeroResponse.setUnitPrice(item.getUnitPrice());
            zeroResponse.setWarehouseId(warehouse.getWarehouseId());
            zeroResponse.setWarehouseName(warehouse.getWarehouseName());
            zeroResponse.setTotalReceipts(0L);
            zeroResponse.setTotalIssues(0L);
            zeroResponse.setAvailableStock(0L);
            zeroResponse.setStockValue(BigDecimal.ZERO);
            zeroResponse.setStatus(resolveStockStatus(0L, item.getReorderLevel()));
            return List.of(zeroResponse);
        }

        String searchLower = search != null ? search.trim().toLowerCase(Locale.ROOT) : "";
        return stockMovementRepository.aggregateStockByItemAndWarehouse().stream()
                .filter(p -> itemId == null || p.getItemId().equals(itemId))
                .filter(p -> warehouseId == null || p.getWarehouseId().equals(warehouseId))
                .filter(p -> searchLower.isEmpty()
                        || p.getItemName().toLowerCase(Locale.ROOT).contains(searchLower)
                        || p.getWarehouseName().toLowerCase(Locale.ROOT).contains(searchLower)
                        || p.getCategoryName().toLowerCase(Locale.ROOT).contains(searchLower))
                .map(this::toStockLevelResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<LowStockReportResponse> getLowStockItems(Long warehouseId, String statusFilter, String search) {
        String searchLower = search != null ? search.trim().toLowerCase(Locale.ROOT) : "";
        String statusUpper = statusFilter != null ? statusFilter.trim().toUpperCase(Locale.ROOT) : "";

        return stockMovementRepository.aggregateStockByItemAndWarehouse().stream()
                .filter(p -> warehouseId == null || p.getWarehouseId().equals(warehouseId))
                .map(p -> {
                    long available = p.getTotalReceipts() - p.getTotalIssues();
                    if (available >= p.getReorderLevel()) {
                        return null;
                    }
                    LowStockReportResponse resp = new LowStockReportResponse();
                    resp.setItemId(p.getItemId());
                    resp.setItemName(p.getItemName());
                    resp.setWarehouseId(p.getWarehouseId());
                    resp.setWarehouseName(p.getWarehouseName());
                    resp.setUnit(p.getUnit());
                    resp.setAvailableQuantity(available);
                    resp.setReorderLevel(p.getReorderLevel());
                    resp.setStatus(resolveLowStockSeverity(available, p.getReorderLevel()));
                    return resp;
                })
                .filter(r -> r != null)
                .filter(r -> statusUpper.isEmpty() || r.getStatus().equalsIgnoreCase(statusUpper))
                .filter(r -> searchLower.isEmpty()
                        || r.getItemName().toLowerCase(Locale.ROOT).contains(searchLower)
                        || r.getWarehouseName().toLowerCase(Locale.ROOT).contains(searchLower))
                .toList();
    }

    public String resolveStockStatus(long available, int reorderLevel) {
        if (available <= 0) {
            return "OUT_OF_STOCK";
        }
        if (available < reorderLevel) {
            return resolveLowStockSeverity(available, reorderLevel);
        }
        return "IN_STOCK";
    }

    public String resolveLowStockSeverity(long available, int reorderLevel) {
        if (available <= 0 || available * 2 <= reorderLevel) {
            return "CRITICAL";
        }
        return "LOW";
    }

    private StockLevelResponse toStockLevelResponse(StockAggregationProjection p) {
        long totalReceipts = p.getTotalReceipts() != null ? p.getTotalReceipts() : 0L;
        long totalIssues = p.getTotalIssues() != null ? p.getTotalIssues() : 0L;
        long available = totalReceipts - totalIssues;
        BigDecimal stockValue = p.getUnitPrice().multiply(BigDecimal.valueOf(available));

        StockLevelResponse dto = new StockLevelResponse();
        dto.setItemId(p.getItemId());
        dto.setItemName(p.getItemName());
        dto.setCategoryName(p.getCategoryName());
        dto.setUnit(p.getUnit());
        dto.setReorderLevel(p.getReorderLevel());
        dto.setUnitPrice(p.getUnitPrice());
        dto.setWarehouseId(p.getWarehouseId());
        dto.setWarehouseName(p.getWarehouseName());
        dto.setTotalReceipts(totalReceipts);
        dto.setTotalIssues(totalIssues);
        dto.setAvailableStock(available);
        dto.setStockValue(stockValue);
        dto.setStatus(resolveStockStatus(available, p.getReorderLevel()));
        return dto;
    }
}
