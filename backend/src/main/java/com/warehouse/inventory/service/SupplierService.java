package com.warehouse.inventory.service;

import com.warehouse.inventory.dto.SupplierDto;
import com.warehouse.inventory.entity.Supplier;
import com.warehouse.inventory.exception.DuplicateResourceException;
import com.warehouse.inventory.exception.ReferentialIntegrityException;
import com.warehouse.inventory.exception.ResourceNotFoundException;
import com.warehouse.inventory.repository.StockReceiptRepository;
import com.warehouse.inventory.repository.SupplierRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class SupplierService {

    private final SupplierRepository supplierRepository;
    private final StockReceiptRepository stockReceiptRepository;

    public SupplierService(SupplierRepository supplierRepository, StockReceiptRepository stockReceiptRepository) {
        this.supplierRepository = supplierRepository;
        this.stockReceiptRepository = stockReceiptRepository;
    }

    @Transactional(readOnly = true)
    public List<SupplierDto> getAll() {
        return supplierRepository.findAllByOrderBySupplierNameAsc().stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public SupplierDto getById(Long id) {
        return toDto(findEntity(id));
    }

    @Transactional
    public SupplierDto create(SupplierDto dto) {
        String email = dto.getEmail().trim().toLowerCase();
        if (supplierRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("Supplier with email '" + email + "' already exists.");
        }
        Supplier supplier = new Supplier();
        supplier.setSupplierName(dto.getSupplierName().trim());
        supplier.setContactPerson(dto.getContactPerson().trim());
        supplier.setPhone(dto.getPhone().trim());
        supplier.setEmail(email);
        return toDto(supplierRepository.save(supplier));
    }

    @Transactional
    public SupplierDto update(Long id, SupplierDto dto) {
        Supplier supplier = findEntity(id);
        String email = dto.getEmail().trim().toLowerCase();
        if (supplierRepository.existsByEmailIgnoreCaseAndSupplierIdNot(email, id)) {
            throw new DuplicateResourceException("Supplier with email '" + email + "' already exists.");
        }
        supplier.setSupplierName(dto.getSupplierName().trim());
        supplier.setContactPerson(dto.getContactPerson().trim());
        supplier.setPhone(dto.getPhone().trim());
        supplier.setEmail(email);
        return toDto(supplierRepository.save(supplier));
    }

    @Transactional
    public void delete(Long id) {
        Supplier supplier = findEntity(id);
        if (stockReceiptRepository.existsBySupplierSupplierId(id)) {
            throw new ReferentialIntegrityException("Cannot delete supplier '" + supplier.getSupplierName() + "' because it is referenced by existing stock receipts.");
        }
        supplierRepository.delete(supplier);
    }

    private Supplier findEntity(Long id) {
        return supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found with id: " + id));
    }

    private SupplierDto toDto(Supplier supplier) {
        SupplierDto dto = new SupplierDto();
        dto.setSupplierId(supplier.getSupplierId());
        dto.setSupplierName(supplier.getSupplierName());
        dto.setContactPerson(supplier.getContactPerson());
        dto.setPhone(supplier.getPhone());
        dto.setEmail(supplier.getEmail());
        return dto;
    }
}
