// Test setup file for vitest
import { expect, afterEach } from "vitest";

// Mock environment variables
Object.defineProperty(import.meta, "env", {
  value: {
    VITE_APPWRITE_ENDPOINT: "https://cloud.appwrite.io/v1",
    VITE_APPWRITE_PROJECT_ID: "test-project",
    VITE_DEBUG: "true",
    NODE_ENV: "test",
  },
  writable: true,
});

// Mock window.fetch for tests
global.fetch =
  global.fetch ||
  ((() =>
    Promise.resolve({
      json: () => Promise.resolve({}),
      text: () => Promise.resolve(""),
    })) as any);

// Clean up after each test
afterEach(() => {
  // Cleanup if needed
});
