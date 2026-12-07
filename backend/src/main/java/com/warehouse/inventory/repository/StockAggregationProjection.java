package com.warehouse.inventory.repository;

import java.math.BigDecimal;

public interface StockAggregationProjection {
    Long getItemId();
    String getItemName();
    String getCategoryName();
    String getUnit();
    Integer getReorderLevel();
    BigDecimal getUnitPrice();
    Long getWarehouseId();
    String getWarehouseName();
    Long getTotalReceipts();
    Long getTotalIssues();
}
