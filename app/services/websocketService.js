// services/websocketService.js
import { ToastAndroid } from "react-native";
import { getApiConfig } from "../utils/secureStore";

class WebSocketService {
  constructor() {
    this.socket = null;
    this.url = null;
    this.isConnecting = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 3000; // 3 seconds
    this.listeners = {
      onStatusChange: [],
      onMessage: [],
      onError: [],
    };
  }

  // Add event listeners
  addEventListener(event, callback) {
    if (this.listeners[event]) {
      this.listeners[event].push(callback);
    }
  }

  // Remove event listeners
  removeEventListener(event, callback) {
    if (this.listeners[event]) {
      this.listeners[event] = this.listeners[event].filter(
        (cb) => cb !== callback
      );
    }
  }

  // Notify all listeners for an event
  notifyListeners(event, data) {
    if (this.listeners[event]) {
      this.listeners[event].forEach((callback) => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in ${event} listener:`, error);
        }
      });
    }
  }

  // Get current connection status
  getStatus() {
    if (!this.socket) return "disconnected";
    switch (this.socket.readyState) {
      case WebSocket.CONNECTING:
        return "connecting";
      case WebSocket.OPEN:
        return "connected";
      case WebSocket.CLOSING:
        return "disconnecting";
      case WebSocket.CLOSED:
        return "disconnected";
      default:
        return "disconnected";
    }
  }

  // Connect to WebSocket
  async connect() {
    if (this.isConnecting || this.getStatus() === "connected") {
      console.log("WebSocket already connecting or connected");
      return;
    }

    // Get WebSocket URL from SecureStore if not set
    if (!this.url) {
      try {
        const config = await getApiConfig();
        this.url = config.websocketUrl;
        console.log("WebSocket URL from config:", this.url);
      } catch (error) {
        console.error("Error getting WebSocket URL from config:", error);
        this.notifyListeners("onStatusChange", "error");
        this.notifyListeners("onError", "Failed to get WebSocket URL");
        return;
      }
    }

    if (!this.url) {
      console.error("No WebSocket URL available");
      this.notifyListeners("onStatusChange", "error");
      this.notifyListeners("onError", "No WebSocket URL configured");
      return;
    }

    this.isConnecting = true;
    this.notifyListeners("onStatusChange", "connecting");

    try {
      console.log("Connecting to WebSocket:", this.url);
      this.socket = new WebSocket(this.url);

      this.socket.onopen = () => {
        console.log("WebSocket connected successfully");
        this.isConnecting = false;
        this.reconnectAttempts = 0;
        this.notifyListeners("onStatusChange", "connected");
        ToastAndroid.show("WebSocket Connected!", ToastAndroid.SHORT);
      };

      this.socket.onmessage = (event) => {
        console.log("WebSocket message received:", event.data);
        try {
          const data = JSON.parse(event.data);
          this.notifyListeners("onMessage", data);
        } catch (error) {
          console.log("Raw WebSocket message:", event.data);
          this.notifyListeners("onMessage", { raw: event.data });
        }
      };

      this.socket.onclose = (event) => {
        console.log("WebSocket closed:", event.code, event.reason);
        this.isConnecting = false;
        this.socket = null;

        const reason = event.reason || "Unknown reason";
        this.notifyListeners("onStatusChange", "disconnected");
        this.notifyListeners("onError", `Connection closed: ${reason}`);

        // Auto reconnect if not manually disconnected
        if (
          event.code !== 1000 &&
          this.reconnectAttempts < this.maxReconnectAttempts
        ) {
          this.attemptReconnect();
        }
      };

      this.socket.onerror = (error) => {
        console.error("WebSocket error:", error);
        this.isConnecting = false;
        this.notifyListeners("onStatusChange", "error");
        this.notifyListeners("onError", "Connection failed");
        ToastAndroid.show("WebSocket Connection Failed!", ToastAndroid.SHORT);
      };
    } catch (error) {
      console.error("Error creating WebSocket:", error);
      this.isConnecting = false;
      this.notifyListeners("onStatusChange", "error");
      this.notifyListeners("onError", error.message);
    }
  }

  // Attempt to reconnect
  attemptReconnect() {
    this.reconnectAttempts++;
    console.log(
      `Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})`
    );

    setTimeout(() => {
      if (this.getStatus() === "disconnected") {
        this.connect();
      }
    }, this.reconnectDelay);
  }

  // Disconnect WebSocket
  disconnect() {
    if (this.socket) {
      this.socket.close(1000, "Manual disconnect");
      this.socket = null;
    }
    this.isConnecting = false;
    this.reconnectAttempts = 0;
    this.notifyListeners("onStatusChange", "disconnected");
  }

  // Send message
  send(message) {
    if (this.getStatus() === "connected" && this.socket) {
      try {
        const messageStr =
          typeof message === "string" ? message : JSON.stringify(message);
        this.socket.send(messageStr);
        console.log("WebSocket message sent:", messageStr);
        return true;
      } catch (error) {
        console.error("Error sending WebSocket message:", error);
        this.notifyListeners("onError", "Failed to send message");
        return false;
      }
    } else {
      console.warn("WebSocket not connected, cannot send message");
      this.notifyListeners("onError", "WebSocket not connected");
      return false;
    }
  }

  // Update WebSocket URL
  updateUrl(url) {
    this.url = url;
  }

  // Get current URL
  getUrl() {
    return this.url;
  }
}

// Create singleton instance
const websocketService = new WebSocketService();

export default websocketService;
