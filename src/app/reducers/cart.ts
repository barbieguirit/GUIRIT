// @ts-nocheck

const DEFAULT_SIZE = 'M';
const DEFAULT_COLOR = 'default';

function lineKey(productId, size = DEFAULT_SIZE, color = DEFAULT_COLOR) {
  return `${productId}::${size}::${color}`;
}

function countItems(items) {
  return items.reduce((sum, item) => sum + item.qty, 0);
}

function calcSubtotal(items) {
  return items.reduce((sum, item) => sum + item.price * item.qty, 0);
}

const initialState = {
  items: [],
  itemCount: 0,
  subtotal: 0,
};

export function addToCart(product, options = {}) {
  const size = options.size || DEFAULT_SIZE;
  const color = options.color || DEFAULT_COLOR;
  const qty = options.qty || 1;
  return {
    type: 'cart/addItem',
    payload: {
      productId: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      size,
      color,
      qty,
    },
  };
}

export function removeFromCart(cartItemId) {
  return { type: 'cart/removeItem', payload: { cartItemId } };
}

export function updateCartQty(cartItemId, qty) {
  return { type: 'cart/updateQty', payload: { cartItemId, qty } };
}

export function clearCart() {
  return { type: 'cart/clear' };
}

export default function cartReducer(state = initialState, action) {
  switch (action.type) {
    case 'cart/addItem': {
      const { productId, name, price, image, size, color, qty } = action.payload;
      const id = lineKey(productId, size, color);
      const existing = state.items.find(i => i.cartItemId === id);
      let items;
      if (existing) {
        items = state.items.map(i =>
          i.cartItemId === id ? { ...i, qty: i.qty + qty } : i,
        );
      } else {
        items = [
          ...state.items,
          { cartItemId: id, productId, name, price, image, size, color, qty },
        ];
      }
      return { items, itemCount: countItems(items), subtotal: calcSubtotal(items) };
    }
    case 'cart/removeItem': {
      const items = state.items.filter(i => i.cartItemId !== action.payload.cartItemId);
      return { items, itemCount: countItems(items), subtotal: calcSubtotal(items) };
    }
    case 'cart/updateQty': {
      const { cartItemId, qty } = action.payload;
      if (qty < 1) {
        const items = state.items.filter(i => i.cartItemId !== cartItemId);
        return { items, itemCount: countItems(items), subtotal: calcSubtotal(items) };
      }
      const items = state.items.map(i =>
        i.cartItemId === cartItemId ? { ...i, qty } : i,
      );
      return { items, itemCount: countItems(items), subtotal: calcSubtotal(items) };
    }
    case 'cart/clear':
      return initialState;
    default:
      return state;
  }
}