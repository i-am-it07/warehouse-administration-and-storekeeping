package com.warehouse.inventory.service;

import com.warehouse.inventory.dto.CategoryDto;
import com.warehouse.inventory.entity.Category;
import com.warehouse.inventory.exception.DuplicateResourceException;
import com.warehouse.inventory.exception.ReferentialIntegrityException;
import com.warehouse.inventory.exception.ResourceNotFoundException;
import com.warehouse.inventory.repository.CategoryRepository;
import com.warehouse.inventory.repository.ItemRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final ItemRepository itemRepository;

    public CategoryService(CategoryRepository categoryRepository, ItemRepository itemRepository) {
        this.categoryRepository = categoryRepository;
        this.itemRepository = itemRepository;
    }

    @Transactional(readOnly = true)
    public List<CategoryDto> getAll() {
        return categoryRepository.findAllByOrderByCategoryNameAsc().stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public CategoryDto getById(Long id) {
        Category category = findEntity(id);
        return toDto(category);
    }

    @Transactional
    public CategoryDto create(CategoryDto dto) {
        String name = dto.getCategoryName().trim();
        if (categoryRepository.existsByCategoryNameIgnoreCase(name)) {
            throw new DuplicateResourceException("Category '" + name + "' already exists.");
        }
        Category category = new Category(name);
        return toDto(categoryRepository.save(category));
    }

    @Transactional
    public CategoryDto update(Long id, CategoryDto dto) {
        Category category = findEntity(id);
        String name = dto.getCategoryName().trim();
        if (categoryRepository.existsByCategoryNameIgnoreCaseAndCategoryIdNot(name, id)) {
            throw new DuplicateResourceException("Category '" + name + "' already exists.");
        }
        category.setCategoryName(name);
        return toDto(categoryRepository.save(category));
    }

    @Transactional
    public void delete(Long id) {
        Category category = findEntity(id);
        if (itemRepository.existsByCategoryCategoryId(id)) {
            throw new ReferentialIntegrityException("Cannot delete category '" + category.getCategoryName() + "' because it is referenced by existing items.");
        }
        categoryRepository.delete(category);
    }

    private Category findEntity(Long id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + id));
    }

    private CategoryDto toDto(Category category) {
        long count = itemRepository.countByCategoryCategoryId(category.getCategoryId());
        return new CategoryDto(category.getCategoryId(), category.getCategoryName(), count);
    }
}
