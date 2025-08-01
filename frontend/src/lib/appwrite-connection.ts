// Appwrite connection testing utility
import { account } from "./appwrite";

let connectionStatus: "unknown" | "connected" | "disconnected" = "unknown";
let lastConnectionTest = 0;
const CONNECTION_TEST_INTERVAL = 30000; // 30 seconds

export async function testAppwriteConnection(): Promise<boolean> {
  const now = Date.now();

  // Cache connection status for 30 seconds to avoid too many requests
  if (
    connectionStatus !== "unknown" &&
    now - lastConnectionTest < CONNECTION_TEST_INTERVAL
  ) {
    return connectionStatus === "connected";
  }

  try {
    // Simple test - try to get account info (will fail gracefully if no session)
    await account.get();
    connectionStatus = "connected";
    lastConnectionTest = now;
    return true;
  } catch (error: any) {
    if (
      error?.message?.includes("Failed to fetch") ||
      error?.name === "AppwriteException"
    ) {
      connectionStatus = "disconnected";
      lastConnectionTest = now;
      console.log("Appwrite service not accessible - running in offline mode");
      return false;
    }

    // If it's just "User (role: guests) missing scope (account)"
    // that means Appwrite is accessible but no user is logged in
    if (error?.message?.includes("missing scope")) {
      connectionStatus = "connected";
      lastConnectionTest = now;
      return true;
    }

    connectionStatus = "disconnected";
    lastConnectionTest = now;
    return false;
  }
}

export function getConnectionStatus():
  | "unknown"
  | "connected"
  | "disconnected" {
  return connectionStatus;
}

export function isAppwriteAvailable(): boolean {
  return connectionStatus === "connected";
}

// Test connection on module load
testAppwriteConnection();
