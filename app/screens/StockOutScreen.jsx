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
import stockOutService from "../services/stockOutService"; // <-- service baru
import areaService from "../services/areaService";
import { Picker } from "@react-native-picker/picker";
import { Dropdown } from "react-native-element-dropdown";
import { useQuery } from "@tanstack/react-query";
import machineService from "../services/machineService";
import { useFetchData } from "../hooks/useFetchData";
import { theme } from "../core/theme";

const speak = (text, options) => {
  Speech.stop();
  Speech.speak(text, options);
};

/* ---------- Reusable Scan Modal ---------- */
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

/* ---------- Modal Form Stock Out ---------- */
function StockOutFormModal({
  visible,
  onClose,
  onSubmit,
  quantity,
  machine_area_id,
  machine_id,
}) {
  const { data: areaList, isLoading: isLoadingArea } = useQuery({
    queryKey: ["areaList"],
    queryFn: async () => {
      const response = await areaService.getAll();
      return response.data;
    },
  });

  useEffect(() => {
    setForm({
      kanban_code: null,
      quantity: null,
      machine_area_id: null,
      machine_id: null,
    });
  }, [visible]);

  const { data: machineList, isLoading: isLoadingMachine } = useQuery({
    queryKey: ["machineList"],
    queryFn: async () => {
      const response = await machineService.getAll();
      return response.data;
    },
  });
  const [form, setForm] = useState({
    kanban_code: "",
    quantity: null,
    machine_area_id: null,
    machine_id: null,
  });

  const submit = async () => {
    await onSubmit(form); // submitStockOut(form);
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
            <Text style={styles.modalTitle}>Form Stock Out</Text>
            <TouchableOpacity onPress={onClose} style={styles.iconBtn}>
              <Ionicons name="close" size={22} />
            </TouchableOpacity>
          </View>

          <View style={{ width: "100%", gap: 10 }}>
            <View>
              <Text style={{ fontWeight: "700", marginBottom: 6 }}>
                Quantity
              </Text>
              <TextInput
                placeholder={`Masukkan qty`}
                keyboardType="numeric"
                value={form.quantity}
                onChangeText={(quantity) =>
                  setForm({ ...form, quantity: Number(quantity) })
                }
                style={styles.input}
              />
            </View>

            <View>
              <Text style={styles.label}>Area</Text>
              <Dropdown
                style={styles.dropdown}
                data={areaList}
                search
                maxHeight={300}
                labelField="name"
                valueField="id"
                placeholder="Pilih Area"
                searchPlaceholder="Cari Area..."
                value={form.machine_area_id}
                onChange={(item) =>
                  setForm({ ...form, machine_area_id: Number(item.id) })
                }
              />
              <View style={{ marginTop: 12 }}>
                <Text style={styles.label}>Machine</Text>
                <Dropdown
                  style={styles.dropdown}
                  data={machineList}
                  search
                  maxHeight={300}
                  labelField="code"
                  valueField="id"
                  placeholder="Pilih Machine"
                  searchPlaceholder="Cari Machine..."
                  value={form.machine_id}
                  onChange={(item) =>
                    setForm({ ...form, machine_id: Number(item.id) })
                  }
                />
              </View>
            </View>
            <TouchableOpacity style={styles.primaryBtn} onPress={submit}>
              <Ionicons
                name="paper-plane"
                size={18}
                color="#fff"
                style={{ marginRight: 8 }}
              />
              <Text style={styles.primaryBtnText}>Submit</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/* ---------------- Main Screen ---------------- */
export default function StockOutScreen({ navigation }) {
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [alert, setAlert] = useState({
    show: false,
    title: "",
    message: "",
    type: "success",
  });

  const showAlert = (type, title, message) => {
    setAlert({ show: true, title, message, type });
    speak(message, { language: "id-ID" });
    setTimeout(() => setAlert((a) => ({ ...a, show: false })), 2200);
  };
  const [partDetail, setPartDetail] = useState({
    code: "-",
    description: "-",
    specification: "-",
    rackCode: "-",
    quantity: null,
    device_id: null,
  });

  const [scanType, setScanType] = useState("qr"); // 'qr' | 'barcode'
  const [showScanModal, setShowScanModal] = useState(false);
  const [showFormModal, setShowFormModal] = useState(false);

  useEffect(() => {
    (async () => {
      const storedType = await SecureStore.getItemAsync("scan_type");
      if (storedType === "barcode" || storedType === "qr")
        setScanType(storedType);
    })();
  }, []);

  useEffect(() => {
    navigation.setOptions({
      headerShown: true,
      title: "Stock Out",
      headerStyle: { backgroundColor: theme.colors.navbarPrimary },
      headerTintColor: "#fff",
      headerTitleStyle: { fontWeight: "bold" },
    });
  }, [navigation]);

  /* --------- Scan Material --------- */
  const handleScanPart = async (payload) => {
    if (!payload || isLoading) return;
    setIsLoading(true);
    try {
      const res = await materialService.checkQrCode(payload, (turnOn = false));
      const d = res.data;

      if (!d || !d.code) throw new Error("Material tidak ditemukan.");
      setPartDetail({
        code: d.code,
        description: d.description,
        specification: d.specification,
        rackCode: d.rack?.code ?? "-",
        quantity: d.stock_in_quantity,
        device_id: d.rack?.device_id ?? null,
      });

      showAlert(
        "success",
        "Berhasil",
        "Scan material berhasil. Isi form stock out."
      );
      setShowScanModal(false); // Kamera ditutup hanya jika sukses
      setShowFormModal(true); // buka form qty/area/machine
    } catch (e) {
      speak(`${e?.message}`, { language: "id-ID" });
      ToastAndroid.showWithGravity(e?.message || "Gagal memuat material", ToastAndroid.LONG, ToastAndroid.TOP);
    } finally {
      setIsLoading(false);
    }
  };

  /* --------- Submit Stock Out --------- */
  const submitStockOut = async (form) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setIsLoading(true);
    try {
      const payload = {
        ...form,
        kanban_code: partDetail.code,
      };
      await stockOutService.create(payload);
      showAlert("success", "Berhasil", "Stock Out berhasil.");
      setShowFormModal(false);
    } catch (e) {
      showAlert("error", "Gagal", e?.message || "Stock Out gagal");
    } finally {
      setIsLoading(false);
      setIsSubmitting(false);
    }
  };

  const handleRefresh = () => {
    setPartDetail({
      code: "-",
      description: "-",
      specification: "-",
      rackCode: "-",
      quantity: null,
      device_id: null,
    });
  };

  /* ---------- UI ---------- */
  const headerStatus = (
    <View style={styles.headerRow}>
      {/* <View style={{ flex: 1 }}>
        <Text style={styles.title}>Stock Out</Text>
        <Text style={styles.subtitle}>
          Langkah: Scan Material → Isi Qty → Pilih Area → Pilih Machine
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
      <View style={[styles.container, { paddingHorizontal: 12 }]}>
        {headerStatus}

        {/* Aksi scan */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            {scanType === "qr" ? "Scan QR Material" : "Scan Barcode Material"}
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
                  <Text style={styles.primaryBtnText}>Scan Material </Text>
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
        </View>
      </View>

      {/* Modal Scan */}
      <ScanModal
        visible={showScanModal}
        mode={scanType}
        title={
          scanType === "qr" ? "Pindai QR Material" : "Pindai Barcode Material"
        }
        loading={isLoading}
        onClose={() => setShowScanModal(false)}
        onScan={handleScanPart}
      />

      {/* Modal Form Stock Out */}
      <StockOutFormModal
        visible={showFormModal}
        onClose={() => setShowFormModal(false)}
        onSubmit={submitStockOut}
      />

      {/* Toast Modal */}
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
  container: { flex: 1, gap: 16 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  title: { fontSize: 22, fontWeight: "800", color: "#111827" },
  subtitle: { marginTop: 2, color: "#6b7280" },
  toggleGroup: { flexDirection: "row", gap: 8 },
  toggleBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#1976d2",
    borderRadius: 999,
  },
  toggleBtnActive: { backgroundColor: "#1976d2" },
  toggleText: { fontWeight: "700", color: "#1976d2" },
  toggleTextActive: { color: "#fff" },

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
  actionRow: { flexDirection: "row", alignItems: "center", gap: 10 },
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
  detailTitle: { fontSize: 16, fontWeight: "800", color: "#111827" },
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

  /* Inputs */
  input: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    padding: 12,
    backgroundColor: "#f9fafb",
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
  label: { fontWeight: "700", marginBottom: 6 },
  dropdown: {
    borderWidth: 1,
    height: 50,
    borderColor: "#1976d2",
    borderRadius: 12,
    backgroundColor: "#f9fafb",
    paddingHorizontal: 8,
  },
});
