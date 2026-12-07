package com.warehouse.inventory.dto;

import java.math.BigDecimal;

public class StockLevelResponse {
    private Long itemId;
    private String itemName;
    private String categoryName;
    private String unit;
    private Integer reorderLevel;
    private BigDecimal unitPrice;
    private Long warehouseId;
    private String warehouseName;
    private Long totalReceipts;
    private Long totalIssues;
    private Long availableStock;
    private BigDecimal stockValue;
    private String status;

    public Long getItemId() {
        return itemId;
    }

    public void setItemId(Long itemId) {
        this.itemId = itemId;
    }

    public String getItemName() {
        return itemName;
    }

    public void setItemName(String itemName) {
        this.itemName = itemName;
    }

    public String getCategoryName() {
        return categoryName;
    }

    public void setCategoryName(String categoryName) {
        this.categoryName = categoryName;
    }

    public String getUnit() {
        return unit;
    }

    public void setUnit(String unit) {
        this.unit = unit;
    }

    public Integer getReorderLevel() {
        return reorderLevel;
    }

    public void setReorderLevel(Integer reorderLevel) {
        this.reorderLevel = reorderLevel;
    }

    public BigDecimal getUnitPrice() {
        return unitPrice;
    }

    public void setUnitPrice(BigDecimal unitPrice) {
        this.unitPrice = unitPrice;
    }

    public Long getWarehouseId() {
        return warehouseId;
    }

    public void setWarehouseId(Long warehouseId) {
        this.warehouseId = warehouseId;
    }

    public String getWarehouseName() {
        return warehouseName;
    }

    public void setWarehouseName(String warehouseName) {
        this.warehouseName = warehouseName;
    }

    public Long getTotalReceipts() {
        return totalReceipts;
    }

    public void setTotalReceipts(Long totalReceipts) {
        this.totalReceipts = totalReceipts;
    }

    public Long getTotalIssues() {
        return totalIssues;
    }

    public void setTotalIssues(Long totalIssues) {
        this.totalIssues = totalIssues;
    }

    public Long getAvailableStock() {
        return availableStock;
    }

    public void setAvailableStock(Long availableStock) {
        this.availableStock = availableStock;
    }

    public BigDecimal getStockValue() {
        return stockValue;
    }

    public void setStockValue(BigDecimal stockValue) {
        this.stockValue = stockValue;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
