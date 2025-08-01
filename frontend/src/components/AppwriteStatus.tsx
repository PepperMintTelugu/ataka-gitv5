import React, { useState, useEffect } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  testAppwriteConnection,
  getConnectionStatus,
} from "@/lib/appwrite-connection";
import { AlertTriangle, CheckCircle, Wifi, WifiOff } from "lucide-react";

export function AppwriteStatus() {
  const [status, setStatus] = useState<
    "unknown" | "connected" | "disconnected"
  >("unknown");
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const checkConnection = async () => {
      await testAppwriteConnection();
      const currentStatus = getConnectionStatus();
      setStatus(currentStatus);

      // Only show the status if disconnected for more than a few seconds
      if (currentStatus === "disconnected") {
        setTimeout(() => {
          if (getConnectionStatus() === "disconnected") {
            setIsVisible(true);
          }
        }, 3000);
      } else {
        setIsVisible(false);
      }
    };

    checkConnection();

    // Check connection every 30 seconds
    const interval = setInterval(checkConnection, 30000);
    return () => clearInterval(interval);
  }, []);

  if (!isVisible || status === "connected") {
    return null;
  }

  if (status === "disconnected") {
    return (
      <Alert className="fixed top-4 right-4 w-auto max-w-md z-50 border-yellow-200 bg-yellow-50">
        <AlertTriangle className="h-4 w-4 text-yellow-600" />
        <AlertDescription className="text-yellow-800">
          <div className="flex items-center justify-between">
            <span>Backend service temporarily unavailable</span>
            <Badge variant="outline" className="ml-2">
              <WifiOff className="w-3 h-3 mr-1" />
              Offline Mode
            </Badge>
          </div>
          <div className="text-xs mt-1 text-yellow-600">
            You can still browse and add items to cart. Data will sync when
            service is restored.
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  return null;
}

export function AppwriteStatusBadge() {
  const [status, setStatus] = useState<
    "unknown" | "connected" | "disconnected"
  >("unknown");

  useEffect(() => {
    const checkConnection = async () => {
      await testAppwriteConnection();
      setStatus(getConnectionStatus());
    };

    checkConnection();
    const interval = setInterval(checkConnection, 30000);
    return () => clearInterval(interval);
  }, []);

  if (status === "unknown") {
    return null;
  }

  const isConnected = status === "connected";

  return (
    <Badge
      variant={isConnected ? "default" : "secondary"}
      className={`${isConnected ? "bg-green-100 text-green-800 border-green-200" : "bg-gray-100 text-gray-600 border-gray-200"}`}
    >
      {isConnected ? (
        <>
          <CheckCircle className="w-3 h-3 mr-1" />
          Online
        </>
      ) : (
        <>
          <WifiOff className="w-3 h-3 mr-1" />
          Offline
        </>
      )}
    </Badge>
  );
}
