import React, { createContext, useContext, useReducer, useEffect } from "react";
import { Book, CartItem, WishlistItem, User } from "@/types/book";
import { booksAPI, ordersAPI, authAPI } from "@/lib/api-appwrite";
import { testAppwriteConnection } from "@/lib/appwrite-connection";

interface AppState {
  cart: CartItem[];
  wishlist: WishlistItem[];
  user: User | null;
  isCartOpen: boolean;
  isWishlistOpen: boolean;
}

type AppAction =
  | { type: "ADD_TO_CART"; payload: Book }
  | { type: "REMOVE_FROM_CART"; payload: string }
  | {
      type: "UPDATE_CART_QUANTITY";
      payload: { bookId: string; quantity: number };
    }
  | { type: "CLEAR_CART" }
  | { type: "SYNC_CART"; payload: CartItem[] }
  | { type: "ADD_TO_WISHLIST"; payload: Book }
  | { type: "REMOVE_FROM_WISHLIST"; payload: string }
  | { type: "SYNC_WISHLIST"; payload: WishlistItem[] }
  | { type: "SET_USER"; payload: User | null }
  | { type: "TOGGLE_CART" }
  | { type: "TOGGLE_WISHLIST" }
  | { type: "CLOSE_CART" }
  | { type: "CLOSE_WISHLIST" };

const initialState: AppState = {
  cart: [],
  wishlist: [],
  user: null,
  isCartOpen: false,
  isWishlistOpen: false,
};

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "ADD_TO_CART": {
      const existingItem = state.cart.find(
        (item) => item.book.id === action.payload.id,
      );

      if (existingItem) {
        return {
          ...state,
          cart: state.cart.map((item) =>
            item.book.id === action.payload.id
              ? { ...item, quantity: item.quantity + 1 }
              : item,
          ),
        };
      }

      return {
        ...state,
        cart: [...state.cart, { book: action.payload, quantity: 1 }],
      };
    }

    case "REMOVE_FROM_CART":
      return {
        ...state,
        cart: state.cart.filter((item) => item.book.id !== action.payload),
      };

    case "UPDATE_CART_QUANTITY":
      return {
        ...state,
        cart: state.cart
          .map((item) =>
            item.book.id === action.payload.bookId
              ? { ...item, quantity: action.payload.quantity }
              : item,
          )
          .filter((item) => item.quantity > 0),
      };

    case "CLEAR_CART":
      return {
        ...state,
        cart: [],
      };

    case "SYNC_CART":
      return {
        ...state,
        cart: action.payload,
      };

    case "ADD_TO_WISHLIST": {
      const existingItem = state.wishlist.find(
        (item) => item.book.id === action.payload.id,
      );

      if (existingItem) {
        return state; // Already in wishlist
      }

      return {
        ...state,
        wishlist: [...state.wishlist, { book: action.payload }],
      };
    }

    case "REMOVE_FROM_WISHLIST":
      return {
        ...state,
        wishlist: state.wishlist.filter(
          (item) => item.book.id !== action.payload,
        ),
      };

    case "SYNC_WISHLIST":
      return {
        ...state,
        wishlist: action.payload,
      };

    case "SET_USER":
      return {
        ...state,
        user: action.payload,
      };

    case "TOGGLE_CART":
      return {
        ...state,
        isCartOpen: !state.isCartOpen,
      };

    case "TOGGLE_WISHLIST":
      return {
        ...state,
        isWishlistOpen: !state.isWishlistOpen,
      };

    case "CLOSE_CART":
      return {
        ...state,
        isCartOpen: false,
      };

    case "CLOSE_WISHLIST":
      return {
        ...state,
        isWishlistOpen: false,
      };

    default:
      return state;
  }
}

interface AppContextType {
  state: AppState;
  addToCart: (book: Book) => Promise<void>;
  removeFromCart: (bookId: string) => Promise<void>;
  updateQuantity: (bookId: string, quantity: number) => Promise<void>;
  clearCart: () => Promise<void>;
  addToWishlist: (book: Book) => Promise<void>;
  removeFromWishlist: (bookId: string) => Promise<void>;
  isInWishlist: (bookId: string) => boolean;
  setUser: (user: User | null) => void;
  toggleCart: () => void;
  toggleWishlist: () => void;
  closeCart: () => void;
  closeWishlist: () => void;
  syncCart: () => Promise<void>;
  syncWishlist: () => Promise<void>;
  cartTotal: number;
  cartItemCount: number;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Load persisted data on mount
  useEffect(() => {
    // Load from localStorage as fallback
    const savedCart = localStorage.getItem("cart");
    const savedWishlist = localStorage.getItem("wishlist");
    const savedUser = localStorage.getItem("user");

    if (savedCart) {
      try {
        const cart = JSON.parse(savedCart);
        dispatch({ type: "SYNC_CART", payload: cart });
      } catch (error) {
        console.error("Error loading cart from localStorage:", error);
      }
    }

    if (savedWishlist) {
      try {
        const wishlist = JSON.parse(savedWishlist);
        dispatch({ type: "SYNC_WISHLIST", payload: wishlist });
      } catch (error) {
        console.error("Error loading wishlist from localStorage:", error);
      }
    }

    if (savedUser) {
      try {
        const user = JSON.parse(savedUser);
        dispatch({ type: "SET_USER", payload: user });
      } catch (error) {
        console.error("Error loading user from localStorage:", error);
      }
    }

    // Check for current user session
    checkCurrentUser();
  }, []);

  // Persist cart to localStorage
  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(state.cart));
  }, [state.cart]);

  // Persist wishlist to localStorage
  useEffect(() => {
    localStorage.setItem("wishlist", JSON.stringify(state.wishlist));
  }, [state.wishlist]);

  // Persist user to localStorage
  useEffect(() => {
    if (state.user) {
      localStorage.setItem("user", JSON.stringify(state.user));
    } else {
      localStorage.removeItem("user");
    }
  }, [state.user]);

  // Check current user session
  const checkCurrentUser = async () => {
    try {
      // Test Appwrite connection first
      const isConnected = await testAppwriteConnection();
      if (!isConnected) {
        console.log("Appwrite not accessible - skipping user session check");
        return;
      }

      const currentUser = await authAPI.getCurrentUser();
      if (currentUser) {
        dispatch({ type: "SET_USER", payload: currentUser as User });
        // Sync cart and wishlist when user is logged in
        await syncCart();
        await syncWishlist();
      }
    } catch (error) {
      console.log("No active user session");
    }
  };

  const addToCart = async (book: Book) => {
    dispatch({ type: "ADD_TO_CART", payload: book });

    // Sync with backend if user is logged in
    if (state.user) {
      try {
        // Store cart in user data or create order draft
        console.log("Cart updated, syncing with backend...");
      } catch (error) {
        console.error("Failed to sync cart with backend:", error);
      }
    }
  };

  const removeFromCart = async (bookId: string) => {
    dispatch({ type: "REMOVE_FROM_CART", payload: bookId });
  };

  const updateQuantity = async (bookId: string, quantity: number) => {
    dispatch({ type: "UPDATE_CART_QUANTITY", payload: { bookId, quantity } });
  };

  const clearCart = async () => {
    dispatch({ type: "CLEAR_CART" });
  };

  const addToWishlist = async (book: Book) => {
    dispatch({ type: "ADD_TO_WISHLIST", payload: book });
  };

  const removeFromWishlist = async (bookId: string) => {
    dispatch({ type: "REMOVE_FROM_WISHLIST", payload: bookId });
  };

  const setUser = (user: User | null) => {
    dispatch({ type: "SET_USER", payload: user });
  };

  const toggleCart = () => {
    dispatch({ type: "TOGGLE_CART" });
  };

  const toggleWishlist = () => {
    dispatch({ type: "TOGGLE_WISHLIST" });
  };

  const closeCart = () => {
    dispatch({ type: "CLOSE_CART" });
  };

  const closeWishlist = () => {
    dispatch({ type: "CLOSE_WISHLIST" });
  };

  const isInWishlist = (bookId: string) => {
    return state.wishlist.some((item) => item.book.id === bookId);
  };

  const syncCart = async () => {
    if (!state.user) return;

    try {
      // In a real implementation, you might sync cart with user's saved cart
      console.log("Cart synced with backend");
    } catch (error) {
      console.error("Failed to sync cart:", error);
    }
  };

  const syncWishlist = async () => {
    if (!state.user) return;

    try {
      // In a real implementation, you might sync wishlist with user's saved wishlist
      console.log("Wishlist synced with backend");
    } catch (error) {
      console.error("Failed to sync wishlist:", error);
    }
  };

  const cartTotal = state.cart.reduce(
    (total, item) => total + item.book.price * item.quantity,
    0,
  );

  const cartItemCount = state.cart.reduce(
    (count, item) => count + item.quantity,
    0,
  );

  const value: AppContextType = {
    state,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    addToWishlist,
    removeFromWishlist,
    isInWishlist,
    setUser,
    toggleCart,
    toggleWishlist,
    closeCart,
    closeWishlist,
    syncCart,
    syncWishlist,
    cartTotal,
    cartItemCount,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
}

// Backwards compatibility exports
export function useCart() {
  const context = useApp();
  return {
    cart: context.state.cart,
    addToCart: context.addToCart,
    removeFromCart: context.removeFromCart,
    updateQuantity: context.updateQuantity,
    clearCart: context.clearCart,
    cartTotal: context.cartTotal,
    cartItemCount: context.cartItemCount,
    isCartOpen: context.state.isCartOpen,
    toggleCart: context.toggleCart,
    closeCart: context.closeCart,
  };
}

export function useWishlist() {
  const context = useApp();
  return {
    wishlist: context.state.wishlist,
    addToWishlist: context.addToWishlist,
    removeFromWishlist: context.removeFromWishlist,
    isInWishlist: context.isInWishlist,
    isWishlistOpen: context.state.isWishlistOpen,
    toggleWishlist: context.toggleWishlist,
    closeWishlist: context.closeWishlist,
  };
}

export { AppContext };
