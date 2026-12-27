import { createContext, useContext, useState, useEffect } from 'react';
import { trackMetaEvent } from '../utils/seo';

const CartContext = createContext(null);

const CART_KEY = 'colournest_cart';

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [toast, setToast] = useState(null);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 2800 ? null : prev));
    }, 3000);
  };

  const addToCart = (product, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i._id === product._id);
      if (existing) {
        return prev.map((i) => (i._id === product._id ? { ...i, quantity: i.quantity + quantity } : i));
      }
      return [
        ...prev,
        {
          _id: product._id,
          title: product.title,
          slug: product.slug,
          coverImage: product.coverImage,
          price: product.price,
          discountPrice: product.discountPrice,
          effectivePrice: product.effectivePrice ?? product.discountPrice ?? product.price,
          ageGroup: product.ageGroup,
          pageCount: product.pageCount,
          quantity,
        },
      ];
    });
    showToast(`Added "${product.title}" to cart!`);
    const unitPrice = product.effectivePrice ?? product.discountPrice ?? product.price;
    trackMetaEvent('AddToCart', {
      content_ids: [product._id],
      content_name: product.title,
      content_type: 'product',
      value: Number(unitPrice) * quantity,
      currency: 'INR',
    });
  };

  const removeFromCart = (productId) => {
    setItems((prev) => prev.filter((i) => i._id !== productId));
  };

  const updateQuantity = (productId, quantity) => {
    const qty = Math.max(1, Number(quantity) || 1);
    setItems((prev) => prev.map((i) => (i._id === productId ? { ...i, quantity: qty } : i)));
  };

  const clearCart = () => setItems([]);

  const subtotal = items.reduce((sum, item) => sum + (item.effectivePrice || item.price) * item.quantity, 0);
  const originalTotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        subtotal,
        originalTotal,
        itemCount,
        toast,
        showToast,
        dismissToast: () => setToast(null),
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
