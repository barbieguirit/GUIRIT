// @ts-nocheck

function countItems(items) {
  return items.length;
}

const initialState = {
  items: [],
  itemCount: 0,
};

export function setWishlist(items = []) {
  return { type: 'wishlist/set', payload: items };
}

export function addWishlistItem(item) {
  return { type: 'wishlist/add', payload: item };
}

export function removeWishlistItem(id) {
  return { type: 'wishlist/remove', payload: { id } };
}

export function clearWishlist() {
  return { type: 'wishlist/clear' };
}

export default function wishlistReducer(state = initialState, action) {
  switch (action.type) {
    case 'wishlist/set': {
      const items = action.payload || [];
      return { items, itemCount: countItems(items) };
    }
    case 'wishlist/add': {
      const incoming = action.payload;
      if (!incoming) return state;
      const exists = state.items.find(item => item.id === incoming.id);
      const items = exists
        ? state.items.map(item => (item.id === incoming.id ? { ...item, ...incoming } : item))
        : [incoming, ...state.items];
      return { items, itemCount: countItems(items) };
    }
    case 'wishlist/remove': {
      const id = action.payload?.id;
      const items = state.items.filter(item => item.id !== id);
      return { items, itemCount: countItems(items) };
    }
    case 'wishlist/clear':
      return initialState;
    default:
      return state;
  }
}