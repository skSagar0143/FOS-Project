
package com.fos.in.modules.cart.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fos.in.modules.cart.entity.CartItem;

public interface CartItemRepository extends JpaRepository<CartItem, Long> {

	Optional<CartItem> findByIdAndCartId(Long id, Long cartId);

	Optional<CartItem> findByCartIdAndFoodItemId(Long cartId, Long foodItemId);

	List<CartItem> findAllByCartId(Long cartId);

	void deleteAllByCartId(Long cartId);
}
