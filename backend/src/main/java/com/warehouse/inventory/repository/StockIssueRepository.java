package com.warehouse.inventory.repository;

import com.warehouse.inventory.entity.StockIssue;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface StockIssueRepository extends JpaRepository<StockIssue, Long> {
    boolean existsByReferenceNoIgnoreCase(String referenceNo);
    boolean existsByItemItemId(Long itemId);
    boolean existsByWarehouseWarehouseId(Long warehouseId);

    @Query("SELECT s FROM StockIssue s JOIN FETCH s.item JOIN FETCH s.warehouse ORDER BY s.issueDate DESC, s.issueId DESC")
    List<StockIssue> findAllWithDetails();

    @Query("SELECT s FROM StockIssue s JOIN FETCH s.item JOIN FETCH s.warehouse WHERE s.issueId = :id")
    Optional<StockIssue> findByIdWithDetails(@Param("id") Long id);
}
