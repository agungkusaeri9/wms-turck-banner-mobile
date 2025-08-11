import React, { useEffect, useRef, useState } from "react";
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

import * as Speech from "expo-speech";
import { Ionicons } from "@expo/vector-icons";
import * as SecureStore from "expo-secure-store";
import { theme } from "../core/theme";
import workOrderService from "../services/workOrderService";
import { formatDateTime } from "../helpers/myHelper";
import { useWebSocket } from "../hooks/useWebSocket";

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
  const [finishedModalVisible, setFinishedModalVisible] = useState(false);
  const [errorModalVisible, setErrorModalVisible] = useState(false);
  const [closeCountdown, setCloseCountdown] = useState(3);
  const [errorCountdown, setErrorCountdown] = useState(2);
  const [expandedCards, setExpandedCards] = useState({});
  const [workOrderMaterials, setWorkOrderMaterials] = useState({});
  const [loadingMaterials, setLoadingMaterials] = useState({});
  const [expandedProducts, setExpandedProducts] = useState({});
  const [refreshing, setRefreshing] = useState(false);
  const socketRef = useRef(null);
  // WebSocket hook
  const {
    status: wsConnectionStatus,
    error: wsConnectionError,
    lastMessage: wsData,
    connect: connectWebSocket,
    disconnect: disconnectWebSocket,
    sendMessage,
    isConnected,
    isConnecting,
  } = useWebSocket();

  // Log WebSocket status changes for debugging
  useEffect(() => {
    console.log("=== WebSocket Status Changed ===");
    console.log("Status:", wsConnectionStatus);
    console.log("Is Connected:", isConnected);
    console.log("Is Connecting:", isConnecting);
    console.log("Error:", wsConnectionError);
    console.log("================================");
  }, [wsConnectionStatus, isConnected, isConnecting, wsConnectionError]);

  const fetchWorkOrders = async () => {
    setIsLoading(true);
    try {
      const response = await workOrderService.getPending();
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

  const fetchWorkOrderDetail = async (workOrderId) => {
    setLoadingMaterials((prev) => ({ ...prev, [workOrderId]: true }));
    try {
      const response = await workOrderService.getDetail(workOrderId);

      if (response.status === 200 && response.data) {
        // Extract materials from work_order_products
        const materials = response.data.work_order_products || [];
        setWorkOrderMaterials((prev) => ({
          ...prev,
          [workOrderId]: materials,
        }));
      } else {
        ToastAndroid.show(
          response?.message || "Gagal mengambil detail work order",
          ToastAndroid.SHORT
        );
      }
    } catch (error) {
      console.error("Error fetching work order detail:", error);
      ToastAndroid.show(
        error?.message || "Error fetching work order detail",
        ToastAndroid.SHORT
      );
    } finally {
      setLoadingMaterials((prev) => ({ ...prev, [workOrderId]: false }));
    }
  };

  const toggleExpanded = async (workOrderId) => {
    const isCurrentlyExpanded = expandedCards[workOrderId];

    setExpandedCards((prev) => ({
      ...prev,
      [workOrderId]: !prev[workOrderId],
    }));

    // Fetch materials only when expanding and if not already fetched
    if (!isCurrentlyExpanded && !workOrderMaterials[workOrderId]) {
      await fetchWorkOrderDetail(workOrderId);
    }
  };

  const toggleProductExpanded = (workOrderId, productIndex) => {
    const key = `${workOrderId}_${productIndex}`;
    setExpandedProducts((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchWorkOrders();
    } catch (error) {
      console.error("Error refreshing work orders:", error);
    } finally {
      setRefreshing(false);
    }
  };

  // Fetch work orders saat mount
  useEffect(() => {
    fetchWorkOrders();
  }, []);

  // Auto-connect WebSocket on mount
  useEffect(() => {
    const initWebSocket = async () => {
      await connectWebSocket();
    };
    initWebSocket();
  }, [connectWebSocket]);

  useEffect(() => {
    (async () => {
      fetchWorkOrders();
    })();
  }, []);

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
        // setErrorModalVisible(true);
        // Speech.speak(`Rak tidak sesuai`, {
        //   language: "id-ID",
        // });
        return;
      }

      if (wsData.payload.status === "finished") {
        Speech.speak(`Proses Telah Selesai.`, {
          language: "id-ID",
        });
        setFinishedModalVisible(true);
        setModalVisible(false);
        // Unsubscribe/close WebSocket setelah selesai
        const unsubscribeMessage = {
          action: "unsubscribe",
          topic:
            wsData.payload.workOrderCode ||
            wsData.payload.topic ||
            selectedWorkOrder,
        };
        sendMessage(unsubscribeMessage);
        return;
      }

      // Tampilkan modal seperti sebelumnya
      const modalDataToSet = {
        productName: wsData.payload.productName,
        kanban: wsData.payload.kanbanDescription,
        quantity: wsData.payload.totalQuantity,
      };

      setModalData(modalDataToSet);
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

  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: true,
      title: "Shoping List",
      headerStyle: { backgroundColor: "black" },
      headerTintColor: "#fff",
      headerTitleStyle: { fontWeight: "bold" },
    });
  }, [navigation]);

  const headerContent = () => {
    return <></>;
  };

  const handleStart = async (workOrderId) => {
    try {
      const response = await workOrderService.startShopingList(workOrderId);
      if (response.status === 200) {
        ToastAndroid.show(
          "Shopping list started successfully",
          ToastAndroid.SHORT
        );

        // Subscribe to WebSocket topic using the work order code
        // const workOrderItem = workOrders.find((wo) => wo.id === workOrderId);
        // const topic =
        //   workOrderItem?.code || response?.data?.code || String(workOrderId);

        // setSelectedWorkOrder(topic);

        // // Ensure websocket is connected before sending subscribe
        // if (!isConnected) {
        //   console.log(
        //     "WebSocket not connected. Connecting now before subscribing..."
        //   );
        //   await connectWebSocket();

        //   // Wait for connection to be established
        //   let retryCount = 0;
        //   const maxRetries = 10;

        //   while (!isConnected && retryCount < maxRetries) {
        //     console.log(
        //       `Waiting for WebSocket connection... (${
        //         retryCount + 1
        //       }/${maxRetries})`
        //     );
        //     await new Promise((resolve) => setTimeout(resolve, 500));
        //     retryCount++;
        //   }

        //   if (!isConnected) {
        //     console.log("Failed to establish WebSocket connection");
        //     ToastAndroid.show(
        //       "WebSocket connection failed",
        //       ToastAndroid.SHORT
        //     );
        //     return;
        //   }
        // }

        // // Add a small delay to ensure connection is stable
        // await new Promise((resolve) => setTimeout(resolve, 1000));

        // const subscribeMessage = {
        //   action: "subscribe",
        //   topic,
        // };
        const websocketUrl = await SecureStore.getItemAsync("websocketUrl");
        const socket = new WebSocket(websocketUrl);
        socketRef.current = socket;
        socket.onopen = () => {
          socket.send(
            JSON.stringify({
              action: "subscribe",
              topic: response.code,
            })
          );
          console.log("Successfully subscribed to web socket");
        };
        socket.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            setWsData(data);
            console.log("data ws :", data);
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

        // const sendResult = sendMessage(subscribeMessage);

        // if (sendResult) {
        //   console.log("Subscribe message sent successfully");
        // } else {
        //   console.log("Failed to send subscribe message");
        // }
      } else {
        console.log("Failed to start shopping list:", response?.message);
        ToastAndroid.show(
          response?.message || "Failed to start shopping list",
          ToastAndroid.SHORT
        );
      }
    } catch (error) {
      console.error("Error starting shopping list:", error);
      ToastAndroid.show(
        error?.message || "Error starting shopping list",
        ToastAndroid.SHORT
      );
    }
  };

  return (
    <View>
      <View
        style={{ backgroundColor: "black", paddingTop: 25, paddingBottom: 20 }}
      >
        {wsConnectionError ? (
          <Text style={styles.wsErrorText}>{wsConnectionError}</Text>
        ) : null}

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
          <TouchableOpacity onPress={() => console.log("waiting")}>
            <Text style={{ color: "white" }}>Waiting</Text>
          </TouchableOpacity>

          {/* Tombol 2 */}
          <TouchableOpacity onPress={() => console.log("inProgress")}>
            <Text style={{ color: "white" }}>In Progress</Text>
          </TouchableOpacity>

          {/* Tombol 3 */}
          <TouchableOpacity onPress={() => console.log("completed")}>
            <Text style={{ color: "white" }}>Completed</Text>
          </TouchableOpacity>
        </View>
      </View>
      <View>
        <View style={styles.container}>
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ flexGrow: 1 }}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[theme.colors.primary]}
                tintColor={theme.colors.primary}
              />
            }
          >
            {workOrders?.map((workOrder, index) => {
              const isExpanded = expandedCards[workOrder.id];
              const materials = workOrderMaterials[workOrder.id] || [];
              const isLoadingMaterials =
                loadingMaterials[workOrder.id] || false;

              return (
                <View key={index} style={styles.cardWoContainer}>
                  <TouchableOpacity
                    style={styles.cardWo}
                    onPress={() => toggleExpanded(workOrder.id)}
                  >
                    <View>
                      <Text style={styles.workOrderCode}>{workOrder.code}</Text>
                      <Text style={styles.workOrderPpic}>
                        {workOrder.ppic_name}
                      </Text>
                      <Text style={styles.workOrderDate}>
                        {formatDateTime(workOrder.created_at)}
                      </Text>
                    </View>
                    <View style={styles.rightSection}>
                      <TouchableOpacity
                        style={styles.dropdownIcon}
                        onPress={() => toggleExpanded(workOrder.id)}
                      >
                        <Ionicons
                          name={isExpanded ? "chevron-up" : "chevron-down"}
                          size={24}
                          color={theme.colors.gray.dark}
                        />
                      </TouchableOpacity>
                    </View>
                  </TouchableOpacity>

                  {isExpanded && (
                    <View style={styles.materialList}>
                      <Text style={styles.materialListTitle}>Materials:</Text>

                      {isLoadingMaterials ? (
                        <View style={styles.loadingContainer}>
                          <ActivityIndicator
                            size="small"
                            color={theme.colors.primary}
                          />
                          <Text style={styles.loadingText}>
                            Loading materials...
                          </Text>
                        </View>
                      ) : materials.length > 0 ? (
                        materials.map((product, prodIndex) => {
                          const productKey = `${workOrder.id}_${prodIndex}`;
                          const isProductExpanded =
                            expandedProducts[productKey];

                          return (
                            <View
                              key={prodIndex}
                              style={styles.productContainer}
                            >
                              {/* Product Header */}
                              <TouchableOpacity
                                style={styles.productHeader}
                                onPress={() =>
                                  toggleProductExpanded(workOrder.id, prodIndex)
                                }
                              >
                                <View style={styles.productInfo}>
                                  <Text style={styles.productName}>
                                    {product.product?.name || "Unknown Product"}
                                  </Text>
                                  <Text style={styles.productQty}>
                                    Qty: {product.quantity || 0}
                                  </Text>
                                </View>
                                <TouchableOpacity
                                  style={styles.productDropdownIcon}
                                  onPress={() =>
                                    toggleProductExpanded(
                                      workOrder.id,
                                      prodIndex
                                    )
                                  }
                                >
                                  <Ionicons
                                    name={
                                      isProductExpanded
                                        ? "chevron-up"
                                        : "chevron-down"
                                    }
                                    size={20}
                                    color={theme.colors.gray.dark}
                                  />
                                </TouchableOpacity>
                              </TouchableOpacity>

                              {/* Kanbans (Materials) - Only show when expanded */}
                              {isProductExpanded && (
                                <>
                                  {product.product?.product_kanbans?.map(
                                    (kanban, kanbanIndex) => (
                                      <View
                                        key={kanbanIndex}
                                        style={styles.kanbanCard}
                                      >
                                        <View style={styles.kanbanInfo}>
                                          <Text style={styles.kanbanCode}>
                                            {kanban.kanban_code}
                                          </Text>
                                          <Text
                                            style={styles.kanbanDescription}
                                          >
                                            {kanban.kanban_description}
                                          </Text>
                                          <Text style={styles.kanbanQty}>
                                            Qty:{" "}
                                            {kanban.total_quantity ||
                                              kanban.quantity ||
                                              0}
                                          </Text>
                                        </View>
                                        <Text style={styles.kanbanRack}>
                                          {kanban.rack || "N/A"}
                                        </Text>
                                      </View>
                                    )
                                  ) || (
                                    <Text style={styles.noKanbanText}>
                                      No kanbans for this product
                                    </Text>
                                  )}
                                </>
                              )}
                            </View>
                          );
                        })
                      ) : (
                        <Text style={styles.noMaterialText}>
                          No products available
                        </Text>
                      )}

                      {!isLoadingMaterials && materials.length > 0 && (
                        <TouchableOpacity
                          style={styles.startShoppingButton}
                          onPress={() => handleStart(workOrder.id)}
                        >
                          <Ionicons
                            name="play-circle"
                            size={20}
                            color="white"
                          />
                          <Text style={styles.startShoppingButtonText}>
                            Start Shopping List
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  )}
                </View>
              );
            })}
          </ScrollView>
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
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cardWoContainer: {
    marginBottom: 10,
  },
  cardWo: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "white",
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.gray.border,
  },
  workOrderCode: {
    fontSize: 16,
    fontWeight: "bold",
    color: theme.colors.primary,
    marginBottom: 4,
  },
  workOrderPpic: {
    fontSize: 14,
    color: theme.colors.text,
    marginBottom: 4,
  },
  workOrderDate: {
    fontSize: 12,
    color: theme.colors.gray.dark,
  },
  rightSection: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
  },
  dropdownIcon: {
    padding: 4,
  },
  startShoppingButton: {
    backgroundColor: theme.colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginTop: 12,
    gap: 8,
  },
  startShoppingButtonText: {
    color: "white",
    fontSize: 14,
    fontWeight: "bold",
  },
  materialList: {
    backgroundColor: theme.colors.gray.light,
    padding: 12,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: theme.colors.gray.border,
  },
  materialListTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: theme.colors.text,
    marginBottom: 8,
  },
  productContainer: {
    marginBottom: 12,
  },
  productHeader: {
    backgroundColor: "white",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: theme.colors.gray.border,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 14,
    fontWeight: "bold",
    color: theme.colors.primary,
    marginBottom: 4,
  },
  productQty: {
    fontSize: 12,
    color: theme.colors.gray.dark,
    fontWeight: "bold",
  },
  productDropdownIcon: {
    padding: 4,
  },
  kanbanCard: {
    backgroundColor: "white",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 10,
    borderRadius: 6,
    marginBottom: 6,
    marginLeft: 12,
    borderWidth: 1,
    borderColor: theme.colors.gray.border,
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.primary,
  },
  kanbanInfo: {
    flex: 1,
  },
  kanbanCode: {
    fontSize: 13,
    fontWeight: "bold",
    color: theme.colors.text,
    marginBottom: 2,
  },
  kanbanDescription: {
    fontSize: 12,
    color: theme.colors.text,
    marginBottom: 2,
  },
  kanbanQty: {
    fontSize: 11,
    color: theme.colors.gray.dark,
  },
  kanbanRack: {
    fontSize: 14,
    fontWeight: "bold",
    color: "white",
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  noKanbanText: {
    fontSize: 11,
    color: theme.colors.gray.dark,
    fontStyle: "italic",
    textAlign: "center",
    padding: 8,
    marginLeft: 12,
  },
  noMaterialText: {
    fontSize: 12,
    color: theme.colors.gray.dark,
    fontStyle: "italic",
    textAlign: "center",
    padding: 10,
  },
  loadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    gap: 8,
  },
  loadingText: {
    fontSize: 12,
    color: theme.colors.gray.dark,
  },
  header: {
    height: 200,
    backgroundColor: "black",
  },
  container: {
    padding: 16,
    backgroundColor: theme.colors.gray.light,
    height: "100%",
  },
  card: {
    backgroundColor: theme.colors.gray.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: theme.colors.gray.border,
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
  // WebSocket Status Styles
  wsStatusBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 8,
    marginHorizontal: 16,
    marginBottom: 8,
  },
  wsStatusContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  wsStatusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  wsStatusText: {
    color: "white",
    fontSize: 12,
    fontWeight: "bold",
  },
  wsButtons: {
    flexDirection: "row",
    gap: 8,
  },
  wsButton: {
    backgroundColor: "rgba(255,255,255,0.2)",
    padding: 6,
    borderRadius: 4,
  },
  wsErrorText: {
    color: "#FF6B6B",
    fontSize: 11,
    textAlign: "center",
    marginHorizontal: 16,
    marginBottom: 8,
  },
});
