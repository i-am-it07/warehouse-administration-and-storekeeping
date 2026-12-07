package com.warehouse.inventory.service;

import com.warehouse.inventory.dto.StockMovementResponse;
import com.warehouse.inventory.entity.MovementType;
import com.warehouse.inventory.entity.StockMovement;
import com.warehouse.inventory.repository.StockMovementRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Locale;

@Service
public class StockMovementService {

    private final StockMovementRepository stockMovementRepository;

    public StockMovementService(StockMovementRepository stockMovementRepository) {
        this.stockMovementRepository = stockMovementRepository;
    }

    @Transactional(readOnly = true)
    public List<StockMovementResponse> getMovements(
            Long itemId,
            Long warehouseId,
            MovementType movementType,
            LocalDate startDate,
            LocalDate endDate,
            String search
    ) {
        String searchLower = search != null ? search.trim().toLowerCase(Locale.ROOT) : "";
        return stockMovementRepository.findFilteredMovements(itemId, warehouseId, movementType, startDate, endDate).stream()
                .filter(m -> searchLower.isEmpty()
                        || m.getReferenceNo().toLowerCase(Locale.ROOT).contains(searchLower)
                        || m.getItem().getItemName().toLowerCase(Locale.ROOT).contains(searchLower)
                        || m.getWarehouse().getWarehouseName().toLowerCase(Locale.ROOT).contains(searchLower))
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<StockMovementResponse> getRecentMovements(int limit) {
        int safeLimit = Math.max(1, Math.min(limit, 50));
        return stockMovementRepository.findRecentMovements(PageRequest.of(0, safeLimit)).stream()
                .map(this::toResponse)
                .toList();
    }

    private StockMovementResponse toResponse(StockMovement m) {
        StockMovementResponse dto = new StockMovementResponse();
        dto.setMovementId(m.getMovementId());
        dto.setItemId(m.getItem().getItemId());
        dto.setItemName(m.getItem().getItemName());
        dto.setCategoryName(m.getItem().getCategory() != null ? m.getItem().getCategory().getCategoryName() : null);
        dto.setUnit(m.getItem().getUnit());
        dto.setWarehouseId(m.getWarehouse().getWarehouseId());
        dto.setWarehouseName(m.getWarehouse().getWarehouseName());
        dto.setMovementType(m.getMovementType());
        dto.setQuantity(m.getQuantity());
        dto.setMovementDate(m.getMovementDate());
        dto.setReferenceNo(m.getReferenceNo());
        return dto;
    }
}
