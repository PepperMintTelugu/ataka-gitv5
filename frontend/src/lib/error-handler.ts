// Network error suppression wrapper for production
export async function suppressNetworkErrors<T>(
  operation: () => Promise<T>,
  fallback: T,
): Promise<T> {
  try {
    return await operation();
  } catch (error: any) {
    // Suppress common network errors that occur when Appwrite isn't configured
    if (
      error?.message?.includes("Failed to fetch") ||
      error?.message?.includes("NetworkError") ||
      error?.message?.includes("ERR_NETWORK") ||
      error?.name === "AppwriteException" ||
      error?.name === "AppwriteError" ||
      error?.code === "NETWORK_ERROR"
    ) {
      console.log("🔄 Network operation failed - using fallback");
      return fallback;
    }

    // For non-network errors, still throw them
    throw error;
  }
}

export function isNetworkError(error: any): boolean {
  return (
    error?.message?.includes("Failed to fetch") ||
    error?.message?.includes("NetworkError") ||
    error?.message?.includes("ERR_NETWORK") ||
    error?.name === "AppwriteException" ||
    error?.name === "AppwriteError" ||
    error?.code === "NETWORK_ERROR"
  );
}

export function createSafeApiWrapper<T extends any[], R>(
  apiFunction: (...args: T) => Promise<R>,
  fallback: R,
) {
  return async (...args: T): Promise<R> => {
    return suppressNetworkErrors(() => apiFunction(...args), fallback);
  };
}
