package com.warehouse.inventory.service;

import com.warehouse.inventory.dto.StockIssueRequest;
import com.warehouse.inventory.dto.StockIssueResponse;
import com.warehouse.inventory.entity.Item;
import com.warehouse.inventory.entity.MovementType;
import com.warehouse.inventory.entity.StockIssue;
import com.warehouse.inventory.entity.StockMovement;
import com.warehouse.inventory.entity.Warehouse;
import com.warehouse.inventory.exception.BadRequestException;
import com.warehouse.inventory.exception.DuplicateResourceException;
import com.warehouse.inventory.exception.InsufficientStockException;
import com.warehouse.inventory.exception.ResourceNotFoundException;
import com.warehouse.inventory.repository.ItemRepository;
import com.warehouse.inventory.repository.StockIssueRepository;
import com.warehouse.inventory.repository.StockMovementRepository;
import com.warehouse.inventory.repository.WarehouseRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;

@Service
public class StockIssueService {

    private static final DateTimeFormatter REF_DATE_FORMAT = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final StockIssueRepository stockIssueRepository;
    private final StockMovementRepository stockMovementRepository;
    private final ItemRepository itemRepository;
    private final WarehouseRepository warehouseRepository;
    private final StockCalculationService stockCalculationService;

    public StockIssueService(
            StockIssueRepository stockIssueRepository,
            StockMovementRepository stockMovementRepository,
            ItemRepository itemRepository,
            WarehouseRepository warehouseRepository,
            StockCalculationService stockCalculationService
    ) {
        this.stockIssueRepository = stockIssueRepository;
        this.stockMovementRepository = stockMovementRepository;
        this.itemRepository = itemRepository;
        this.warehouseRepository = warehouseRepository;
        this.stockCalculationService = stockCalculationService;
    }

    @Transactional(readOnly = true)
    public List<StockIssueResponse> getAll() {
        return stockIssueRepository.findAllWithDetails().stream()
                .map(i -> toResponse(i, null))
                .toList();
    }

    @Transactional(readOnly = true)
    public StockIssueResponse getById(Long id) {
        StockIssue issue = stockIssueRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Stock issue not found with id: " + id));
        long currentStock = stockCalculationService.getAvailableStock(
                issue.getItem().getItemId(),
                issue.getWarehouse().getWarehouseId()
        );
        return toResponse(issue, currentStock);
    }

    @Transactional
    public StockIssueResponse createIssue(StockIssueRequest request) {
        if (request.getQuantity() == null || request.getQuantity() <= 0) {
            throw new BadRequestException("Quantity must be greater than zero.");
        }

        // Acquire pessimistic write lock on the Item row to prevent concurrent issues from causing negative stock
        Item item = itemRepository.findByIdForUpdate(request.getItemId())
                .orElseThrow(() -> new ResourceNotFoundException("Item not found with id: " + request.getItemId()));

        Warehouse warehouse = warehouseRepository.findById(request.getWarehouseId())
                .orElseThrow(() -> new ResourceNotFoundException("Warehouse not found with id: " + request.getWarehouseId()));

        long availableStock = stockCalculationService.getAvailableStock(item.getItemId(), warehouse.getWarehouseId());
        if (request.getQuantity() > availableStock) {
            throw new InsufficientStockException("Insufficient stock. Available quantity: " + availableStock + ".");
        }

        String referenceNo = resolveReferenceNo(request.getReferenceNo(), request.getIssueDate());
        if (stockIssueRepository.existsByReferenceNoIgnoreCase(referenceNo)) {
            throw new DuplicateResourceException("Reference number '" + referenceNo + "' already exists for a stock issue.");
        }

        StockIssue issue = new StockIssue();
        issue.setItem(item);
        issue.setWarehouse(warehouse);
        issue.setQuantity(request.getQuantity());
        issue.setIssueDate(request.getIssueDate());
        issue.setIssuedTo(request.getIssuedTo().trim());
        issue.setReferenceNo(referenceNo);
        StockIssue savedIssue = stockIssueRepository.save(issue);

        StockMovement movement = new StockMovement();
        movement.setItem(item);
        movement.setWarehouse(warehouse);
        movement.setMovementType(MovementType.ISSUE);
        movement.setQuantity(request.getQuantity());
        movement.setMovementDate(request.getIssueDate());
        movement.setReferenceNo(referenceNo);
        stockMovementRepository.save(movement);

        long availableAfter = availableStock - request.getQuantity();
        return toResponse(savedIssue, availableAfter);
    }

    private String resolveReferenceNo(String rawRef, LocalDate date) {
        if (rawRef != null && !rawRef.trim().isEmpty()) {
            return rawRef.trim().toUpperCase();
        }
        String datePart = (date != null ? date : LocalDate.now()).format(REF_DATE_FORMAT);
        String candidate;
        do {
            String suffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
            candidate = "ISS-" + datePart + "-" + suffix;
        } while (stockIssueRepository.existsByReferenceNoIgnoreCase(candidate));
        return candidate;
    }

    private StockIssueResponse toResponse(StockIssue s, Long availableAfter) {
        StockIssueResponse dto = new StockIssueResponse();
        dto.setIssueId(s.getIssueId());
        dto.setItemId(s.getItem().getItemId());
        dto.setItemName(s.getItem().getItemName());
        dto.setUnit(s.getItem().getUnit());
        dto.setWarehouseId(s.getWarehouse().getWarehouseId());
        dto.setWarehouseName(s.getWarehouse().getWarehouseName());
        dto.setQuantity(s.getQuantity());
        dto.setIssueDate(s.getIssueDate());
        dto.setIssuedTo(s.getIssuedTo());
        dto.setReferenceNo(s.getReferenceNo());
        dto.setAvailableStockAfter(availableAfter);
        return dto;
    }
}
