package com.warehouse.inventory.dto;

import java.math.BigDecimal;

public class DashboardSummaryResponse {
    private long totalItems;
    private long totalWarehouses;
    private long totalSuppliers;
    private long totalStockUnits;
    private BigDecimal totalStockValue;
    private long lowStockCount;
    private long recentMovementsCount;
    private long inStockCount;
    private long lowStockBreakdownCount;
    private long outOfStockCount;
    private long recentReceiptsCount;
    private long recentIssuesCount;

    public long getTotalItems() {
        return totalItems;
    }

    public void setTotalItems(long totalItems) {
        this.totalItems = totalItems;
    }

    public long getTotalWarehouses() {
        return totalWarehouses;
    }

    public void setTotalWarehouses(long totalWarehouses) {
        this.totalWarehouses = totalWarehouses;
    }

    public long getTotalSuppliers() {
        return totalSuppliers;
    }

    public void setTotalSuppliers(long totalSuppliers) {
        this.totalSuppliers = totalSuppliers;
    }

    public long getTotalStockUnits() {
        return totalStockUnits;
    }

    public void setTotalStockUnits(long totalStockUnits) {
        this.totalStockUnits = totalStockUnits;
    }

    public BigDecimal getTotalStockValue() {
        return totalStockValue;
    }

    public void setTotalStockValue(BigDecimal totalStockValue) {
        this.totalStockValue = totalStockValue;
    }

    public long getLowStockCount() {
        return lowStockCount;
    }

    public void setLowStockCount(long lowStockCount) {
        this.lowStockCount = lowStockCount;
    }

    public long getRecentMovementsCount() {
        return recentMovementsCount;
    }

    public void setRecentMovementsCount(long recentMovementsCount) {
        this.recentMovementsCount = recentMovementsCount;
    }

    public long getInStockCount() {
        return inStockCount;
    }

    public void setInStockCount(long inStockCount) {
        this.inStockCount = inStockCount;
    }

    public long getLowStockBreakdownCount() {
        return lowStockBreakdownCount;
    }

    public void setLowStockBreakdownCount(long lowStockBreakdownCount) {
        this.lowStockBreakdownCount = lowStockBreakdownCount;
    }

    public long getOutOfStockCount() {
        return outOfStockCount;
    }

    public void setOutOfStockCount(long outOfStockCount) {
        this.outOfStockCount = outOfStockCount;
    }

    public long getRecentReceiptsCount() {
        return recentReceiptsCount;
    }

    public void setRecentReceiptsCount(long recentReceiptsCount) {
        this.recentReceiptsCount = recentReceiptsCount;
    }

    public long getRecentIssuesCount() {
        return recentIssuesCount;
    }

    public void setRecentIssuesCount(long recentIssuesCount) {
        this.recentIssuesCount = recentIssuesCount;
    }
}
