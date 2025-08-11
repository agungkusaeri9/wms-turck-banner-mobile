// hooks/useWebSocket.js
import { useState, useEffect, useCallback } from "react";
import websocketService from "../services/websocketService";

export const useWebSocket = () => {
  const [status, setStatus] = useState("disconnected");
  const [error, setError] = useState("");
  const [lastMessage, setLastMessage] = useState(null);

  // Status change handler
  const handleStatusChange = useCallback((newStatus) => {
    setStatus(newStatus);
    if (newStatus === "connected") {
      setError("");
    }
  }, []);

  // Error handler
  const handleError = useCallback((errorMessage) => {
    setError(errorMessage);
  }, []);

  // Message handler
  const handleMessage = useCallback((message) => {
    setLastMessage(message);
  }, []);

  // Connect to WebSocket
  const connect = useCallback(async () => {
    await websocketService.connect();
  }, []);

  // Disconnect from WebSocket
  const disconnect = useCallback(() => {
    websocketService.disconnect();
  }, []);

  // Send message
  const sendMessage = useCallback((message) => {
    return websocketService.send(message);
  }, []);

  // Update URL
  const updateUrl = useCallback((url) => {
    websocketService.updateUrl(url);
  }, []);

  // Get current URL
  const getUrl = useCallback(() => {
    return websocketService.getUrl();
  }, []);

  // Setup event listeners
  useEffect(() => {
    // Add event listeners
    websocketService.addEventListener("onStatusChange", handleStatusChange);
    websocketService.addEventListener("onError", handleError);
    websocketService.addEventListener("onMessage", handleMessage);

    // Set initial status
    setStatus(websocketService.getStatus());

    // Cleanup function
    return () => {
      websocketService.removeEventListener(
        "onStatusChange",
        handleStatusChange
      );
      websocketService.removeEventListener("onError", handleError);
      websocketService.removeEventListener("onMessage", handleMessage);
    };
  }, [handleStatusChange, handleError, handleMessage]);

  return {
    status,
    error,
    lastMessage,
    connect,
    disconnect,
    sendMessage,
    updateUrl,
    getUrl,
    isConnected: status === "connected",
    isConnecting: status === "connecting",
  };
};
