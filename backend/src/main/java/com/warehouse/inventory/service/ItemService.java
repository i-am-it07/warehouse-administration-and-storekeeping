package com.warehouse.inventory.service;

import com.warehouse.inventory.dto.ItemDto;
import com.warehouse.inventory.entity.Category;
import com.warehouse.inventory.entity.Item;
import com.warehouse.inventory.exception.DuplicateResourceException;
import com.warehouse.inventory.exception.ReferentialIntegrityException;
import com.warehouse.inventory.exception.ResourceNotFoundException;
import com.warehouse.inventory.repository.CategoryRepository;
import com.warehouse.inventory.repository.ItemRepository;
import com.warehouse.inventory.repository.StockAggregationProjection;
import com.warehouse.inventory.repository.StockIssueRepository;
import com.warehouse.inventory.repository.StockMovementRepository;
import com.warehouse.inventory.repository.StockReceiptRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class ItemService {

    private final ItemRepository itemRepository;
    private final CategoryRepository categoryRepository;
    private final StockMovementRepository stockMovementRepository;
    private final StockReceiptRepository stockReceiptRepository;
    private final StockIssueRepository stockIssueRepository;

    public ItemService(
            ItemRepository itemRepository,
            CategoryRepository categoryRepository,
            StockMovementRepository stockMovementRepository,
            StockReceiptRepository stockReceiptRepository,
            StockIssueRepository stockIssueRepository
    ) {
        this.itemRepository = itemRepository;
        this.categoryRepository = categoryRepository;
        this.stockMovementRepository = stockMovementRepository;
        this.stockReceiptRepository = stockReceiptRepository;
        this.stockIssueRepository = stockIssueRepository;
    }

    @Transactional(readOnly = true)
    public List<ItemDto> getAll(String search, Long categoryId) {
        Map<Long, Long> stockByItem = computeTotalStockByItem();
        String searchLower = search != null ? search.trim().toLowerCase(Locale.ROOT) : "";

        return itemRepository.findAllWithCategory().stream()
                .filter(item -> categoryId == null || item.getCategory().getCategoryId().equals(categoryId))
                .filter(item -> searchLower.isEmpty()
                        || item.getItemName().toLowerCase(Locale.ROOT).contains(searchLower)
                        || item.getCategory().getCategoryName().toLowerCase(Locale.ROOT).contains(searchLower)
                        || item.getUnit().toLowerCase(Locale.ROOT).contains(searchLower))
                .map(item -> toDto(item, stockByItem.getOrDefault(item.getItemId(), 0L)))
                .toList();
    }

    @Transactional(readOnly = true)
    public ItemDto getById(Long id) {
        Item item = itemRepository.findByIdWithCategory(id)
                .orElseThrow(() -> new ResourceNotFoundException("Item not found with id: " + id));
        long totalStock = computeTotalStockByItem().getOrDefault(id, 0L);
        return toDto(item, totalStock);
    }

    @Transactional
    public ItemDto create(ItemDto dto) {
        String name = dto.getItemName().trim();
        if (itemRepository.existsByItemNameIgnoreCase(name)) {
            throw new DuplicateResourceException("Item '" + name + "' already exists.");
        }
        Category category = categoryRepository.findById(dto.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + dto.getCategoryId()));

        Item item = new Item();
        item.setItemName(name);
        item.setCategory(category);
        item.setUnit(dto.getUnit().trim());
        item.setReorderLevel(dto.getReorderLevel());
        item.setUnitPrice(dto.getUnitPrice());

        Item saved = itemRepository.save(item);
        return toDto(saved, 0L);
    }

    @Transactional
    public ItemDto update(Long id, ItemDto dto) {
        Item item = itemRepository.findByIdWithCategory(id)
                .orElseThrow(() -> new ResourceNotFoundException("Item not found with id: " + id));
        String name = dto.getItemName().trim();
        if (itemRepository.existsByItemNameIgnoreCaseAndItemIdNot(name, id)) {
            throw new DuplicateResourceException("Item '" + name + "' already exists.");
        }
        Category category = categoryRepository.findById(dto.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + dto.getCategoryId()));

        item.setItemName(name);
        item.setCategory(category);
        item.setUnit(dto.getUnit().trim());
        item.setReorderLevel(dto.getReorderLevel());
        item.setUnitPrice(dto.getUnitPrice());

        Item saved = itemRepository.save(item);
        long totalStock = computeTotalStockByItem().getOrDefault(id, 0L);
        return toDto(saved, totalStock);
    }

    @Transactional
    public void delete(Long id) {
        Item item = itemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Item not found with id: " + id));
        if (stockReceiptRepository.existsByItemItemId(id)
                || stockIssueRepository.existsByItemItemId(id)
                || stockMovementRepository.existsByItemItemId(id)) {
            throw new ReferentialIntegrityException("Cannot delete item '" + item.getItemName() + "' because it has existing stock movements or transactions.");
        }
        itemRepository.delete(item);
    }

    private Map<Long, Long> computeTotalStockByItem() {
        Map<Long, Long> totals = new HashMap<>();
        for (StockAggregationProjection row : stockMovementRepository.aggregateStockByItemAndWarehouse()) {
            long available = row.getTotalReceipts() - row.getTotalIssues();
            totals.merge(row.getItemId(), available, Long::sum);
        }
        return totals;
    }

    private ItemDto toDto(Item item, long totalStock) {
        ItemDto dto = new ItemDto();
        dto.setItemId(item.getItemId());
        dto.setItemName(item.getItemName());
        dto.setCategoryId(item.getCategory().getCategoryId());
        dto.setCategoryName(item.getCategory().getCategoryName());
        dto.setUnit(item.getUnit());
        dto.setReorderLevel(item.getReorderLevel());
        dto.setUnitPrice(item.getUnitPrice());
        dto.setTotalAvailableStock(totalStock);
        return dto;
    }
}
