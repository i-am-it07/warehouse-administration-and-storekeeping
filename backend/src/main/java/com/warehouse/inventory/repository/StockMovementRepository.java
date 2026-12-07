package com.warehouse.inventory.repository;

import com.warehouse.inventory.entity.MovementType;
import com.warehouse.inventory.entity.StockMovement;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDate;
import java.util.List;

public interface StockMovementRepository extends JpaRepository<StockMovement, Long> {
    boolean existsByItemItemId(Long itemId);
    boolean existsByWarehouseWarehouseId(Long warehouseId);

    @Query("""
        SELECT m FROM StockMovement m
        JOIN FETCH m.item i
        JOIN FETCH i.category
        JOIN FETCH m.warehouse w
        WHERE (:itemId IS NULL OR i.itemId = :itemId)
          AND (:warehouseId IS NULL OR w.warehouseId = :warehouseId)
          AND (:movementType IS NULL OR m.movementType = :movementType)
          AND (:startDate IS NULL OR m.movementDate >= :startDate)
          AND (:endDate IS NULL OR m.movementDate <= :endDate)
        ORDER BY m.movementDate DESC, m.movementId DESC
    """)
    List<StockMovement> findFilteredMovements(
            @Param("itemId") Long itemId,
            @Param("warehouseId") Long warehouseId,
            @Param("movementType") MovementType movementType,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );

    @Query("""
        SELECT m FROM StockMovement m
        JOIN FETCH m.item i
        JOIN FETCH m.warehouse w
        ORDER BY m.movementDate DESC, m.movementId DESC
    """)
    List<StockMovement> findRecentMovements(Pageable pageable);

    @Query("""
        SELECT COALESCE(SUM(CASE WHEN m.movementType = com.warehouse.inventory.entity.MovementType.RECEIPT THEN m.quantity ELSE 0 END), 0)
             - COALESCE(SUM(CASE WHEN m.movementType = com.warehouse.inventory.entity.MovementType.ISSUE THEN m.quantity ELSE 0 END), 0)
        FROM StockMovement m
        WHERE m.item.itemId = :itemId AND m.warehouse.warehouseId = :warehouseId
    """)
    Long calculateAvailableStock(@Param("itemId") Long itemId, @Param("warehouseId") Long warehouseId);

    @Query("""
        SELECT m.item.itemId AS itemId,
               m.item.itemName AS itemName,
               m.item.category.categoryName AS categoryName,
               m.item.unit AS unit,
               m.item.reorderLevel AS reorderLevel,
               m.item.unitPrice AS unitPrice,
               m.warehouse.warehouseId AS warehouseId,
               m.warehouse.warehouseName AS warehouseName,
               COALESCE(SUM(CASE WHEN m.movementType = com.warehouse.inventory.entity.MovementType.RECEIPT THEN m.quantity ELSE 0 END), 0) AS totalReceipts,
               COALESCE(SUM(CASE WHEN m.movementType = com.warehouse.inventory.entity.MovementType.ISSUE THEN m.quantity ELSE 0 END), 0) AS totalIssues
        FROM StockMovement m
        GROUP BY m.item.itemId, m.item.itemName, m.item.category.categoryName, m.item.unit, m.item.reorderLevel, m.item.unitPrice,
                 m.warehouse.warehouseId, m.warehouse.warehouseName
        ORDER BY m.item.itemName ASC, m.warehouse.warehouseName ASC
    """)
    List<StockAggregationProjection> aggregateStockByItemAndWarehouse();
}
