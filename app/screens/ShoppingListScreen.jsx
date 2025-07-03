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
} from "react-native";
import MainLayout from "../layouts/MainLayout";
import Header from "../components/Header";
import {
  getWorkOrderDetail,
  getWorkOrdersPending,
  startShopingList,
} from "../services/apiService";
import { Picker } from "@react-native-picker/picker";
import * as Speech from "expo-speech";
import { Ionicons } from "@expo/vector-icons";

export default function ShoppingListScreen() {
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

  const fetchWorkOrders = async () => {
    setIsLoading(true);
    try {
      const response = await getWorkOrdersPending();
      if (response.status === 200 && Array.isArray(response.data)) {
        setWorkOrders(response.data);
      } else {
        ToastAndroid.show(
          response?.message || "Gagal mengambil work order",
          ToastAndroid.SHORT
        );
      }
    } catch (e) {
      ToastAndroid.show(
        e?.message || "Error fetching work orders",
        ToastAndroid.SHORT
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch work orders saat mount
  useEffect(() => {
    fetchWorkOrders();
  }, []);

  // Fungsi reset/refresh
  const handleRefresh = () => {
    fetchWorkOrders();
    setSelectedWorkOrder("");
    setProducts([]);
    setStep("select");
    setIsLoading(false);
  };

  // Handle pilih work order
  const handleSelectWorkOrder = async (code) => {
    setSelectedWorkOrder(code);
    if (!code) return;
    setIsLoading(true);
    try {
      const response = await getWorkOrderDetail(code);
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
        const socket = new WebSocket(`ws://192.168.245.242:3001`);
        socketRef.current = socket;
        socket.onopen = () => {
          socket.send(
            JSON.stringify({
              action: "subscribe",
              topic: response.data.code,
            })
          );
          console.log("Successfully subscribed to web socket");
        };
        socket.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            setWsData(data);
            console.log("data :", data);
          } catch (e) {
            console.log("Invalid WS data", event.data);
          }
        };
        socket.onerror = (error) => {
          console.log("WebSocket error:", error);
        };
        socket.onclose = () => {
          console.log("WebSocket closed");
        };
      } else {
        ToastAndroid.show(
          response?.message || "Work Order tidak ditemukan",
          ToastAndroid.SHORT
        );
      }
    } catch (e) {
      ToastAndroid.show(
        e?.message || "Error fetching work order",
        ToastAndroid.SHORT
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleStart = async () => {
    await startShopingList(selectedWorkOrder);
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
        // tampilkan sweetalert error, rack tidak sesuai
        setErrorModalVisible(true);
        Speech.speak(`Rak tidak sesuai`, {
          language: "id-ID",
        });
        return;
      }

      if (wsData.payload.status === "finished") {
        Speech.speak(`Proses Telah Selesai.`, {
          language: "id-ID",
        });
        setFinishedModalVisible(true);
        setModalVisible(false);
        return;
      }

      // Tampilkan modal seperti sebelumnya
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
      Speech.speak(`Ambil Material ${desc} di ${rackCodeClean}`, {
        language: "id-ID",
      });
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

  return (
    <MainLayout>
      <View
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
          Shopping List
        </Text>
        <TouchableOpacity onPress={handleRefresh} disabled={isLoading}>
          <Text style={{ fontSize: 22 }}>{isLoading ? "⏳" : "🔄"}</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.container}>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Pilih Work Order</Text>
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
          {selectedWorkOrder && (
            <TouchableOpacity
              onPress={handleStart}
              style={{
                backgroundColor: "red",
                padding: 10,
                borderRadius: 5,
                color: "white",
              }}
              disabled={selectedWorkOrder == null}
            >
              <Text style={{ color: "white" }}>Start Shoping List</Text>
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
  pickerWrapper: {
    width: 220,
    backgroundColor: "#f3f3f3",
    borderRadius: 8,
    marginBottom: 10,
  },
  picker: {
    width: 220,
    height: 44,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "#f0f4ff",
    borderRadius: 24,
    padding: 32,
    width: 320,
    alignItems: "center",
    shadowColor: "#1976d2",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: "#1976d2",
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#1976d2",
    marginBottom: 18,
  },
  modalLabel: {
    fontSize: 14,
    color: "#888",
    marginBottom: 2,
    textAlign: "center",
  },
  modalValueBig: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#1976d2",
    marginTop: 2,
    marginBottom: 2,
    textAlign: "center",
  },
  modalQty: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1976d2",
    marginBottom: 2,
    textAlign: "center",
  },
  statusContainer: {
    backgroundColor: "#FBFF00FF",
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 6,
    marginTop: 12,
    marginBottom: 18,
  },
  statusText: {
    color: "#3E3F3FFF",
    fontWeight: "bold",
    fontSize: 16,
    letterSpacing: 1,
  },
  closeBtn: {
    backgroundColor: "#f44336",
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 24,
    marginTop: 8,
  },
  closeBtnText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 15,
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
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 5,
  },
  alertTitleSuccess: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#2e7d32",
    marginBottom: 8,
    textAlign: "center",
  },
  alertTitleError: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#c62828",
    marginBottom: 8,
    textAlign: "center",
  },
  alertMessage: {
    fontSize: 16,
    color: "#333",
    textAlign: "center",
    marginBottom: 8,
  },
  alertCountdown: {
    color: "#888",
    marginTop: 8,
    fontWeight: "bold",
    fontSize: 15,
    textAlign: "center",
  },
});
