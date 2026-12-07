package com.warehouse.inventory.service;

import com.warehouse.inventory.dto.CategoryDto;
import com.warehouse.inventory.dto.StockIssueRequest;
import com.warehouse.inventory.dto.StockIssueResponse;
import com.warehouse.inventory.dto.StockReceiptRequest;
import com.warehouse.inventory.dto.StockReceiptResponse;
import com.warehouse.inventory.entity.*;
import com.warehouse.inventory.exception.DuplicateResourceException;
import com.warehouse.inventory.exception.InsufficientStockException;
import com.warehouse.inventory.exception.ReferentialIntegrityException;
import com.warehouse.inventory.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class StockServicesTest {

    @Mock private StockReceiptRepository stockReceiptRepository;
    @Mock private StockIssueRepository stockIssueRepository;
    @Mock private StockMovementRepository stockMovementRepository;
    @Mock private ItemRepository itemRepository;
    @Mock private WarehouseRepository warehouseRepository;
    @Mock private SupplierRepository supplierRepository;
    @Mock private CategoryRepository categoryRepository;

    private StockCalculationService stockCalculationService;
    private StockReceiptService stockReceiptService;
    private StockIssueService stockIssueService;
    private CategoryService categoryService;

    private Item sampleItem;
    private Warehouse sampleWarehouse;
    private Supplier sampleSupplier;

    @BeforeEach
    void setUp() {
        stockCalculationService = new StockCalculationService(stockMovementRepository, itemRepository, warehouseRepository);
        stockReceiptService = new StockReceiptService(
                stockReceiptRepository, stockMovementRepository, itemRepository, warehouseRepository, supplierRepository, stockCalculationService
        );
        stockIssueService = new StockIssueService(
                stockIssueRepository, stockMovementRepository, itemRepository, warehouseRepository, stockCalculationService
        );
        categoryService = new CategoryService(categoryRepository, itemRepository);

        Category cat = new Category("Fasteners");
        cat.setCategoryId(1L);

        sampleItem = new Item();
        sampleItem.setItemId(10L);
        sampleItem.setItemName("Hex Bolts M10");
        sampleItem.setCategory(cat);
        sampleItem.setUnit("Boxes");
        sampleItem.setReorderLevel(20);
        sampleItem.setUnitPrice(new BigDecimal("18.50"));

        sampleWarehouse = new Warehouse();
        sampleWarehouse.setWarehouseId(5L);
        sampleWarehouse.setWarehouseName("Main Warehouse");
        sampleWarehouse.setLocation("Sector 1");
        sampleWarehouse.setCapacity(5000);

        sampleSupplier = new Supplier();
        sampleSupplier.setSupplierId(3L);
        sampleSupplier.setSupplierName("Apex Supplies");
        sampleSupplier.setContactPerson("Rajesh");
        sampleSupplier.setPhone("+91-9820112233");
        sampleSupplier.setEmail("sales@apex.com");
    }

    @Test
    void createReceipt_savesReceiptAndCorrespondingMovement() {
        StockReceiptRequest req = new StockReceiptRequest();
        req.setItemId(10L);
        req.setWarehouseId(5L);
        req.setSupplierId(3L);
        req.setQuantity(50);
        req.setUnitCost(new BigDecimal("17.00"));
        req.setReceiptDate(LocalDate.of(2026, 11, 25));
        req.setReferenceNo("RCPT-TEST-001");

        when(itemRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(sampleItem));
        when(warehouseRepository.findById(5L)).thenReturn(Optional.of(sampleWarehouse));
        when(supplierRepository.findById(3L)).thenReturn(Optional.of(sampleSupplier));
        when(stockReceiptRepository.existsByReferenceNoIgnoreCase("RCPT-TEST-001")).thenReturn(false);
        when(stockReceiptRepository.save(any(StockReceipt.class))).thenAnswer(inv -> {
            StockReceipt r = inv.getArgument(0);
            r.setReceiptId(100L);
            return r;
        });
        when(stockMovementRepository.calculateAvailableStock(10L, 5L)).thenReturn(50L);

        StockReceiptResponse response = stockReceiptService.createReceipt(req);

        assertEquals(100L, response.getReceiptId());
        assertEquals(50L, response.getAvailableStockAfter());
        assertEquals("RCPT-TEST-001", response.getReferenceNo());

        ArgumentCaptor<StockMovement> movementCaptor = ArgumentCaptor.forClass(StockMovement.class);
        verify(stockMovementRepository).save(movementCaptor.capture());
        StockMovement savedMovement = movementCaptor.getValue();
        assertEquals(MovementType.RECEIPT, savedMovement.getMovementType());
        assertEquals(50, savedMovement.getQuantity());
        assertEquals("RCPT-TEST-001", savedMovement.getReferenceNo());
    }

    @Test
    void createIssue_sufficientStock_savesIssueAndMovement() {
        StockIssueRequest req = new StockIssueRequest();
        req.setItemId(10L);
        req.setWarehouseId(5L);
        req.setQuantity(15);
        req.setIssueDate(LocalDate.of(2026, 11, 26));
        req.setIssuedTo("Assembly Line A");
        req.setReferenceNo("ISS-TEST-001");

        when(itemRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(sampleItem));
        when(warehouseRepository.findById(5L)).thenReturn(Optional.of(sampleWarehouse));
        when(stockMovementRepository.calculateAvailableStock(10L, 5L)).thenReturn(50L);
        when(stockIssueRepository.existsByReferenceNoIgnoreCase("ISS-TEST-001")).thenReturn(false);
        when(stockIssueRepository.save(any(StockIssue.class))).thenAnswer(inv -> {
            StockIssue s = inv.getArgument(0);
            s.setIssueId(200L);
            return s;
        });

        StockIssueResponse response = stockIssueService.createIssue(req);

        assertEquals(200L, response.getIssueId());
        assertEquals(35L, response.getAvailableStockAfter());

        ArgumentCaptor<StockMovement> movementCaptor = ArgumentCaptor.forClass(StockMovement.class);
        verify(stockMovementRepository).save(movementCaptor.capture());
        assertEquals(MovementType.ISSUE, movementCaptor.getValue().getMovementType());
        assertEquals(15, movementCaptor.getValue().getQuantity());
    }

    @Test
    void createIssue_insufficientStock_rejectsWithExactMessageAndSavesNothing() {
        StockIssueRequest req = new StockIssueRequest();
        req.setItemId(10L);
        req.setWarehouseId(5L);
        req.setQuantity(25);
        req.setIssueDate(LocalDate.of(2026, 11, 26));
        req.setIssuedTo("Assembly Line A");

        when(itemRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(sampleItem));
        when(warehouseRepository.findById(5L)).thenReturn(Optional.of(sampleWarehouse));
        when(stockMovementRepository.calculateAvailableStock(10L, 5L)).thenReturn(20L);

        InsufficientStockException ex = assertThrows(
                InsufficientStockException.class,
                () -> stockIssueService.createIssue(req)
        );
        assertEquals("Insufficient stock. Available quantity: 20.", ex.getMessage());

        verify(stockIssueRepository, never()).save(any());
        verify(stockMovementRepository, never()).save(any());
    }

    @Test
    void deleteCategory_referencedByItems_throwsReferentialIntegrityException() {
        Category cat = new Category("Fasteners");
        cat.setCategoryId(1L);
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(cat));
        when(itemRepository.existsByCategoryCategoryId(1L)).thenReturn(true);

        assertThrows(ReferentialIntegrityException.class, () -> categoryService.delete(1L));
        verify(categoryRepository, never()).delete(any());
    }

    @Test
    void createCategory_duplicateName_throwsDuplicateResourceException() {
        CategoryDto dto = new CategoryDto();
        dto.setCategoryName("Fasteners");
        when(categoryRepository.existsByCategoryNameIgnoreCase("Fasteners")).thenReturn(true);

        assertThrows(DuplicateResourceException.class, () -> categoryService.create(dto));
        verify(categoryRepository, never()).save(any());
    }
}
