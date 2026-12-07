package com.warehouse.inventory.repository;

import com.warehouse.inventory.entity.Item;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface ItemRepository extends JpaRepository<Item, Long> {
    boolean existsByItemNameIgnoreCase(String itemName);
    boolean existsByItemNameIgnoreCaseAndItemIdNot(String itemName, Long itemId);
    boolean existsByCategoryCategoryId(Long categoryId);
    long countByCategoryCategoryId(Long categoryId);

    @Query("SELECT i FROM Item i JOIN FETCH i.category ORDER BY i.itemName ASC")
    List<Item> findAllWithCategory();

    @Query("SELECT i FROM Item i JOIN FETCH i.category WHERE i.itemId = :itemId")
    Optional<Item> findByIdWithCategory(@Param("itemId") Long itemId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT i FROM Item i WHERE i.itemId = :itemId")
    Optional<Item> findByIdForUpdate(@Param("itemId") Long itemId);
}
