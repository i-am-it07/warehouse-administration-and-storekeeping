package com.warehouse.inventory.service;

import com.warehouse.inventory.dto.StockReceiptRequest;
import com.warehouse.inventory.dto.StockReceiptResponse;
import com.warehouse.inventory.entity.Item;
import com.warehouse.inventory.entity.MovementType;
import com.warehouse.inventory.entity.StockMovement;
import com.warehouse.inventory.entity.StockReceipt;
import com.warehouse.inventory.entity.Supplier;
import com.warehouse.inventory.entity.Warehouse;
import com.warehouse.inventory.exception.BadRequestException;
import com.warehouse.inventory.exception.DuplicateResourceException;
import com.warehouse.inventory.exception.ResourceNotFoundException;
import com.warehouse.inventory.repository.ItemRepository;
import com.warehouse.inventory.repository.StockMovementRepository;
import com.warehouse.inventory.repository.StockReceiptRepository;
import com.warehouse.inventory.repository.SupplierRepository;
import com.warehouse.inventory.repository.WarehouseRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;

@Service
public class StockReceiptService {

    private static final DateTimeFormatter REF_DATE_FORMAT = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final StockReceiptRepository stockReceiptRepository;
    private final StockMovementRepository stockMovementRepository;
    private final ItemRepository itemRepository;
    private final WarehouseRepository warehouseRepository;
    private final SupplierRepository supplierRepository;
    private final StockCalculationService stockCalculationService;

    public StockReceiptService(
            StockReceiptRepository stockReceiptRepository,
            StockMovementRepository stockMovementRepository,
            ItemRepository itemRepository,
            WarehouseRepository warehouseRepository,
            SupplierRepository supplierRepository,
            StockCalculationService stockCalculationService
    ) {
        this.stockReceiptRepository = stockReceiptRepository;
        this.stockMovementRepository = stockMovementRepository;
        this.itemRepository = itemRepository;
        this.warehouseRepository = warehouseRepository;
        this.supplierRepository = supplierRepository;
        this.stockCalculationService = stockCalculationService;
    }

    @Transactional(readOnly = true)
    public List<StockReceiptResponse> getAll() {
        return stockReceiptRepository.findAllWithDetails().stream()
                .map(r -> toResponse(r, null))
                .toList();
    }

    @Transactional(readOnly = true)
    public StockReceiptResponse getById(Long id) {
        StockReceipt receipt = stockReceiptRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Stock receipt not found with id: " + id));
        long currentStock = stockCalculationService.getAvailableStock(
                receipt.getItem().getItemId(),
                receipt.getWarehouse().getWarehouseId()
        );
        return toResponse(receipt, currentStock);
    }

    @Transactional
    public StockReceiptResponse createReceipt(StockReceiptRequest request) {
        if (request.getQuantity() == null || request.getQuantity() <= 0) {
            throw new BadRequestException("Quantity must be greater than zero.");
        }

        Item item = itemRepository.findByIdForUpdate(request.getItemId())
                .orElseThrow(() -> new ResourceNotFoundException("Item not found with id: " + request.getItemId()));

        Warehouse warehouse = warehouseRepository.findById(request.getWarehouseId())
                .orElseThrow(() -> new ResourceNotFoundException("Warehouse not found with id: " + request.getWarehouseId()));

        Supplier supplier = supplierRepository.findById(request.getSupplierId())
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found with id: " + request.getSupplierId()));

        String referenceNo = resolveReferenceNo(request.getReferenceNo(), request.getReceiptDate());
        if (stockReceiptRepository.existsByReferenceNoIgnoreCase(referenceNo)) {
            throw new DuplicateResourceException("Reference number '" + referenceNo + "' already exists for a stock receipt.");
        }

        StockReceipt receipt = new StockReceipt();
        receipt.setItem(item);
        receipt.setWarehouse(warehouse);
        receipt.setSupplier(supplier);
        receipt.setQuantity(request.getQuantity());
        receipt.setUnitCost(request.getUnitCost());
        receipt.setReceiptDate(request.getReceiptDate());
        receipt.setReferenceNo(referenceNo);
        StockReceipt savedReceipt = stockReceiptRepository.save(receipt);

        StockMovement movement = new StockMovement();
        movement.setItem(item);
        movement.setWarehouse(warehouse);
        movement.setMovementType(MovementType.RECEIPT);
        movement.setQuantity(request.getQuantity());
        movement.setMovementDate(request.getReceiptDate());
        movement.setReferenceNo(referenceNo);
        stockMovementRepository.save(movement);

        long availableAfter = stockCalculationService.getAvailableStock(item.getItemId(), warehouse.getWarehouseId());
        return toResponse(savedReceipt, availableAfter);
    }

    private String resolveReferenceNo(String rawRef, LocalDate date) {
        if (rawRef != null && !rawRef.trim().isEmpty()) {
            return rawRef.trim().toUpperCase();
        }
        String datePart = (date != null ? date : LocalDate.now()).format(REF_DATE_FORMAT);
        String candidate;
        do {
            String suffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
            candidate = "RCPT-" + datePart + "-" + suffix;
        } while (stockReceiptRepository.existsByReferenceNoIgnoreCase(candidate));
        return candidate;
    }

    private StockReceiptResponse toResponse(StockReceipt r, Long availableAfter) {
        StockReceiptResponse dto = new StockReceiptResponse();
        dto.setReceiptId(r.getReceiptId());
        dto.setItemId(r.getItem().getItemId());
        dto.setItemName(r.getItem().getItemName());
        dto.setUnit(r.getItem().getUnit());
        dto.setWarehouseId(r.getWarehouse().getWarehouseId());
        dto.setWarehouseName(r.getWarehouse().getWarehouseName());
        dto.setSupplierId(r.getSupplier().getSupplierId());
        dto.setSupplierName(r.getSupplier().getSupplierName());
        dto.setQuantity(r.getQuantity());
        dto.setUnitCost(r.getUnitCost());
        dto.setReceiptDate(r.getReceiptDate());
        dto.setReferenceNo(r.getReferenceNo());
        dto.setAvailableStockAfter(availableAfter);
        return dto;
    }
}
