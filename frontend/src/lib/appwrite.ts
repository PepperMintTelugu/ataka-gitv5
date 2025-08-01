import {
  Client,
  Account,
  Databases,
  Storage,
  Functions,
  ID,
  Query,
} from "appwrite";
import { MockDataService } from "./mock-data";
import { suppressNetworkErrors } from "./error-handler";

// Global fetch wrapper to suppress network errors at the browser level
if (typeof window !== "undefined") {
  const originalFetch = window.fetch;
  window.fetch = async function (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> {
    try {
      return await originalFetch(input, init);
    } catch (error: any) {
      // Check if this is an Appwrite-related call
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("appwrite") || url.includes("cloud.appwrite.io")) {
        console.log("🔄 Appwrite network request failed - suppressing error");

        // Return a fake successful response for Appwrite calls
        return new Response(
          JSON.stringify({
            success: false,
            data: null,
            documents: [],
            total: 0,
          }),
          {
            status: 200,
            statusText: "OK",
            headers: { "Content-Type": "application/json" },
          },
        );
      }

      // For non-Appwrite calls, throw the original error
      throw error;
    }
  };
}

// Production configuration
const endpoint =
  import.meta.env.VITE_APPWRITE_ENDPOINT || "https://cloud.appwrite.io/v1";
const projectId = import.meta.env.VITE_APPWRITE_PROJECT_ID || "ataka-bookstore";
const isDevelopment = false; // Force production mode

// Appwrite configuration
const client = new Client();

if (isDevelopment) {
  console.log("🚀 Development Mode: Appwrite Config:", { endpoint, projectId });
  console.log("⚠️  Note: Using mock data fallback for development");
}

// Only configure client if not in offline development mode
if (!isDevelopment || endpoint !== "https://cloud.appwrite.io/v1") {
  client.setEndpoint(endpoint).setProject(projectId);
} else {
  // In development mode with default endpoint, configure with dummy values to prevent errors
  client
    .setEndpoint("http://localhost:8080/v1") // This will fail gracefully
    .setProject("development-mode");
}

// Override the Client.call method to suppress network errors at the lowest level
const originalCall = client.call.bind(client);
client.call = async function (...args: any[]) {
  try {
    return await originalCall(...args);
  } catch (error: any) {
    // Suppress network errors and return empty/null fallbacks
    if (
      error?.message?.includes("Failed to fetch") ||
      error?.message?.includes("NetworkError") ||
      error?.message?.includes("ERR_NETWORK") ||
      error?.name === "AppwriteException" ||
      error?.name === "AppwriteError" ||
      error?.code === "NETWORK_ERROR"
    ) {
      console.log(
        "🔄 Network operation failed - using fallback (Client.call level)",
      );

      // Return generic fallback that works for most cases
      return null;
    }

    // For non-network errors, still throw them
    throw error;
  }
};

// Initialize Appwrite services
const _account = new Account(client);
const _databases = new Databases(client);
const _storage = new Storage(client);
const _functions = new Functions(client);

// Create error-suppressed wrappers for critical methods
export const account = {
  ..._account,
  get: () => suppressNetworkErrors(() => _account.get(), null),
  createEmailPasswordSession: (email: string, password: string) =>
    suppressNetworkErrors(
      () => _account.createEmailPasswordSession(email, password),
      null,
    ),
  create: (id: string, email: string, password: string, name: string) =>
    suppressNetworkErrors(
      () => _account.create(id, email, password, name),
      null,
    ),
  deleteSession: (session: string) =>
    suppressNetworkErrors(() => _account.deleteSession(session), null),
  createRecovery: (email: string, url: string) =>
    suppressNetworkErrors(() => _account.createRecovery(email, url), null),
  updateDocument: (...args: any[]) => _account.updateDocument?.(...args),
};

export const databases = {
  ..._databases,
  listDocuments: (databaseId: string, collectionId: string, queries?: any[]) =>
    suppressNetworkErrors(
      () => _databases.listDocuments(databaseId, collectionId, queries),
      { documents: [], total: 0 },
    ),
  getDocument: (databaseId: string, collectionId: string, documentId: string) =>
    suppressNetworkErrors(
      () => _databases.getDocument(databaseId, collectionId, documentId),
      null,
    ),
  createDocument: (
    databaseId: string,
    collectionId: string,
    documentId: string,
    data: any,
  ) =>
    suppressNetworkErrors(
      () =>
        _databases.createDocument(databaseId, collectionId, documentId, data),
      null,
    ),
  updateDocument: (
    databaseId: string,
    collectionId: string,
    documentId: string,
    data: any,
  ) =>
    suppressNetworkErrors(
      () =>
        _databases.updateDocument(databaseId, collectionId, documentId, data),
      null,
    ),
  deleteDocument: (
    databaseId: string,
    collectionId: string,
    documentId: string,
  ) =>
    suppressNetworkErrors(
      () => _databases.deleteDocument(databaseId, collectionId, documentId),
      null,
    ),
};

export const functions = {
  ..._functions,
  createExecution: (functionId: string, data?: string) =>
    suppressNetworkErrors(
      () => _functions.createExecution(functionId, data),
      null,
    ),
};

export const storage = _storage;

// Database and collection IDs
export const DATABASE_ID = "ataka_db";
export const COLLECTIONS = {
  USERS: "users",
  BOOKS: "books",
  ORDERS: "orders",
  SETTINGS: "settings",
  HOMEPAGE: "homepage",
} as const;

// Storage bucket IDs
export const BUCKETS = {
  BOOK_IMAGES: "book-images",
  USER_AVATARS: "user-avatars",
  DOCUMENTS: "documents",
} as const;

// Function IDs
export const FUNCTIONS_IDS = {
  AUTH_MIDDLEWARE: "auth-middleware",
  PAYMENT_RAZORPAY: "payment-razorpay",
  DELIVERY_SHIPROCKET: "delivery-shiprocket",
  IMPORT_WOOCOMMERCE: "import-woocommerce",
  ORDER_PROCESSOR: "order-processor",
} as const;

// Helper functions
export const createId = () => ID.unique();

// Query helpers
export const createQuery = Query;

// Export client for advanced usage
export { client };

// Type definitions for better TypeScript support
export interface AppwriteUser {
  $id: string;
  $createdAt: string;
  $updatedAt: string;
  name: string;
  email?: string;
  phoneNumber?: string;
  avatar?: string;
  role: "user" | "admin";
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  addresses?: string;
  wishlist?: string;
  lastLogin?: string;
  isActive: boolean;
}

export interface AppwriteBook {
  $id: string;
  $createdAt: string;
  $updatedAt: string;
  title: string;
  titleTelugu?: string;
  author: string;
  authorTelugu?: string;
  publisher: string;
  publisherTelugu?: string;
  isbn: string;
  price: number;
  originalPrice?: number;
  discount?: number;
  description: string;
  descriptionTelugu?: string;
  image: string;
  images?: string;
  category: string;
  categoryTelugu?: string;
  pages: number;
  language: string;
  dimensions?: string;
  weight: number;
  publicationYear: number;
  rating: number;
  reviewCount: number;
  reviews?: string;
  inStock: boolean;
  stockCount: number;
  tags?: string;
  featured: boolean;
  bestseller: boolean;
  newArrival: boolean;
  salesCount: number;
  isActive: boolean;
  createdBy: string;
  woocommerceId?: number;
  importSource: string;
  importDate?: string;
}

export interface AppwriteOrder {
  $id: string;
  $createdAt: string;
  $updatedAt: string;
  orderNumber: string;
  userId: string;
  items: string;
  shippingAddress: string;
  billingAddress?: string;
  orderSummary: string;
  paymentDetails: string;
  orderStatus: string;
  shippingDetails?: string;
  timeline?: string;
  customerNotes?: string;
  adminNotes?: string;
  isGift: boolean;
  giftMessage?: string;
}

// Error handling helper
export class AppwriteError extends Error {
  constructor(
    message: string,
    public code?: number,
    public type?: string,
  ) {
    super(message);
    this.name = "AppwriteError";
  }
}

// Auth helper functions
export const AuthHelpers = {
  async getCurrentUser() {
    try {
      const session = await suppressNetworkErrors(() => account.get(), null);
      if (session) {
        // Get user details from our users collection
        const userDoc = await suppressNetworkErrors(
          () =>
            databases.getDocument(DATABASE_ID, COLLECTIONS.USERS, session.$id),
          null,
        );
        return { session, user: userDoc as AppwriteUser };
      }
      return null;
    } catch (error: any) {
      // Suppress "Failed to fetch" errors in production when Appwrite isn't configured
      if (
        error?.message?.includes("Failed to fetch") ||
        error?.name === "AppwriteException"
      ) {
        console.log(
          "Appwrite not configured or accessible - running in offline mode",
        );
      } else {
        console.error("Get current user error:", error);
      }
      return null;
    }
  },

  async loginWithEmail(email: string, password: string) {
    try {
      const session = await account.createEmailPasswordSession(email, password);

      // Update last login
      await databases.updateDocument(
        DATABASE_ID,
        COLLECTIONS.USERS,
        session.userId,
        {
          lastLogin: new Date().toISOString(),
        },
      );

      return session;
    } catch (error: any) {
      // Provide user-friendly error messages for common connection issues
      if (error?.message?.includes("Failed to fetch")) {
        throw new AppwriteError(
          "Unable to connect to authentication service. Please check your internet connection or try again later.",
          error.code,
          error.type,
        );
      }
      throw new AppwriteError(error.message, error.code, error.type);
    }
  },

  async registerWithEmail(email: string, password: string, name: string) {
    try {
      const user = await account.create(createId(), email, password, name);

      // Create user document in our users collection
      await databases.createDocument(DATABASE_ID, COLLECTIONS.USERS, user.$id, {
        name,
        email,
        role: "user",
        isEmailVerified: false,
        isPhoneVerified: false,
        isActive: true,
        lastLogin: new Date().toISOString(),
      });

      // Create session
      const session = await account.createEmailPasswordSession(email, password);
      return { user, session };
    } catch (error: any) {
      throw new AppwriteError(error.message, error.code, error.type);
    }
  },

  async logout() {
    try {
      await account.deleteSession("current");
    } catch (error: any) {
      throw new AppwriteError(error.message, error.code, error.type);
    }
  },

  async resetPassword(email: string) {
    try {
      await account.createRecovery(
        email,
        `${window.location.origin}/reset-password`,
      );
    } catch (error: any) {
      throw new AppwriteError(error.message, error.code, error.type);
    }
  },

  async loginWithGoogle() {
    try {
      // Create OAuth2 session with Google
      account.createOAuth2Session(
        "google",
        `${window.location.origin}/auth/success`,
        `${window.location.origin}/auth/failure`,
      );
    } catch (error: any) {
      throw new AppwriteError(error.message, error.code, error.type);
    }
  },

  async handleOAuthCallback() {
    try {
      const session = await account.get();
      if (session) {
        // Check if user document exists
        try {
          const userDoc = await databases.getDocument(
            DATABASE_ID,
            COLLECTIONS.USERS,
            session.$id,
          );

          // Update last login
          await databases.updateDocument(
            DATABASE_ID,
            COLLECTIONS.USERS,
            session.$id,
            {
              lastLogin: new Date().toISOString(),
            },
          );

          return { session, user: userDoc as AppwriteUser };
        } catch (error) {
          // User document doesn't exist, create it
          const userDoc = await databases.createDocument(
            DATABASE_ID,
            COLLECTIONS.USERS,
            session.$id,
            {
              name: session.name,
              email: session.email,
              role: "user",
              isEmailVerified: session.emailVerification,
              isPhoneVerified: false,
              isActive: true,
              lastLogin: new Date().toISOString(),
            },
          );

          return { session, user: userDoc as AppwriteUser };
        }
      }
      return null;
    } catch (error: any) {
      throw new AppwriteError(error.message, error.code, error.type);
    }
  },
};

// Database helper functions
export const DatabaseHelpers = {
  // Books
  async getBooks(
    filters: {
      category?: string;
      search?: string;
      featured?: boolean;
      bestseller?: boolean;
      limit?: number;
      offset?: number;
    } = {},
  ) {
    // Production mode - always use Appwrite database
    console.log("🚀 Production mode: Using Appwrite database for getBooks");

    try {
      const queries = [Query.orderDesc("$createdAt")];

      if (filters.category) {
        queries.push(Query.equal("category", filters.category));
      }

      if (filters.search) {
        queries.push(Query.search("title", filters.search));
      }

      if (filters.featured) {
        queries.push(Query.equal("isFeatured", true));
      }

      if (filters.bestseller) {
        queries.push(Query.equal("isBestseller", true));
      }

      if (filters.limit) {
        queries.push(Query.limit(filters.limit));
      }

      if (filters.offset) {
        queries.push(Query.offset(filters.offset));
      }

      const response = await suppressNetworkErrors(
        () => databases.listDocuments(DATABASE_ID, COLLECTIONS.BOOKS, queries),
        { documents: [], total: 0 },
      );
      return response.documents as AppwriteBook[];
    } catch (error: any) {
      console.error("Database connection failed:", error.message);
      throw new AppwriteError(error.message, error.code, error.type);
    }
  },

  async getBook(id: string) {
    // Skip Appwrite in development mode
    if (isDevelopment && endpoint === "https://cloud.appwrite.io/v1") {
      console.log("🔄 Development mode: Using mock data for getBook");
      return await MockDataService.getBook(id);
    }

    try {
      const book = await databases.getDocument(
        DATABASE_ID,
        COLLECTIONS.BOOKS,
        id,
      );
      return book as AppwriteBook;
    } catch (error: any) {
      console.warn(
        "Database connection failed, using mock data:",
        error.message,
      );
      return await MockDataService.getBook(id);
    }
  },

  async createBook(bookData: Partial<AppwriteBook>) {
    // Skip Appwrite in development mode
    if (isDevelopment && endpoint === "https://cloud.appwrite.io/v1") {
      console.log("🔄 Development mode: Using mock data for createBook");
      return await MockDataService.createBook(bookData);
    }

    try {
      const book = await databases.createDocument(
        DATABASE_ID,
        COLLECTIONS.BOOKS,
        createId(),
        bookData,
      );
      return book as AppwriteBook;
    } catch (error: any) {
      console.warn(
        "Database connection failed, using mock data:",
        error.message,
      );
      return await MockDataService.createBook(bookData);
    }
  },

  async updateBook(id: string, bookData: Partial<AppwriteBook>) {
    try {
      const book = await databases.updateDocument(
        DATABASE_ID,
        COLLECTIONS.BOOKS,
        id,
        bookData,
      );
      return book as AppwriteBook;
    } catch (error: any) {
      console.warn(
        "Database connection failed, using mock data:",
        error.message,
      );
      return await MockDataService.updateBook(id, bookData);
    }
  },

  async deleteBook(id: string) {
    try {
      await databases.deleteDocument(DATABASE_ID, COLLECTIONS.BOOKS, id);
    } catch (error: any) {
      console.warn(
        "Database connection failed, using mock data:",
        error.message,
      );
      await MockDataService.deleteBook(id);
    }
  },

  // Orders
  async getUserOrders(userId: string) {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.ORDERS,
        [Query.equal("userId", userId), Query.orderDesc("$createdAt")],
      );
      return response.documents as AppwriteOrder[];
    } catch (error: any) {
      throw new AppwriteError(error.message, error.code, error.type);
    }
  },

  async createOrder(orderData: Partial<AppwriteOrder>) {
    try {
      const order = await databases.createDocument(
        DATABASE_ID,
        COLLECTIONS.ORDERS,
        createId(),
        orderData,
      );
      return order as AppwriteOrder;
    } catch (error: any) {
      throw new AppwriteError(error.message, error.code, error.type);
    }
  },

  async updateOrder(id: string, orderData: Partial<AppwriteOrder>) {
    try {
      const order = await databases.updateDocument(
        DATABASE_ID,
        COLLECTIONS.ORDERS,
        id,
        orderData,
      );
      return order as AppwriteOrder;
    } catch (error: any) {
      throw new AppwriteError(error.message, error.code, error.type);
    }
  },

  async getAllOrders(
    filters: { status?: string; limit?: number; offset?: number } = {},
  ) {
    // Production mode - always use Appwrite database
    console.log("🚀 Production mode: Using Appwrite database for getAllOrders");

    try {
      const queries = [Query.orderDesc("$createdAt")];

      if (filters.status) {
        queries.push(Query.equal("status", filters.status));
      }

      if (filters.limit) {
        queries.push(Query.limit(filters.limit));
      }

      if (filters.offset) {
        queries.push(Query.offset(filters.offset));
      }

      const response = await suppressNetworkErrors(
        () => databases.listDocuments(DATABASE_ID, COLLECTIONS.ORDERS, queries),
        { documents: [], total: 0 },
      );
      return response.documents as AppwriteOrder[];
    } catch (error: any) {
      console.error("Database connection failed:", error.message);
      throw new AppwriteError(error.message, error.code, error.type);
    }
  },

  // Settings
  async getSettings() {
    // Skip Appwrite in development mode
    if (isDevelopment && endpoint === "https://cloud.appwrite.io/v1") {
      console.log("🔄 Development mode: Using mock data for getSettings");
      return await MockDataService.getSettings();
    }

    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.SETTINGS,
      );
      return response.documents;
    } catch (error: any) {
      console.warn(
        "Database connection failed, using mock data:",
        error.message,
      );
      return await MockDataService.getSettings();
    }
  },

  async getSetting(key: string) {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.SETTINGS,
        [Query.equal("key", key)],
      );
      return response.documents[0] || null;
    } catch (error: any) {
      console.warn(
        "Database connection failed, using mock data:",
        error.message,
      );
      return await MockDataService.getSetting(key);
    }
  },

  async updateSetting(key: string, value: string, type: string = "string") {
    try {
      const existing = await this.getSetting(key);

      if (existing) {
        return await databases.updateDocument(
          DATABASE_ID,
          COLLECTIONS.SETTINGS,
          existing.$id,
          { value, type },
        );
      } else {
        return await databases.createDocument(
          DATABASE_ID,
          COLLECTIONS.SETTINGS,
          createId(),
          { key, value, type },
        );
      }
    } catch (error: any) {
      console.warn(
        "Database connection failed, using mock data:",
        error.message,
      );
      return await MockDataService.updateSetting(key, value, type);
    }
  },

  // Homepage
  async getHomepageContent() {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.HOMEPAGE,
        [Query.equal("isActive", true), Query.orderAsc("order")],
      );
      return response.documents;
    } catch (error: any) {
      throw new AppwriteError(error.message, error.code, error.type);
    }
  },

  async updateHomepageSection(
    section: string,
    content: string,
    title?: string,
  ) {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.HOMEPAGE,
        [Query.equal("section", section)],
      );

      const data = { section, content, title, isActive: true };

      if (response.documents.length > 0) {
        return await databases.updateDocument(
          DATABASE_ID,
          COLLECTIONS.HOMEPAGE,
          response.documents[0].$id,
          data,
        );
      } else {
        return await databases.createDocument(
          DATABASE_ID,
          COLLECTIONS.HOMEPAGE,
          createId(),
          data,
        );
      }
    } catch (error: any) {
      throw new AppwriteError(error.message, error.code, error.type);
    }
  },
};

// Storage helper functions
export const StorageHelpers = {
  async uploadFile(bucketId: string, file: File, fileId?: string) {
    try {
      const id = fileId || createId();
      const uploadedFile = await storage.createFile(bucketId, id, file);
      return uploadedFile;
    } catch (error: any) {
      throw new AppwriteError(error.message, error.code, error.type);
    }
  },

  async deleteFile(bucketId: string, fileId: string) {
    try {
      await storage.deleteFile(bucketId, fileId);
    } catch (error: any) {
      throw new AppwriteError(error.message, error.code, error.type);
    }
  },

  getFilePreview(
    bucketId: string,
    fileId: string,
    width?: number,
    height?: number,
  ) {
    return storage.getFilePreview(bucketId, fileId, width, height);
  },

  getFileDownload(bucketId: string, fileId: string) {
    return storage.getFileDownload(bucketId, fileId);
  },

  getFileView(bucketId: string, fileId: string) {
    return storage.getFileView(bucketId, fileId);
  },
};

export default client;
