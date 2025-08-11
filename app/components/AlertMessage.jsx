import React from "react";
import { View, Text, StyleSheet } from "react-native";

export default function AlertMessage({
  show,
  title,
  message,
  type = "success",
}) {
  if (!show) return null;
  return (
    <View
      style={[
        styles.container,
        type === "success" ? styles.success : styles.error,
      ]}
    >
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 60,
    left: 20,
    right: 20,
    zIndex: 999,
    padding: 16,
    borderRadius: 8,
    elevation: 4,
  },
  success: {
    backgroundColor: "#4CAF50",
  },
  error: {
    backgroundColor: "#F44336",
  },
  title: {
    color: "#fff",
    fontWeight: "bold",
    marginBottom: 4,
    fontSize: 16,
  },
  message: {
    color: "#fff",
    fontSize: 14,
  },
});
