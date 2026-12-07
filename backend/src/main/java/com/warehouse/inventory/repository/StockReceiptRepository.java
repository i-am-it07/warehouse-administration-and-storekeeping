package com.warehouse.inventory.repository;

import com.warehouse.inventory.entity.StockReceipt;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface StockReceiptRepository extends JpaRepository<StockReceipt, Long> {
    boolean existsByReferenceNoIgnoreCase(String referenceNo);
    boolean existsByItemItemId(Long itemId);
    boolean existsByWarehouseWarehouseId(Long warehouseId);
    boolean existsBySupplierSupplierId(Long supplierId);

    @Query("SELECT r FROM StockReceipt r JOIN FETCH r.item JOIN FETCH r.warehouse JOIN FETCH r.supplier ORDER BY r.receiptDate DESC, r.receiptId DESC")
    List<StockReceipt> findAllWithDetails();

    @Query("SELECT r FROM StockReceipt r JOIN FETCH r.item JOIN FETCH r.warehouse JOIN FETCH r.supplier WHERE r.receiptId = :id")
    Optional<StockReceipt> findByIdWithDetails(@Param("id") Long id);
}
