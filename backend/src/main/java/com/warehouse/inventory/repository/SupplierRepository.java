package com.warehouse.inventory.repository;

import com.warehouse.inventory.entity.Supplier;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SupplierRepository extends JpaRepository<Supplier, Long> {
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCaseAndSupplierIdNot(String email, Long supplierId);
    List<Supplier> findAllByOrderBySupplierNameAsc();
}
