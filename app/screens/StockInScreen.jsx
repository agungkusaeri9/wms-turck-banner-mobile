import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  ToastAndroid,
  StyleSheet,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import MainLayout from "../layouts/MainLayout";
import Header from "../components/Header";
import { checkQrCode, stockInCreate } from "../services/apiService";

export default function StockInScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [step, setStep] = useState("part"); // 'part' | 'rack' | 'done'
  const [isLoading, setIsLoading] = useState(false);

  const [partDetail, setPartDetail] = useState({
    code: "-",
    description: "-",
    specification: "-",
    rackCode: "-",
    quantity: null,
  });
  const [rackDetail, setRackDetail] = useState({ code: "-" });
  const [kanbanCode, setKanbanCode] = useState(null);

  // Step 1: Scan Part
  const handleScanPart = async ({ data }) => {
    if (!data) return;
    setIsLoading(true);
    try {
      setKanbanCode(data);
      const response = await checkQrCode(data);
      console.log(response);
      if (response.status === 200) {
        const d = response.data;
        setPartDetail({
          code: d.code,
          description: d.description,
          specification: d.specification,
          rackCode: d.rack.code,
          quantity: d.stock_in_quantity,
        });
        ToastAndroid.show(
          "Scan Qr Code Part Success. Next Scan Qr Code Rack",
          ToastAndroid.SHORT
        );
        setStep("rack");
      } else {
        ToastAndroid.show(
          response?.message || "Part not found",
          ToastAndroid.SHORT
        );
      }
    } catch (e) {
      ToastAndroid.show(
        e?.message || "Error fetching part",
        ToastAndroid.SHORT
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Step 2: Scan Rack
  const handleScanRack = ({ data }) => {
    if (!data) return;
    if (data !== partDetail.rackCode) {
      ToastAndroid.show("Rack salah", ToastAndroid.SHORT);
      return;
    }
    setRackDetail({ code: data });
    setStep("done");
    ToastAndroid.show("Rack benar, siap submit", ToastAndroid.SHORT);
  };

  // Step 3: Submit
  const handleStockInCreate = async () => {
    setIsLoading(true);
    try {
      const response = await stockInCreate(partDetail.code);
      if (response.status === 200) {
        // ToastAndroid.show("Stock In has been created.", ToastAndroid.SHORT);
        setKanbanCode(null);
        setPartDetail({
          code: "-",
          description: "-",
          specification: "-",
          rackCode: "-",
          quantity: null,
        });
        setRackDetail({ code: "-" });
        setStep("part");
      } else {
        ToastAndroid.show(
          response?.message || "Gagal create stock in",
          ToastAndroid.SHORT
        );
        console.log(response);
      }
    } catch (e) {
      console.log("Error: ", e?.message);

      ToastAndroid.show(e?.message, ToastAndroid.SHORT);
    } finally {
      setIsLoading(false);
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
    });
    setRackDetail({ code: "-" });
    setStep("part");
    setIsLoading(false);
  };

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
      <Header>Scan Qr Stock In</Header>
      <View style={{ alignItems: "center", marginVertical: 10 }}>
        {/* Tombol Refresh */}
        <TouchableOpacity
          style={{
            backgroundColor: "#f0ad4e",
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderRadius: 5,
            marginBottom: 10,
            alignSelf: "flex-start",
          }}
          onPress={handleRefresh}
        >
          <Text style={{ color: "#fff", fontWeight: "bold" }}>Refresh</Text>
        </TouchableOpacity>
        {step === "part" && (
          <>
            <Text style={{ marginBottom: 8, fontWeight: "bold" }}>
              Scan Part QR
            </Text>
            <CameraView
              style={{ width: 250, height: 250, marginBottom: 10 }}
              barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
              onBarcodeScanned={isLoading ? undefined : handleScanPart}
            />
          </>
        )}
        {step === "rack" && (
          <>
            <Text style={{ marginBottom: 8, fontWeight: "bold" }}>
              Scan Rack QR
            </Text>
            <CameraView
              style={{ width: 250, height: 250, marginBottom: 10 }}
              barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
              onBarcodeScanned={isLoading ? undefined : handleScanRack}
            />
          </>
        )}
        <View style={{ width: "100%", marginTop: 10 }}>
          <Text>Part Description: {partDetail.description}</Text>
          <Text>Part Specification: {partDetail.specification}</Text>
          <Text>Rack Code: {partDetail.rackCode}</Text>
          <Text>Quantity: {partDetail.quantity}</Text>
        </View>
        {step === "done" && (
          <TouchableOpacity
            style={{
              marginTop: 20,
              backgroundColor: "#007bff",
              paddingHorizontal: 20,
              paddingVertical: 10,
              borderRadius: 5,
            }}
            onPress={handleStockInCreate}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={{ color: "#fff" }}>Set Selesai</Text>
            )}
          </TouchableOpacity>
        )}
      </View>
    </MainLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
});
