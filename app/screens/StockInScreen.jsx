import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ToastAndroid,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import MainLayout from "../layouts/MainLayout";
import * as Speech from "expo-speech";
import { Ionicons } from "@expo/vector-icons";
import * as SecureStore from "expo-secure-store";
import materialService from "../services/materialService";
import stockInService from "../services/stockInService";
import { theme } from "../core/theme";

const speak = (text, options) => {
  Speech.stop();
  Speech.speak(text, options);
};

/* ---------- Reusable Scan Modal (JS) ---------- */
function ScanModal({ visible, mode, title, loading, onClose, onScan }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanInput, setScanInput] = useState("");
  const firedRef = useRef(false);

  useEffect(() => {
    if (visible) {
      firedRef.current = false;
      setScanInput("");
    }
  }, [visible]);

  const handleBarcodeScanned = ({ data }) => {
    if (!data || firedRef.current) return;
    firedRef.current = true;
    onScan(String(data));
    setTimeout(() => (firedRef.current = false), 1200);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalBackdrop}>
        <View style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{title}</Text>
            <TouchableOpacity onPress={onClose} style={styles.iconBtn}>
              <Ionicons name="close" size={22} />
            </TouchableOpacity>
          </View>

          {mode === "qr" ? (
            <View style={{ width: "100%" }}>
              {!permission ? (
                <View style={styles.permissionBox}>
                  <ActivityIndicator />
                </View>
              ) : !permission.granted ? (
                <View style={styles.permissionBox}>
                  <Text style={{ textAlign: "center", marginBottom: 12 }}>
                    Aplikasi butuh izin kamera untuk memindai QR.
                  </Text>
                  <TouchableOpacity
                    style={styles.primaryBtn}
                    onPress={requestPermission}
                  >
                    <Text style={styles.primaryBtnText}>Izinkan Kamera</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.modalCameraWrapper}>
                  <CameraView
                    style={{ flex: 1 }}
                    barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
                    onBarcodeScanned={loading ? undefined : handleBarcodeScanned}
                  />
                </View>
              )}
            </View>
          ) : (
            <KeyboardAvoidingView
              behavior={Platform.OS === "ios" ? "padding" : undefined}
              style={{ width: "100%" }}
            >
              <Text style={styles.helperText}>
                Arahkan scanner fisik ke kolom ini, atau ketik manual barcode.
              </Text>
              <TextInput
                value={scanInput}
                onChangeText={(t) => {
                  setScanInput(t);
                  if (t.length >= 3) {
                    onScan(t);
                    setScanInput("");
                  }
                }}
                autoFocus
                placeholder="Masukkan / Scan Barcode"
                style={styles.barcodeInput}
                blurOnSubmit={false}
              />
            </KeyboardAvoidingView>
          )}
        </View>
      </View>
    </Modal>
  );
}

/* ---------------- Main Screen (JS) ---------------- */
export default function StockInScreen({ navigation }) {
  const [step, setStep] = useState("part"); // 'part' | 'rack' | 'done'
  const [isLoading, setIsLoading] = useState(false);
  const socketRef = useRef(null);
  const [wsData, setWsData] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastStockInTime, setLastStockInTime] = useState(0);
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

  const [scanType, setScanType] = useState("qr"); // 'qr' | 'barcode'
  const [showScanModal, setShowScanModal] = useState(false);

  const [alert, setAlert] = useState({
    show: false,
    title: "",
    message: "",
    type: "success",
  });

  const showAlert = (type, title, message) => {
    setAlert({ show: true, title, message, type });
    speak(message, { language: "id-ID" });
    setTimeout(() => setAlert((a) => ({ ...a, show: false })), 2500);
  };

  useEffect(() => {
    (async () => {
      const storedType = await SecureStore.getItemAsync("scan_type");
      const websocket = await SecureStore.getItemAsync("websocketUrl");
      setWebsocketUrl(websocket || "");
      if (storedType === "barcode" || storedType === "qr")
        setScanType(storedType);
    })();
  }, []);

  useEffect(() => {
    navigation.setOptions({
      headerShown: true,
      title: "Stock In",
      headerStyle: { backgroundColor: theme.colors.navbarPrimary },
      headerTintColor: "#fff",
      headerTitleStyle: { fontWeight: "bold" },
    });
  }, [navigation]);

  /* --------- Scan handlers --------- */
  const subscribeSocketOnce = () => {
    if (!websocketUrl || socketRef.current) return;
    const socket = new WebSocket(websocketUrl);
    socketRef.current = socket;

    socket.onopen = () => {
      socket.send(JSON.stringify({ action: "subscribe", topic: "stock-in" }));
    };
    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        setWsData(data);
      } catch {}
    };
    socket.onerror = () => {};
    socket.onclose = () => {
      socketRef.current = null;
    };
  };

  const handleScanPart = async (payload) => {
    if (!payload) return;
    setIsLoading(true);
    try {
      subscribeSocketOnce();

      const response = await materialService.checkQrCode(
        payload,
        (turnOn = true)
      );
      const d = response.data;

      // if (d.stock_in_quantity < 1) {
      //   showAlert("error", "Gagal", "Stok Material tidak tersedia");
      //   return;
      // }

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
        "Scan Material Berhasil. Selanjutnya scan Rak."
      );
      setStep("rack");
      setShowScanModal(false); // Tutup hanya ketika scan sukses
    } catch (e) {
      // console.log("error", e);
      speak(`${e?.message}`, { language: "id-ID" });
      ToastAndroid.showWithGravity(e?.message || "Terjadi kesalahan", ToastAndroid.LONG, ToastAndroid.TOP);
    } finally {
      console.log("test 1 part", partDetail);
      console.log("test 1 rack", rackDetail);
      setIsLoading(false);
    }
  };

  const handleScanRack = async (payload) => {
    if (!payload) return;
    setIsLoading(true);

    if (payload !== partDetail.rackCode) {
      setIsLoading(false);
      speak("Rak salah", { language: "id-ID" });
      ToastAndroid.showWithGravity("Rak salah", ToastAndroid.SHORT, ToastAndroid.TOP);
      return;
    }
    try {
      setRackDetail({ code: payload });
      await handleStockInCreate(); // lanjut submit
      setShowScanModal(false); // Tutup hanya ketika proses submit sukses
    } catch (e) {
      // console.log("error disini", e);
      speak(`${e?.message}`, { language: "id-ID" });
      ToastAndroid.showWithGravity(e?.message || "Terjadi kesalahan", ToastAndroid.LONG, ToastAndroid.TOP);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStockInCreate = async () => {
    setWsData(null);
    // console.log("[CREATE] enter handleStockInCreate");
    if (isSubmitting) {
      // console.log("[CREATE] early return: isSubmitting=true");
      return;
    }

    setIsSubmitting(true);
    setIsLoading(true);

    try {
      // console.log("[CREATE] partDetail =", JSON.stringify(partDetail));
      // console.log("[CREATE] typeof stockInService =", typeof stockInService);
      // console.log(
      //   "[CREATE] methods on stockInService =",
      //   Object.keys(stockInService || {})
      // );
      // console.log(
      //   "[CREATE] typeof stockInService.create =",
      //   typeof stockInService?.create
      // );
      console.log("Rack Detail", rackDetail);
      console.log("Part Detail", partDetail);
      // if (
      //   (!partDetail?.code && rackDetail.code === "-") ||
      //   rackDetail.code === ""
      // ) {
      //   throw new Error("Kode material kosong. Ulangi scan material.");
      //   // return;
      // }

      // DEBUG: kalau create bukan function, langsung errorin di sini
      if (typeof stockInService?.create !== "function") {
        throw new Error(
          "stockInService.create is not a function (cek import/export)."
        );
      }

      // console.log("[CREATE] calling API with code =", partDetail.code);
      const responseCreate = await stockInService.create(partDetail.code);

      // console.log("[CREATE] responseCreate.status =", responseCreate?.status);
      // console.log(
      //   "[CREATE] responseCreate.data =",
      //   JSON.stringify(responseCreate?.data)
      // );

      // reset state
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

      showAlert("success", "Berhasil", "Stock In berhasil dilakukan.");
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
      handleRefresh();
    } catch (e) {
      // LOG LENGKAP
      // console.log("[CREATE][ERROR] message =", e?.message);
      // console.log("[CREATE][ERROR] status =", e?.response?.status);
      // console.log(
      //    "[CREATE][ERROR] data   =",
      //   JSON.stringify(e?.response?.data)
      // );
      // console.log("[CREATE][ERROR] stack  =", e?.stack);

      speak(`Stock In gagal ${e?.message ?? ""}.`, { language: "id-ID" });
      showAlert(
        "error",
        "Gagal",
        e?.response?.data?.message || e?.message || "Terjadi kesalahan"
      );
      handleRefresh();
    } finally {
      //  console.log("[CREATE] finally: reset loading/submitting");
      setIsLoading(false);
      setIsSubmitting(false);
      // console.log("Step : ", step);
    }
  };

  // const handleStockInCreate = async () => {
  //   console.log("handleStockInCreate");
  //   if (isSubmitting) return;
  //   setIsSubmitting(true);
  //   setIsLoading(true);
  //   try {
  //     console.log("partDetail.code", partDetail.code);
  //     const responseCreate = await stockInService.create(partDetail.code);
  //     console.log("responseCreate", responseCreate);

  //     // reset state
  //     setPartDetail({
  //       code: "-",
  //       description: "-",
  //       specification: "-",
  //       rackCode: "-",
  //       quantity: null,
  //       device_id: null,
  //     });
  //     setRackDetail({ code: "-" });
  //     setStep("part");

  //     showAlert("success", "Berhasil", "Stock In berhasil dilakukan.");
  //   } catch (e) {
  //     console.log("error disini 2", e);
  //     speak(`Stock In gagal ${e.message}.`, { language: "id-ID" });
  //     showAlert("error", "Gagal", e?.message || "Terjadi kesalahan");
  //     handleRefresh();
  //   } finally {
  //     setIsLoading(false);
  //     setIsSubmitting(false);
  //   }
  // };

  const handleRefresh = () => {
    setPartDetail({
      code: "-",
      description: "-",
      specification: "-",
      rackCode: "-",
      quantity: null,
      device_id: null,
    });
    setRackDetail({ code: "" });
    setStep("part");
    setIsLoading(false);
  };

  /* WebSocket auto-submit by device_id */
  // useEffect(() => {
  //   if (wsData && wsData.payload && partDetail.device_id) {
  //     if (wsData.payload.device_id === partDetail.device_id) {
  //       const now = Date.now();
  //       if (now - lastStockInTime > 5000 && !isSubmitting) {
  //         handleStockInCreate();
  //         setLastStockInTime(now);
  //       }
  //     }
  //   }
  // }, [wsData, partDetail.device_id, lastStockInTime, isSubmitting]);

  useEffect(() => {
    if (step === "rack" && wsData && wsData.payload && partDetail.device_id) {
      if (wsData.payload.device_id === partDetail.device_id) {
        const now = Date.now();
        if (now - lastStockInTime > 5000 && !isSubmitting) {
          handleStockInCreate();
          setLastStockInTime(now);
        }
      }
    }
  }, [step, wsData, partDetail.device_id, lastStockInTime, isSubmitting]);

  /* ---------- UI ---------- */
  const headerStatus = (
    <View style={styles.headerRow}>
      {/* <View style={{ flex: 1 }}>
        <Text style={styles.title}>Stock In</Text>
        <Text style={styles.subtitle}>
          {step === "part" ? "Langkah 1: Scan Material" : "Langkah 2: Scan Rak"}
        </Text>
      </View> */}

      <View style={styles.toggleGroup}>
        <TouchableOpacity
          style={[
            styles.toggleBtn,
            scanType === "qr" && styles.toggleBtnActive,
          ]}
          onPress={async () => {
            setScanType("qr");
            await SecureStore.setItemAsync("scan_type", "qr");
          }}
        >
          <Ionicons
            name={scanType === "qr" ? "camera" : "camera-outline"}
            size={16}
            style={{ marginRight: 6 }}
          />
          <Text
            style={[
              styles.toggleText,
              scanType === "qr" && styles.toggleTextActive,
            ]}
          >
            Kamera
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.toggleBtn,
            scanType === "barcode" && styles.toggleBtnActive,
          ]}
          onPress={async () => {
            setScanType("barcode");
            await SecureStore.setItemAsync("scan_type", "barcode");
          }}
        >
          <Ionicons
            name={scanType === "barcode" ? "barcode" : "barcode-outline"}
            size={16}
            style={{ marginRight: 6 }}
          />
          <Text
            style={[
              styles.toggleText,
              scanType === "barcode" && styles.toggleTextActive,
            ]}
          >
            Scanner
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <MainLayout>
      <View style={styles.container}>
        {headerStatus}

        {/* Card aksi scan */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            {step === "part"
              ? scanType === "qr"
                ? "Scan QR Material"
                : "Scan Barcode Material"
              : scanType === "qr"
              ? "Scan QR Rak"
              : "Scan Barcode Rak"}
          </Text>

          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.primaryBtn, { flex: 1 }]}
              onPress={() => setShowScanModal(true)}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons
                    name="scan"
                    size={18}
                    color="#fff"
                    style={{ marginRight: 8 }}
                  />
                  <Text style={styles.primaryBtnText}>
                    {step === "part" ? "Scan Material" : "Scan Rak"}
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.iconOnlyBtn}
              onPress={handleRefresh}
              disabled={isLoading}
            >
              <Ionicons name="refresh" size={18} />
            </TouchableOpacity>
          </View>

          <View style={styles.progressRow}>
            <View
              style={[
                styles.progressDot,
                step === "part" && styles.progressDotActive,
              ]}
            />
            <View
              style={[
                styles.progressDot,
                step === "rack" && styles.progressDotActive,
              ]}
            />
          </View>
        </View>

        {/* Detail Produk */}
        <View style={styles.detailCard}>
          <View style={styles.detailHeader}>
            <Text style={styles.detailTitle}>Detail Material</Text>
            {partDetail.code !== "-" && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{partDetail.code}</Text>
              </View>
            )}
          </View>

          <View style={styles.detailGrid}>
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
              <Text style={styles.detailValue}>
                {partDetail.quantity === null ? "-" : partDetail.quantity}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Rack QR</Text>
              <Text style={styles.detailValue}>{rackDetail.code}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Modal Scan */}
      <ScanModal
        visible={showScanModal}
        mode={scanType}
        title={
          step === "part"
            ? scanType === "qr"
              ? "Pindai QR Material"
              : "Pindai Barcode Material"
            : scanType === "qr"
            ? "Pindai QR Rak"
            : "Pindai Barcode Rak"
        }
        loading={isLoading}
        onClose={() => setShowScanModal(false)}
        onScan={(payload) => {
          if (step === "part") handleScanPart(payload);
          else handleScanRack(payload);
        }}
      />

      {/* Toast Modal simple */}
      {alert.show && (
        <Modal transparent animationType="fade" visible={alert.show}>
          <View style={styles.toastBackdrop}>
            <View
              style={[
                styles.toastCard,
                {
                  borderColor: alert.type === "success" ? "#2e7d32" : "#c62828",
                },
              ]}
            >
              <Ionicons
                name={
                  alert.type === "success" ? "checkmark-circle" : "close-circle"
                }
                size={48}
                color={alert.type === "success" ? "#2e7d32" : "#c62828"}
                style={{ marginBottom: 8 }}
              />
              <Text
                style={[
                  styles.toastTitle,
                  { color: alert.type === "success" ? "#2e7d32" : "#c62828" },
                ]}
              >
                {alert.title}
              </Text>
              <Text style={styles.toastMessage}>{alert.message}</Text>
            </View>
          </View>
        </Modal>
      )}
    </MainLayout>
  );
}

/* ---------------- Styles ---------------- */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 14,
    // backgroundColor: "#f6f8fa",
    gap: 16,
  },

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: "#111827",
  },
  subtitle: {
    marginTop: 2,
    color: "#6b7280",
  },

  toggleGroup: {
    flexDirection: "row",
    gap: 8,
  },
  toggleBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#1976d2",
    borderRadius: 999,
  },
  toggleBtnActive: {
    backgroundColor: "#1976d2",
  },
  toggleText: {
    fontWeight: "700",
    color: "#1976d2",
  },
  toggleTextActive: {
    color: "#fff",
  },

  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 12,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  primaryBtn: {
    backgroundColor: "#1976d2",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
  },
  primaryBtnText: { color: "#fff", fontWeight: "800" },
  iconOnlyBtn: {
    width: 48,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#d1d5db",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },

  progressRow: {
    marginTop: 14,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
  },
  progressDot: {
    width: 10,
    height: 10,
    borderRadius: 6,
    backgroundColor: "#e5e7eb",
  },
  progressDotActive: {
    backgroundColor: "#1976d2",
  },

  detailCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  detailHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  detailTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#111827",
  },
  badge: {
    backgroundColor: "#eef2ff",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  badgeText: { color: "#4338ca", fontWeight: "700" },

  detailGrid: { gap: 8, marginTop: 6 },
  detailRow: { flexDirection: "row" },
  detailLabel: { width: 110, color: "#6b7280", fontWeight: "700" },
  detailValue: { flex: 1, color: "#111827" },

  /* Modal */
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    paddingBottom: 24,
    minHeight: 340,
    alignItems: "center",
    gap: 12,
  },
  modalHeader: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  modalTitle: { fontSize: 16, fontWeight: "800" },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#f3f4f6",
    alignItems: "center",
    justifyContent: "center",
  },
  permissionBox: { width: "100%", alignItems: "center", paddingVertical: 16 },
  modalCameraWrapper: {
    width: "100%",
    aspectRatio: 1, // Tinggi akan selalu responsif proporsional 1:1 dengan lebarnya
    maxHeight: 350, 
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#000",
  },
  helperText: { color: "#6b7280", marginBottom: 10 },
  barcodeInput: {
    borderWidth: 1,
    borderColor: "#1976d2",
    backgroundColor: "#f9fafb",
    borderRadius: 12,
    padding: 14,
    fontSize: 18,
    textAlign: "center",
  },

  /* Toast */
  toastBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
  toastCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 20,
    minWidth: 260,
    alignItems: "center",
    borderWidth: 2,
  },
  toastTitle: { fontSize: 18, fontWeight: "800", marginBottom: 6 },
  toastMessage: { textAlign: "center", color: "#374151" },
});
