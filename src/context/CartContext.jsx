import { createContext, useContext, useState, useEffect } from "react";
import { findVariant, getVariants } from "../data";

const CartContext = createContext();
// Catalog/pack-size model badla hai, isliye nayi cart key — purani cart automatically reset.
const CART_KEY = "os_cart_v2";

export function cartLineKey(id, weight) {
  return `${id}__${weight || ""}`;
}

function loadCart() {
  try {
    const v = localStorage.getItem(CART_KEY);
    const parsed = v ? JSON.parse(v) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((i) => i && i.id != null && Number(i.price) > 0)
      .map((i) => ({ ...i, key: i.key || cartLineKey(i.id, i.weight) }));
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(loadCart);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      /* quota/private mode — ignore */
    }
  }, [items]);

  // addItem(product, qty, variant) — variant { weight, price, originalPrice } ya weight string.
  // Same product ka alag pack size cart me alag line banega.
  const addItem = (product, qty = 1, variant) => {
    if (!product) return;
    const v =
      typeof variant === "string"
        ? findVariant(product, variant)
        : variant || getVariants(product)[0];
    if (!v) return;
    const key = cartLineKey(product.id, v.weight);
    setItems((prev) => {
      const existing = prev.find((i) => (i.key || cartLineKey(i.id, i.weight)) === key);
      if (existing) {
        return prev.map((i) =>
          (i.key || cartLineKey(i.id, i.weight)) === key ? { ...i, qty: i.qty + qty } : i
        );
      }
      return [
        ...prev,
        {
          ...product,
          key,
          qty,
          weight: v.weight,
          price: v.price,
          originalPrice: v.originalPrice,
        },
      ];
    });
    setOpen(true);
  };

  const removeItem = (key) =>
    setItems((prev) => prev.filter((i) => (i.key || cartLineKey(i.id, i.weight)) !== key));

  const updateQty = (key, qty) => {
    if (qty < 1) return removeItem(key);
    setItems((prev) =>
      prev.map((i) => ((i.key || cartLineKey(i.id, i.weight)) === key ? { ...i, qty } : i))
    );
  };

  const clearCart = () => setItems([]);

  const cartCount = items.reduce((acc, i) => acc + i.qty, 0);
  const cartTotal = items.reduce((acc, i) => acc + i.price * i.qty, 0);

  return (
    <CartContext.Provider
      value={{ items, addItem, removeItem, updateQty, clearCart, cartCount, cartTotal, open, setOpen }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
