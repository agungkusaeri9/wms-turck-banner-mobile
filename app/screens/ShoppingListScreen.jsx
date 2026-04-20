import React, { useEffect, useState, useRef } from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  ToastAndroid,
  FlatList,
  Modal,
  ScrollView,
  RefreshControl,
} from "react-native";
import MainLayout from "../layouts/MainLayout";
import Header from "../components/Header";
import * as SecureStore from "expo-secure-store";
import { Picker } from "@react-native-picker/picker";
import * as Speech from "expo-speech";
import { Ionicons } from "@expo/vector-icons";
import workOrderService from "../services/workOrderService";
import { theme } from "../core/theme";

export default function ShoppingListScreen({ navigation }) {
  const [step, setStep] = useState("select"); // 'select' | 'list'
  const [isLoading, setIsLoading] = useState(false);
  const [workOrders, setWorkOrders] = useState([]);
  const [selectedWorkOrder, setSelectedWorkOrder] = useState("");
  const [products, setProducts] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalData, setModalData] = useState(null);
  const [currentProductIdx, setCurrentProductIdx] = useState(0);
  const [currentKanbanIdx, setCurrentKanbanIdx] = useState(0);
  const [lastVoicedKanbanId, setLastVoicedKanbanId] = useState(null);
  const [workOrder, setWorkOrder] = useState({});
  const socketRef = useRef(null);
  const [wsData, setWsData] = useState(null);
  const [finishedModalVisible, setFinishedModalVisible] = useState(false);
  const [errorModalVisible, setErrorModalVisible] = useState(false);
  const [closeCountdown, setCloseCountdown] = useState(3);
  const [errorCountdown, setErrorCountdown] = useState(2);
  const [refreshing, setRefreshing] = useState(false);
  const [wsStatus, setWsStatus] = useState("disconnected"); // State untuk status websocket

  const fetchWorkOrders = async () => {
    setIsLoading(true);
    try {
      const response = await workOrderService.getPending();
      if (response.status === 200 && Array.isArray(response.data)) {
        setWorkOrders(response.data);
      } else {
        ToastAndroid.show(
          response?.message || "Gagal mengambil work order",
          ToastAndroid.SHORT,
        );
      }
    } catch (e) {
      ToastAndroid.show(
        e?.message || "Error fetching work orders",
        ToastAndroid.SHORT,
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch work orders saat mount
  useEffect(() => {
    fetchWorkOrders();

    // Cleanup saat layar (komponen) unmount atau pindah tab
    return () => {
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
      setWsStatus("disconnected");
      Speech.stop();
    };
  }, []);

  // Fungsi reset/refresh
  const handleRefresh = () => {
    fetchWorkOrders();
    setSelectedWorkOrder("");
    setProducts([]);
    setStep("select");
    setIsLoading(false);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    let hasError = false;
    try {
      await fetchWorkOrders();
      // Reset state ketika refresh
      setSelectedWorkOrder("");
      setProducts([]);
      setStep("select");
      setWorkOrder({});
      setModalVisible(false);
      setModalData(null);
      setCurrentProductIdx(0);
      setCurrentKanbanIdx(0);
      setLastVoicedKanbanId(null);
      setWsData(null);
      setFinishedModalVisible(false);
      setErrorModalVisible(false);
      setCloseCountdown(3);
      setErrorCountdown(2);

      // Close WebSocket connection if exists
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
      setWsStatus("disconnected");
    } catch (error) {
      hasError = true;
      console.error("Error refreshing work orders:", error);
      ToastAndroid.show("Gagal refresh data", ToastAndroid.SHORT);
    } finally {
      setRefreshing(false);
      // if (!hasError) {
      //   ToastAndroid.show("Data berhasil diperbarui", ToastAndroid.SHORT);
      // }
    }
  };

  // Handle pilih work order
  const handleSelectWorkOrder = async (code) => {
    setSelectedWorkOrder(code);
    if (!code) return;
    setIsLoading(true);
    try {
      const response = await workOrderService.getDetail(code);
      if (response.status === 200) {
        setWorkOrder(response.data);
        setProducts(response.data.work_order_products);
        setStep("list");
        // WebSocket subscribe langsung di sini
        // Close previous socket if exists
        if (socketRef.current) {
          socketRef.current.close();
          socketRef.current = null;
        }
        const websocketUrl = await SecureStore.getItemAsync("websocketUrl");
        if (!websocketUrl) {
          ToastAndroid.show(
            "Gagal. URL WebSocket belum diatur! Silakan atur di Pengaturan API.",
            ToastAndroid.LONG,
          );
          setIsLoading(false);
          return; // Hentikan proses jika URL kosong
        }

        console.log("websocketUrl", websocketUrl);
        const socket = new WebSocket(websocketUrl);
        socketRef.current = socket;

        socket.onopen = () => {
          setWsStatus("connected"); // Indikator hijau
          socket.send(
            JSON.stringify({
              action: "subscribe",
              topic: response.data.code,
            }),
          );
          // console.log("Successfully subscribed to web socket");
        };
        socket.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            setWsData(data);
            // console.log("data :", data);
          } catch (e) {
            // console.log("Invalid WS data", event.data);
          }
        };
        socket.onerror = (error) => {
          console.log("WebSocket error:", error);
          setWsStatus("disconnected"); // Indikator merah
          ToastAndroid.show(
            "Koneksi sinkronisasi error/terputus!",
            ToastAndroid.SHORT,
          );
        };
        socket.onclose = () => {
          console.log("WebSocket closed");
          setWsStatus("disconnected"); // Indikator merah
          ToastAndroid.show(
            "Koneksi ke server tertutup. Refresh jika perlu.",
            ToastAndroid.SHORT,
          );
        };
      } else {
        ToastAndroid.show(
          response?.message || "Work Order tidak ditemukan",
          ToastAndroid.SHORT,
        );
      }
    } catch (e) {
      ToastAndroid.show(
        e?.message || "Error fetching work order",
        ToastAndroid.SHORT,
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleStart = async () => {
    await workOrderService.startShopingList(selectedWorkOrder);
  };

  const updateModalData = (prodIdx, kanbanIdx) => {
    const product = products[prodIdx];
    const kanban = product?.product.product_kanbans?.[kanbanIdx] || null;
    setModalData({
      productName: product?.product.name,
      kanban: kanban,
      quantity: kanban?.quantity || 0,
      status: "Process",
    });

    // Voice hanya jika kanban berubah
    if (kanban && kanban.id !== lastVoicedKanbanId) {
      const desc =
        kanban?.kanban_description || kanban?.description || "kanban";
      const rack = (kanban?.rack || "rak yang ditentukan").replace(/-/g, "");
      Speech.stop(); // Hentikan paksa suara sebelumnya jika masih berjalan
      Speech.speak(`Ambil Material ${desc} di ${rack}`, { language: "id-ID" });
      setLastVoicedKanbanId(kanban.id);
    }
  };

  useEffect(() => {
    if (modalVisible) {
      updateModalData(currentProductIdx, currentKanbanIdx);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentProductIdx, currentKanbanIdx, modalVisible]);

  useEffect(() => {
    if (wsData && wsData.payload) {
      if (wsData.payload.status === "failed") {
        // Tampilkan modal peringatan gagal & putar instruksi suara
        Speech.stop();
        Speech.speak(`Rak tidak sesuai`, {
          language: "id-ID",
        });
        setErrorModalVisible(true);
        return;
      } else {
        if (wsData.payload.status === "finished") {
          Speech.stop();
          Speech.speak(`Proses Telah Selesai.`, {
            language: "id-ID",
          });
          setFinishedModalVisible(true);
          setModalVisible(false);
          return;
        }

        // Tampilkan modal seperti sebelumnya untuk progres barang
        if (wsData.payload) {
          setModalData({
            productName: wsData.payload.productName,
            kanban: wsData.payload.kanbanDescription,
            quantity: wsData.payload.totalQuantity,
          });
          setModalVisible(true);

          // Jalankan voice
          const desc = wsData.payload.kanbanDescription || "kanban";
          const rackCodeClean = wsData.payload.rackCode
            ? wsData.payload.rackCode.replace(/-/g, "")
            : "";

          Speech.stop(); // Mencegah penumpukan suara saat proses barcode massal dilakukan cepat
          Speech.speak(`Ambil Material ${desc} di ${rackCodeClean}`, {
            language: "id-ID",
          });
        }
      }
    }
  }, [wsData]);

  useEffect(() => {
    let timer;
    if (finishedModalVisible) {
      setCloseCountdown(3);
      timer = setInterval(() => {
        setCloseCountdown((prev) => {
          if (prev === 1) {
            setFinishedModalVisible(false);
            setSelectedWorkOrder("");
            setErrorModalVisible(false);
            setProducts([]);
            setWorkOrder({});
            fetchWorkOrders();
            setStep("select");
            clearInterval(timer);
            return 3;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [finishedModalVisible]);

  useEffect(() => {
    let timer;
    if (errorModalVisible) {
      setErrorCountdown(2);
      timer = setInterval(() => {
        setErrorCountdown((prev) => {
          if (prev === 1) {
            setErrorModalVisible(false);
            clearInterval(timer);
            return 2;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [errorModalVisible]);

  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: true,
      title: "Shoping List",
      headerStyle: { backgroundColor: theme.colors.navbarPrimary },
      headerTintColor: "#fff",
      headerTitleStyle: { fontWeight: "bold" },
      headerRight: () => (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            marginRight: 15,
          }}
        >
          <View
            style={{
              width: 12,
              height: 12,
              borderRadius: 6,
              backgroundColor: wsStatus === "connected" ? "#4caf50" : "#f44336",
              borderWidth: 1.5,
              borderColor: "#fff",
            }}
          />
          <Text
            style={{
              color: "#fff",
              fontSize: 12,
              marginLeft: 6,
              fontWeight: "600",
            }}
          >
            {wsStatus === "connected" ? "Connected" : "Disconnected"}
          </Text>
        </View>
      ),
    });
  }, [navigation, wsStatus]);

  return (
    <MainLayout>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "center",
          gap: 30,
          alignContent: "flex-end",
          marginTop: 10,
        }}
      >
        {/* Tombol 1 */}
        {/* <TouchableOpacity onPress={() => console.log("waiting")}>
          <Text style={{ color: "white" }}>Waiting</Text>
        </TouchableOpacity> */}

        {/* Tombol 2 */}
        {/* <TouchableOpacity onPress={() => console.log("inProgress")}>
          <Text style={{ color: "white" }}>In Progress</Text>
        </TouchableOpacity> */}

        {/* Tombol 3 */}
        {/* <TouchableOpacity onPress={() => console.log("completed")}>
          <Text style={{ color: "white" }}>Completed</Text>
        </TouchableOpacity> */}
      </View>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 20 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#1976d2"]}
            tintColor="#1976d2"
            progressBackgroundColor="#ffffff"
          />
        }
      >
        <View style={styles.container}>
          <View style={styles.card}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 12,
              }}
            >
              <Text style={styles.sectionTitle}>Pilih Work Order</Text>
              <TouchableOpacity
                onPress={onRefresh}
                style={{
                  padding: 8,
                  backgroundColor: "#1976d2",
                  borderRadius: 5,
                  flexDirection: "row",
                  alignItems: "center",
                }}
                disabled={refreshing}
              >
                <Ionicons
                  name="refresh"
                  size={16}
                  color="white"
                  style={{ marginRight: 4 }}
                />
                <Text style={{ color: "white", fontSize: 12 }}>Refresh</Text>
              </TouchableOpacity>
            </View>
            {isLoading && !refreshing ? (
              <View style={{ alignItems: "center", padding: 20 }}>
                <ActivityIndicator size="large" color="#1976d2" />
                <Text style={{ marginTop: 8, color: "#666", fontSize: 14 }}>
                  Memuat work orders...
                </Text>
                <Text style={{ marginTop: 4, color: "#999", fontSize: 12 }}>
                  Mohon tunggu sebentar
                </Text>
              </View>
            ) : refreshing ? (
              <View style={{ alignItems: "center", padding: 20 }}>
                <ActivityIndicator size="small" color="#1976d2" />
                <Text style={{ marginTop: 8, color: "#666", fontSize: 14 }}>
                  Memperbarui data...
                </Text>
                <Text style={{ marginTop: 4, color: "#999", fontSize: 12 }}>
                  Sedang refresh
                </Text>
              </View>
            ) : workOrders.length === 0 ? (
              <View style={{ alignItems: "center", padding: 20 }}>
                <Ionicons
                  name="document-outline"
                  size={48}
                  color="#ccc"
                  style={{ marginBottom: 8 }}
                />
                <Text
                  style={{
                    color: "#666",
                    textAlign: "center",
                    fontSize: 16,
                    marginBottom: 8,
                  }}
                >
                  Tidak ada work order yang tersedia
                </Text>
                <Text
                  style={{ color: "#999", textAlign: "center", fontSize: 12 }}
                >
                  Pull down untuk refresh atau tekan tombol di bawah
                </Text>
                {/* <TouchableOpacity
                  onPress={onRefresh}
                  style={{
                    marginTop: 15,
                    paddingHorizontal: 20,
                    paddingVertical: 10,
                    backgroundColor: "#1976d2",
                    borderRadius: 8,
                    flexDirection: "row",
                    alignItems: "center",
                  }}
                >
                  <Ionicons
                    name="refresh"
                    size={16}
                    color="white"
                    style={{ marginRight: 6 }}
                  />
                  <Text style={{ color: "white", fontWeight: "500" }}>
                    Refresh
                  </Text>
                </TouchableOpacity> */}
              </View>
            ) : (
              <View style={styles.pickerWrapper}>
                <Picker
                  selectedValue={selectedWorkOrder}
                  onValueChange={handleSelectWorkOrder}
                  style={styles.picker}
                >
                  <Picker.Item label="-- Pilih Work Order --" value="" />
                  {workOrders.map((wo) => (
                    <Picker.Item key={wo.id} label={wo.code} value={wo.id} />
                  ))}
                </Picker>
              </View>
            )}
            {selectedWorkOrder && (
              <TouchableOpacity
                onPress={handleStart}
                style={{
                  backgroundColor: "#1976d2",
                  padding: 12,
                  borderRadius: 8,
                  marginTop: 10,
                  alignItems: "center",
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.1,
                  shadowRadius: 4,
                  elevation: 3,
                }}
                disabled={selectedWorkOrder == null}
              >
                <Text
                  style={{ color: "white", fontWeight: "bold", fontSize: 16 }}
                >
                  Start Shopping List
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* List Produk */}
          {products &&
            products.map((detail, index) => (
              <View key={index} style={styles.card}>
                <Text style={styles.sectionTitle}>{detail?.product.name}</Text>
                <View style={{ marginBottom: 8 }}>
                  {detail.product.product_kanbans?.map((kanban, idx) => (
                    <View
                      key={idx}
                      style={{
                        flexDirection: "row",
                        justifyContent: "space-between",
                        alignItems: "center",
                        backgroundColor: "#f5f5f5",
                        borderRadius: 8,
                        padding: 8,
                        marginBottom: 6,
                        shadowColor: "#000",
                        shadowOffset: { width: 0, height: 1 },
                        shadowOpacity: 0.1,
                        shadowRadius: 2,
                        elevation: 2,
                      }}
                    >
                      <Text style={{ fontWeight: "500", color: "#333" }}>
                        {kanban.kanban_description}
                      </Text>
                      <Text
                        style={{
                          fontWeight: "bold",
                          color: "#1976d2",
                          backgroundColor: "#e3f2fd",
                          paddingHorizontal: 10,
                          paddingVertical: 2,
                          borderRadius: 12,
                          minWidth: 40,
                          textAlign: "center",
                        }}
                      >
                        {kanban.quantity}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            ))}
        </View>

        <Modal
          animationType="slide"
          transparent={true}
          visible={modalVisible}
          onRequestClose={() => {
            setModalVisible(false);
            Speech.stop();
          }}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              {/* Spinner animasi */}
              <ActivityIndicator
                size="large"
                color="#1976d2"
                style={{ marginBottom: 18 }}
              />
              <Text
                style={[
                  styles.modalTitle,
                  { color: "#1976d2", marginBottom: 18 },
                ]}
              >
                Proses Ambil Material
              </Text>
              {modalData && (
                <>
                  <View style={{ marginBottom: 12 }}>
                    <Text style={styles.modalLabel}>Product</Text>
                    <Text style={styles.modalValueBig}>
                      {modalData.productName}
                    </Text>
                  </View>
                  <View style={{ marginBottom: 12 }}>
                    <Text style={styles.modalLabel}>Material</Text>
                    <Text style={styles.modalValueBig}>
                      {typeof modalData.kanban === "string"
                        ? modalData.kanban
                        : modalData.kanban?.kanban_description || "-"}
                    </Text>
                  </View>
                  <View style={{ marginBottom: 8 }}>
                    <Text style={styles.modalLabel}>Quantity</Text>
                    <Text style={styles.modalQty}>{modalData.quantity}</Text>
                  </View>
                </>
              )}
            </View>
          </View>
        </Modal>

        <Modal
          animationType="slide"
          transparent={true}
          visible={finishedModalVisible}
          onRequestClose={() => setFinishedModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.alertBox}>
              <Ionicons
                name="checkmark-circle"
                size={48}
                color="#2e7d32"
                style={{ marginBottom: 8 }}
              />
              <Text style={styles.alertTitleSuccess}>Selesai!</Text>
              <Text style={styles.alertMessage}>
                Proses telah selesai dengan sukses.
              </Text>
              <Text style={styles.alertCountdown}>
                Menutup otomatis dalam {closeCountdown} detik...
              </Text>
            </View>
          </View>
        </Modal>

        {/* Error Modal */}
        <Modal
          animationType="slide"
          transparent={true}
          visible={errorModalVisible}
          onRequestClose={() => setErrorModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.alertBox}>
              <Ionicons
                name="close-circle"
                size={48}
                color="#c62828"
                style={{ marginBottom: 8 }}
              />
              <Text style={styles.alertTitleError}>Error!</Text>
              <Text style={styles.alertMessage}>
                Rack tidak sesuai. Silakan periksa kembali rack yang dipilih.
              </Text>
              <Text style={styles.alertCountdown}>
                Menutup otomatis dalam {errorCountdown} detik...
              </Text>
            </View>
          </View>
        </Modal>
      </ScrollView>
    </MainLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // paddingHorizontal: 16,
    // backgroundColor: "#f6f8fa",
    // minHeight: "100%",
    // paddingBottom: 20,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    // padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    // elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  pickerWrapper: {
    width: "100%",
    backgroundColor: "#f3f3f3",
    borderRadius: 8,
    marginBottom: 10,
    alignSelf: "center",
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  picker: {
    width: "100%",
    height: 44,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "#f0f4ff",
    borderRadius: 24,
    padding: 32,
    width: 320,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
    borderWidth: 1,
    borderColor: "#1976d2",
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#1976d2",
    marginBottom: 18,
    textAlign: "center",
    lineHeight: 26,
  },
  modalLabel: {
    fontSize: 14,
    color: "#888",
    marginBottom: 2,
    textAlign: "center",
    fontWeight: "500",
  },
  modalValueBig: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#1976d2",
    marginTop: 2,
    marginBottom: 2,
    textAlign: "center",
    lineHeight: 28,
  },
  modalQty: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1976d2",
    marginBottom: 2,
    textAlign: "center",
    lineHeight: 30,
  },
  statusContainer: {
    backgroundColor: "#FBFF00FF",
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 6,
    marginTop: 12,
    marginBottom: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  statusText: {
    color: "#3E3F3FFF",
    fontWeight: "bold",
    fontSize: 16,
    letterSpacing: 1,
    textAlign: "center",
  },
  closeBtn: {
    backgroundColor: "#f44336",
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 24,
    marginTop: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  closeBtnText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 15,
    textAlign: "center",
  },
  alertBox: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 24,
    minWidth: 250,
    alignItems: "center",
    borderColor: "#e0e0e0",
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  alertTitleSuccess: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#2e7d32",
    marginBottom: 8,
    textAlign: "center",
    lineHeight: 24,
  },
  alertTitleError: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#c62828",
    marginBottom: 8,
    textAlign: "center",
    lineHeight: 24,
  },
  alertMessage: {
    fontSize: 16,
    color: "#333",
    textAlign: "center",
    marginBottom: 8,
    lineHeight: 22,
  },
  alertCountdown: {
    color: "#888",
    marginTop: 8,
    fontWeight: "bold",
    fontSize: 15,
    textAlign: "center",
    fontStyle: "italic",
  },
});
