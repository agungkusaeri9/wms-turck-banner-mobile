// components/ApiConfigModal.js
import React, { useEffect, useState } from "react";
import { Modal, View, Text, StyleSheet, ToastAndroid } from "react-native";
import TextInput from "../components/TextInput";
import Button from "../components/Button";
import { theme } from "../core/theme";
import * as SecureStore from "expo-secure-store";
import AuthService from "../services/authService";

export default function ApiConfigModal({ visible, onClose, onSave }) {
  const [host, setHost] = useState({
    value: "http://192.168.245.191:3211",
    error: "",
  });
  const [websocketUrl, setWebsocketUrl] = useState({
    value: "ws://192.168.245.191:3001",
    error: "",
  });

  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchSecureData = async () => {
      try {
        const storedHost = (await SecureStore.getItemAsync("host")) ?? "";
        const storedWebsocket =
          (await SecureStore.getItemAsync("websocketUrl")) ?? "";
        if (storedHost) setHost({ value: storedHost, error: "" });
        if (storedWebsocket)
          setWebsocketUrl({ value: storedWebsocket, error: "" });

        console.log({
          host: storedHost,
          websocketUrl: storedWebsocket,
        });
      } catch (error) {
        console.error("Error fetching secure store data:", error);
      }
    };

    if (visible) {
      fetchSecureData();
    }
  }, [visible]);

  const handleConnect = async () => {
    setIsLoading(true);

    try {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      const result = await AuthService.pingServer(
        host.value,
        websocketUrl.value,
      );

      if (result.code === 200) {
        //  connected
        ToastAndroid.show(
          "Connected to the server successfully.",
          ToastAndroid.CENTER,
        );
        onClose();
      } else {
        ToastAndroid.show(
          "Failed to connect to the server.",
          ToastAndroid.CENTER,
        );
      }
    } catch (error) {
      ToastAndroid.show("Connection failed", ToastAndroid.CENTER);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <Text style={styles.title}>API Configuration</Text>
          <View>
            <TextInput
              label="IP & Port"
              returnKeyType="next"
              value={host.value}
              onChangeText={(text) => setHost({ value: text, error: "" })}
              autoCapitalize="none"
              error={!!host.error}
              errorText={host.error}
              roundness={12}
            />
            <TextInput
              label="WebSocket URL"
              returnKeyType="next"
              value={websocketUrl.value}
              onChangeText={(text) =>
                setWebsocketUrl({ value: text, error: "" })
              }
              autoCapitalize="none"
              error={!!websocketUrl.error}
              errorText={websocketUrl.error}
              roundness={12}
            />
          </View>

          <View style={styles.buttonGroup}>
            <Button
              mode="contained"
              onPress={onClose}
              style={{
                borderRadius: 12,
                flex: 1,
                backgroundColor: theme.colors.secondary,
              }}
            >
              <Text>Cancel</Text>
            </Button>
            <Button
              mode="contained"
              onPress={handleConnect}
              disabled={isLoading}
              style={{ borderRadius: 12, flex: 1 }}
            >
              {isLoading ? (
                <>
                  <Text>Connecting...</Text>
                </>
              ) : (
                <Text>Connect Now</Text>
              )}
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "#070404AA",
    justifyContent: "center",
    alignItems: "center",
  },
  modal: {
    width: "90%",
    padding: 20,
    backgroundColor: "#fff",
    borderRadius: 10,
  },
  title: {
    fontWeight: "bold",
    fontSize: 18,
    marginBottom: 10,
  },
  buttonGroup: {
    flexDirection: "row",
    // flex: 1,
    justifyContent: "space-between",
    gap: 20,
    marginTop: 10,
  },
  //   input: {
  //     borderBottomWidth: 1,
  //     marginBottom: 15,
  //     padding: 8,
  //   },
});
