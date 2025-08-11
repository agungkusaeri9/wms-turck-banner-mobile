import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  ToastAndroid,
  StyleSheet,
  Platform,
  Modal,
  TextInput,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import MainLayout from "../layouts/MainLayout";
import Header from "../components/Header";
import { checkQrCode, stockInCreate } from "../services/apiService";
import * as Speech from "expo-speech";
import { Ionicons } from "@expo/vector-icons";
import * as SecureStore from "expo-secure-store";

const speak = (text, options) => {
  Speech.stop();
  Speech.speak(text, options);
};

export default function StockInScreen({ navigation }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [step, setStep] = useState("part"); // 'part' | 'rack' | 'done'
  const [isLoading, setIsLoading] = useState(false);
  const socketRef = useRef(null);
  const [wsData, setWsData] = useState(null);
  const [isStockInSuccess, setIsStockInSuccess] = useState(false);
  const [lastStockInTime, setLastStockInTime] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [websocketUrl, setWebsocketUrl] = useState("");

  const [partDetail, setPartDetail] = useState({
    code: "-",
    description: "-",
    specification: "-",
    rackCode: "-",
    quantity: null,
    device_id: null,
  });
  const [rackDetail, setRackDetail] = useState({ code: "-" });
  const [kanbanCode, setKanbanCode] = useState(null);

  const [alert, setAlert] = useState({
    show: false,
    title: "",
    message: "",
    type: "success", // 'success' | 'error'
  });

  const [scanType, setScanType] = useState("qr"); // 'qr' atau 'barcode'
  const [scanInput, setScanInput] = useState("");
  const inputRef = useRef(null);

  const showAlert = (type, title, message) => {
    setAlert({ show: true, title, message, type });
    speak(message, { language: "id-ID" });
    setTimeout(() => {
      setAlert((a) => ({ ...a, show: false }));
    }, 3000);
  };

  // Ambil scanType dari SecureStore saat mount
  useEffect(() => {
    (async () => {
      const storedType = await SecureStore.getItemAsync("scan_type");
      const websocket = await SecureStore.getItemAsync("websocket_url");
      setWebsocketUrl(websocket);
      if (storedType === "barcode" || storedType === "qr") {
        setScanType(storedType);
      }
    })();
  }, []);

  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: true,
      title: "Stock In",
      headerStyle: { backgroundColor: "black" },
      headerTintColor: "#fff",
      headerTitleStyle: { fontWeight: "bold" },
    });
  }, [navigation]);

  // Step 1: Scan Part
  const handleScanPart = async ({ data }) => {
    if (!data) return;
    setIsLoading(true);
    try {
      const socket = new WebSocket(websocketUrl);
      socketRef.current = socket;
      socket.onopen = () => {
        socket.send(
          JSON.stringify({
            action: "subscribe",
            topic: "stock-in",
          })
        );
        console.log("Successfully subscribed stock in to web socket");
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          setWsData(data);
          console.log("data :", data);
        } catch (e) {
          console.log("Invalid WS data stock in ", event.data);
        }
      };
      socket.onerror = (error) => {
        console.log("WebSocket stock in error:", error);
      };
      socket.onclose = () => {
        console.log("WebSocket stock in closed");
      };

      setKanbanCode(data);
      const response = await checkQrCode(data);
      const d = response.data;
      setPartDetail({
        code: d.code,
        description: d.description,
        specification: d.specification,
        rackCode: d.rack.code,
        quantity: d.stock_in_quantity,
        device_id: d.rack.device_id || null,
      });
      showAlert(
        "success",
        "Berhasil",
        "Scan Material Berhasil. Selanjutnya Scan Rak"
      );
      setStep("rack");
      setTimeout(() => setIsLoading(false), 2000);
      return;
    } catch (e) {
      speak(`${e?.message}`, { language: "id-ID" });
      showAlert("error", "Gagal", e?.message || "Terjadi kesalahan");
      setIsLoading(false);
    }
  };

  // Step 2: Scan Rack
  const handleScanRack = ({ data }) => {
    if (!data) return;
    setIsLoading(true);
    if (data !== partDetail.rackCode) {
      // speak(`Rak Salah!`, { language: "id-ID" });
      // showAlert("error", "Gagal", "Rak salah");
      setTimeout(() => setIsLoading(false), 2000);
      return;
    }
    setRackDetail({ code: data });
    setTimeout(() => {
      setIsLoading(false);
      handleStockInCreate(); // langsung stock in
    }, 2000);
  };

  // Step 3: Submit
  const handleStockInCreate = async () => {
    if (isSubmitting) return; // Cegah double submit
    setIsSubmitting(true);
    setIsLoading(true);
    try {
      await stockInCreate(partDetail.code);
      setKanbanCode(null);
      setPartDetail({
        code: "-",
        description: "-",
        specification: "-",
        rackCode: "-",
        quantity: null,
        device_id: null,
      });
      setRackDetail({ code: "-" });
      setStep("part");
      setIsStockInSuccess(true);
      showAlert("success", "Berhasil", "Stock In berhasil dilakukan.");
      // speak(`Stock In berhasil.`, { language: "id-ID" });
    } catch (e) {
      speak(`Stock In gagal ${e.message}.`, { language: "id-ID" });
      showAlert("error", "Gagal", e?.message || "Terjadi kesalahan");
      handleRefresh();
    } finally {
      setIsLoading(false);
      setIsSubmitting(false);
    }
  };

  // Fungsi reset/refresh
  const handleRefresh = () => {
    setKanbanCode(null);
    setPartDetail({
      code: "-",
      description: "-",
      specification: "-",
      rackCode: "-",
      quantity: null,
      device_id: null,
    });
    setRackDetail({ code: "-" });
    setStep("part");
    setIsLoading(false);
  };

  useEffect(() => {
    if (wsData && wsData.payload) {
      if (wsData.payload.device_id == partDetail.device_id) {
        const now = Date.now();
        if (now - lastStockInTime > 5000 && !isSubmitting) {
          handleStockInCreate();
          setLastStockInTime(now);
          return;
        }
        return;
      } else {
        if (partDetail.device_id) {
          // rack salah
          // speak(`Rak Salah!`, { language: "id-ID" });
          // showAlert("error", "Gagal", "Rak salah");

          setTimeout(() => setIsLoading(false), 2000);
          return;
        }
      }
    }
  }, [wsData, isStockInSuccess]);

  // Auto focus input barcode jika scanType barcode dan step berubah
  useEffect(() => {
    if (scanType === "barcode" && inputRef.current) {
      inputRef.current.focus();
    }
  }, [scanType, step]);

  if (!permission) return <View />;
  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text>We need your permission to show the camera</Text>
        <TouchableOpacity
          onPress={requestPermission}
          style={{ backgroundColor: "green", padding: 10, borderRadius: 5 }}
        >
          <Text style={{ color: "#fff" }}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <MainLayout>
      {/* <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 10,
          marginTop: 10,
          marginBottom: 10,
        }}
      >
        <Text style={{ fontSize: 22, fontWeight: "bold", color: "#1976d2" }}>
          Stock In - Scan QR
        </Text>
        <TouchableOpacity onPress={handleRefresh} disabled={isLoading}>
          <Text style={{ fontSize: 22 }}>{isLoading ? "⏳" : "🔄"}</Text>
        </TouchableOpacity>
      </View> */}
      <View style={styles.container}>
        {/* Pilihan tipe scan */}
        <View
          style={{
            flexDirection: "row",
            marginBottom: 12,
            gap: 3,
            justifyContent: "center",
          }}
        >
          <TouchableOpacity
            style={[
              styles.scanTypeBtn,
              scanType === "qr" && styles.scanTypeBtnActive,
            ]}
            onPress={() => setScanType("qr")}
          >
            <Text
              style={
                scanType === "qr"
                  ? styles.scanTypeTextActive
                  : styles.scanTypeText
              }
            >
              Camera
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.scanTypeBtn,
              scanType === "barcode" && styles.scanTypeBtnActive,
            ]}
            onPress={() => setScanType("barcode")}
          >
            <Text
              style={
                scanType === "barcode"
                  ? styles.scanTypeTextActive
                  : styles.scanTypeText
              }
            >
              Scanner
            </Text>
          </TouchableOpacity>
        </View>
        {/* Card Area Scan */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            {step === "part"
              ? scanType === "qr"
                ? "Scan QR Part"
                : "Scan Barcode Part"
              : step === "rack"
              ? scanType === "qr"
                ? "Scan QR Rack"
                : "Scan Barcode Rack"
              : "Konfirmasi"}
          </Text>
          {/* Jika scanType barcode, tampilkan input */}
          {scanType === "barcode" && (
            <TextInput
              ref={inputRef}
              value={scanInput}
              onChangeText={(text) => {
                setScanInput(text);
                if (text.length > 2) {
                  // minimal panjang barcode
                  if (step === "part") {
                    handleScanPart({ data: text });
                    setTimeout(() => setScanInput(""), 1000); // jeda 1 detik baru reset input
                  } else if (step === "rack") {
                    handleScanRack({ data: text });
                    setTimeout(() => setScanInput(""), 1000); // tambahkan delay juga di sini
                  }
                }
              }}
              style={{
                borderWidth: 1,
                borderColor: "#1976d2",
                borderRadius: 8,
                padding: 10,
                marginBottom: 10,
                width: 220,
                fontSize: 18,
                textAlign: "center",
                backgroundColor: "#f9f9f9",
              }}
              placeholder={
                step === "part" ? "Scan Barcode Part" : "Scan Barcode Rack"
              }
              autoFocus={true}
              blurOnSubmit={false}
              keyboardType="default"
            />
          )}
          {/* Jika scanType qr, tampilkan kamera */}
          {scanType === "qr" && (step === "part" || step === "rack") && (
            <CameraView
              style={styles.camera}
              barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
              onBarcodeScanned={
                isLoading
                  ? undefined
                  : step === "part"
                  ? handleScanPart
                  : handleScanRack
              }
            />
          )}
          {/* {step === "done" && false && (
            <TouchableOpacity
              style={styles.submitBtn}
              onPress={handleStockInCreate}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.submitBtnText}>Set Selesai</Text>
              )}
            </TouchableOpacity>
          )} */}
        </View>

        {/* Card Detail Produk */}
        <View style={styles.detailCard}>
          <Text style={styles.detailTitle}>Detail Produk</Text>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Description</Text>
            <Text style={styles.detailValue}>{partDetail.description}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Specification</Text>
            <Text style={styles.detailValue}>{partDetail.specification}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Rack Code</Text>
            <Text style={styles.detailValue}>{partDetail.rackCode}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Quantity</Text>
            <Text style={styles.detailValue}>{partDetail.quantity}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Rack QR</Text>
            <Text style={styles.detailValue}>{rackDetail.code}</Text>
          </View>
        </View>
      </View>
      {alert.show && (
        <Modal
          transparent
          animationType="fade"
          visible={alert.show}
          onRequestClose={() => setAlert((a) => ({ ...a, show: false }))}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: "rgba(0,0,0,0.3)",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <View
              style={{
                backgroundColor: "#fff",
                borderRadius: 16,
                padding: 24,
                minWidth: 250,
                alignItems: "center",
                borderColor: alert.type === "success" ? "#2e7d32" : "#c62828",
                borderWidth: 2,
              }}
            >
              {alert.type === "success" ? (
                <Ionicons
                  name="checkmark-circle"
                  size={48}
                  color="#2e7d32"
                  style={{ marginBottom: 8 }}
                />
              ) : (
                <Ionicons
                  name="close-circle"
                  size={48}
                  color="#c62828"
                  style={{ marginBottom: 8 }}
                />
              )}
              <Text
                style={{
                  fontSize: 20,
                  fontWeight: "bold",
                  color: alert.type === "success" ? "#2e7d32" : "#c62828",
                  marginBottom: 8,
                }}
              >
                {alert.title}
              </Text>
              <Text
                style={{ fontSize: 16, color: "#333", textAlign: "center" }}
              >
                {alert.message}
              </Text>
            </View>
          </View>
        </Modal>
      )}
    </MainLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: "#f6f8fa",
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 12,
    color: "#333",
  },
  camera: {
    width: 250,
    height: 250,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#000",
    marginBottom: 10,
  },
  submitBtn: {
    backgroundColor: "#007bff",
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 10,
  },
  submitBtnText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
  detailCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  detailTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 10,
    color: "#333",
  },
  detailRow: {
    flexDirection: "row",
    marginBottom: 6,
  },
  detailLabel: {
    width: 110,
    fontWeight: "bold",
    color: "#555",
  },
  detailValue: {
    flex: 1,
    color: "#222",
  },
  scanTypeBtn: {
    padding: 12,
    borderWidth: 1,
    borderColor: "#1976d2",
    borderRadius: 8,
  },
  scanTypeBtnActive: {
    backgroundColor: "#1976d2",
  },
  scanTypeText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#1976d2",
  },
  scanTypeTextActive: {
    color: "#fff",
  },
});
