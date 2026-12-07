package com.warehouse.inventory.service;

import com.warehouse.inventory.dto.WarehouseDto;
import com.warehouse.inventory.entity.Warehouse;
import com.warehouse.inventory.exception.DuplicateResourceException;
import com.warehouse.inventory.exception.ReferentialIntegrityException;
import com.warehouse.inventory.exception.ResourceNotFoundException;
import com.warehouse.inventory.repository.StockAggregationProjection;
import com.warehouse.inventory.repository.StockIssueRepository;
import com.warehouse.inventory.repository.StockMovementRepository;
import com.warehouse.inventory.repository.StockReceiptRepository;
import com.warehouse.inventory.repository.WarehouseRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class WarehouseService {

    private final WarehouseRepository warehouseRepository;
    private final StockMovementRepository stockMovementRepository;
    private final StockReceiptRepository stockReceiptRepository;
    private final StockIssueRepository stockIssueRepository;

    public WarehouseService(
            WarehouseRepository warehouseRepository,
            StockMovementRepository stockMovementRepository,
            StockReceiptRepository stockReceiptRepository,
            StockIssueRepository stockIssueRepository
    ) {
        this.warehouseRepository = warehouseRepository;
        this.stockMovementRepository = stockMovementRepository;
        this.stockReceiptRepository = stockReceiptRepository;
        this.stockIssueRepository = stockIssueRepository;
    }

    @Transactional(readOnly = true)
    public List<WarehouseDto> getAll() {
        Map<Long, Long> stockByWarehouse = computeStockByWarehouse();
        return warehouseRepository.findAllByOrderByWarehouseNameAsc().stream()
                .map(w -> toDto(w, stockByWarehouse.getOrDefault(w.getWarehouseId(), 0L)))
                .toList();
    }

    @Transactional(readOnly = true)
    public WarehouseDto getById(Long id) {
        Warehouse warehouse = findEntity(id);
        long units = computeStockByWarehouse().getOrDefault(id, 0L);
        return toDto(warehouse, units);
    }

    @Transactional
    public WarehouseDto create(WarehouseDto dto) {
        String name = dto.getWarehouseName().trim();
        if (warehouseRepository.existsByWarehouseNameIgnoreCase(name)) {
            throw new DuplicateResourceException("Warehouse '" + name + "' already exists.");
        }
        Warehouse warehouse = new Warehouse();
        warehouse.setWarehouseName(name);
        warehouse.setLocation(dto.getLocation().trim());
        warehouse.setCapacity(dto.getCapacity());
        return toDto(warehouseRepository.save(warehouse), 0L);
    }

    @Transactional
    public WarehouseDto update(Long id, WarehouseDto dto) {
        Warehouse warehouse = findEntity(id);
        String name = dto.getWarehouseName().trim();
        if (warehouseRepository.existsByWarehouseNameIgnoreCaseAndWarehouseIdNot(name, id)) {
            throw new DuplicateResourceException("Warehouse '" + name + "' already exists.");
        }
        warehouse.setWarehouseName(name);
        warehouse.setLocation(dto.getLocation().trim());
        warehouse.setCapacity(dto.getCapacity());
        long units = computeStockByWarehouse().getOrDefault(id, 0L);
        return toDto(warehouseRepository.save(warehouse), units);
    }

    @Transactional
    public void delete(Long id) {
        Warehouse warehouse = findEntity(id);
        if (stockReceiptRepository.existsByWarehouseWarehouseId(id)
                || stockIssueRepository.existsByWarehouseWarehouseId(id)
                || stockMovementRepository.existsByWarehouseWarehouseId(id)) {
            throw new ReferentialIntegrityException("Cannot delete warehouse '" + warehouse.getWarehouseName() + "' because it has existing stock movements or transactions.");
        }
        warehouseRepository.delete(warehouse);
    }

    private Warehouse findEntity(Long id) {
        return warehouseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Warehouse not found with id: " + id));
    }

    private Map<Long, Long> computeStockByWarehouse() {
        Map<Long, Long> totals = new HashMap<>();
        for (StockAggregationProjection row : stockMovementRepository.aggregateStockByItemAndWarehouse()) {
            long available = row.getTotalReceipts() - row.getTotalIssues();
            totals.merge(row.getWarehouseId(), available, Long::sum);
        }
        return totals;
    }

    private WarehouseDto toDto(Warehouse warehouse, long currentUnits) {
        WarehouseDto dto = new WarehouseDto();
        dto.setWarehouseId(warehouse.getWarehouseId());
        dto.setWarehouseName(warehouse.getWarehouseName());
        dto.setLocation(warehouse.getLocation());
        dto.setCapacity(warehouse.getCapacity());
        dto.setCurrentStockUnits(currentUnits);
        return dto;
    }
}
