package com.warehouse.inventory.repository;

import com.warehouse.inventory.entity.Warehouse;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface WarehouseRepository extends JpaRepository<Warehouse, Long> {
    boolean existsByWarehouseNameIgnoreCase(String warehouseName);
    boolean existsByWarehouseNameIgnoreCaseAndWarehouseIdNot(String warehouseName, Long warehouseId);
    List<Warehouse> findAllByOrderByWarehouseNameAsc();
}
