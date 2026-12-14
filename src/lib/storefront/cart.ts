export type CartItem = {
  productId: string;
  slug: string;
  name: string;
  imageUrl: string | null;
  unitPrice: number;
  colorId?: string;
  colorName?: string;
  sizeId?: string;
  sizeName?: string;
  quantity: number;
};

const CART_KEY = "swopno-shodagor-cart";

export function readCart(): CartItem[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(CART_KEY) ?? "[]");
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is CartItem =>
      item && typeof item.productId === "string" && typeof item.slug === "string" &&
      typeof item.name === "string" && typeof item.unitPrice === "number" &&
      Number.isSafeInteger(item.quantity) && item.quantity > 0 &&
      (item.imageUrl === null || typeof item.imageUrl === "string")
    );
  } catch {
    return [];
  }
}

export function writeCart(items: CartItem[]): void {
  window.localStorage.setItem(CART_KEY, JSON.stringify(items));
  window.dispatchEvent(new CustomEvent("swopno-cart-updated"));
}

export function addCartItem(item: CartItem): CartItem[] {
  const items = readCart();
  const index = items.findIndex((current) =>
    current.productId === item.productId && current.colorId === item.colorId && current.sizeId === item.sizeId
  );
  if (index >= 0) {
    items[index] = { ...items[index], quantity: Math.min(20, items[index].quantity + item.quantity) };
  } else {
    items.push({ ...item, quantity: Math.min(20, Math.max(1, item.quantity)) });
  }
  writeCart(items);
  return items;
}

export function updateCartQuantity(productId: string, colorId: string | undefined, sizeId: string | undefined, quantity: number): CartItem[] {
  const items = readCart().map((item) =>
    item.productId === productId && item.colorId === colorId && item.sizeId === sizeId
      ? { ...item, quantity: Math.min(20, Math.max(1, quantity)) }
      : item
  );
  writeCart(items);
  return items;
}

export function removeCartItem(productId: string, colorId?: string, sizeId?: string): CartItem[] {
  const items = readCart().filter((item) =>
    !(item.productId === productId && item.colorId === colorId && item.sizeId === sizeId)
  );
  writeCart(items);
  return items;
}

export function clearCart(): void {
  writeCart([]);
}
