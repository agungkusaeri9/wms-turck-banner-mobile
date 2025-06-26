import React, { useEffect, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  ActivityIndicator,
  ToastAndroid,
} from "react-native";
import Button from "../components/Button";
import MainLayout from "../layouts/MainLayout";
import { TouchableHighlight, TouchableOpacity } from "react-native";
import { CameraView, CameraType, useCameraPermissions } from "expo-camera";
import { checkQrCode, stockOutCreate } from "../services/apiService";
import { checkAuth, isLogin } from "../middleware/authMiddleware";
import Header from "../components/Header";

function StockOutScreen({ navigation }) {
  const [facing, setFacing] = useState("back");
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [code, setCode] = useState("");
  const [qty, setQty] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [product, setProduct] = useState({
    partNo: "",
    partName: "",
    lotNo: "",
    type: "",
    unit: "",
    description: "",
    department: "",
    area: "",
    rack: "",
  });

  const CekLogin = async () => {
    try {
      const cek = await isLogin();
      if (!cek) {
        navigation.navigate("LogoutScreen");
      }
    } catch (error) {
      // navigation.navigate("LogoutScreen");
      console.log(error);
    }
  };

  useEffect(() => {
    CekLogin();
  }, [navigation]);

  const handleBarcodeScanned = ({ type, data }) => {
    setScanned(true);
    const fetch_product = async (data) => {
      setIsLoading(true);
      try {
        const response = await checkQrCode(data);
        if (response.meta.code == 404) {
          ToastAndroid.show(response.meta.message, ToastAndroid.SHORT);
          return;
        }
        if (response.meta.code == 200) {
          const productData = response.data;
          setProduct({
            partNo: productData.product.part_number.name,
            partName: productData.product.name,
            lotNo: productData.product.lot_number,
            type: productData.product.type.name,
            unit: productData.product.unit.name,
            description: productData.product.description,
            department: productData.product.department.name,
            area: productData.product.area.name,
            rack: productData.product.rack.name,
            qty: productData.product.stock,
          });
          setCode(data);
          setQty(productData.qty);
        }
        setIsLoading(false);
      } catch (error) {
        console.error("Error :", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetch_product(data);
  };

  const handleChangeQty = (newQty) => {
    setQty(newQty);
  };

  if (!permission) {
    // Camera permissions are still loading.
    return <View />;
  }

  if (!permission.granted) {
    // Camera permissions are not granted yet.
    return (
      <View style={styles.container}>
        <Text style={styles.message}>
          We need your permission to show the camera
        </Text>
        <Button
          onPress={requestPermission}
          style={{ backgroundColor: "green", color: "white" }}
        >
          Grant Permission
        </Button>
      </View>
    );
  }

  const handleScanAgain = () => {
    setScanned(false);
    setProduct({
      partNo: "",
      partName: "",
      lotNo: "",
      type: "",
      unit: "",
      description: "",
      department: "",
      area: "",
      rack: "",
    });
    setCode("");
    setQty("");
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    if (code == "") {
      ToastAndroid.show("Please Scan Qr Code", ToastAndroid.SHORT);
      setIsLoading(false);
      return;
    }
    if (qty == "") {
      ToastAndroid.show("Quantity cannot be empty. ", ToastAndroid.SHORT);
      setIsLoading(false);
      return;
    }
    try {
      const response = await stockOutCreate(code, qty);
      if (response.meta.code == 422) {
        Object.keys(response.errors).forEach((key) => {
          const message = response.errors[key]?.[0];
          ToastAndroid.show(message, ToastAndroid.SHORT);
        });
      }
      if (
        response.meta.code == 403 ||
        response.meta.code == 404 ||
        response.meta.code == 500
      ) {
        ToastAndroid.show(response.meta.message, ToastAndroid.SHORT);
      }

      if (response.meta.code == 200) {
        ToastAndroid.show(response.meta.message, ToastAndroid.SHORT);
        handleScanAgain();
      }
    } catch (error) {
      console.log(error);
    } finally {
      setIsLoading(false);
    }
  };

  function toggleCameraFacing() {
    setFacing((current) => (current === "back" ? "front" : "back"));
  }
  return (
    <MainLayout>
      <Header>Scan Qr Stock Out</Header>
      <View>
        <View style={{ alignItems: "center", justifyContent: "center" }}>
          <CameraView
            facing={facing}
            style={{ width: "100%", height: 150 }}
            zoom={0.8}
            barcodeScannerSettings={{
              barcodeTypes: ["qr"],
            }}
            onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
          >
            <View
              style={{
                height: "100%",
                width: "100%",
                justifyContent: "flex-end",
                paddingBottom: 10,
              }}
            >
              <TouchableOpacity
                style={styles.button}
                onPress={toggleCameraFacing}
              >
                <Text
                  style={{
                    color: "#fff",
                    paddingLeft: 10,
                    textAlign: "center",
                  }}
                >
                  Flip Camera
                </Text>
              </TouchableOpacity>
            </View>
          </CameraView>
          {scanned && (
            <TouchableOpacity
              style={{
                backgroundColor: "#007bff",
                paddingHorizontal: 10,
                width: 200,
                borderRadius: 5,
                paddingVertical: 5,
                marginTop: 5,
              }}
              onPress={handleScanAgain}
            >
              <Text style={{ textAlign: "center", color: "#fff" }}>
                Scan Again
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
      <View>
        <TextInput
          value={qty?.toString()}
          onChangeText={handleChangeQty}
          autoFocus={false}
          placeholder="Qty"
          style={{
            height: 64,
            width: "100%",
            borderWidth: 1,
            borderColor: "#ccc",
            padding: 10,
            borderRadius: 5,
            marginTop: 10,
            fontSize: 14,
            marginBottom: 10,
          }}
        />
      </View>
      <View>
        <Button
          mode="contained"
          style={styles.buttonSubmit}
          onPress={handleSubmit}
          disabled={scanned == false || isLoading}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            "Submit"
          )}{" "}
        </Button>
      </View>
      <View style={{ marginTop: 10 }}>
        <View style={styles.detailProduct}>
          <Text style={styles.label}>Part No.</Text>
          <Text style={{ width: 10 }}>:</Text>
          <Text style={styles.value}>{product.partNo}</Text>
        </View>
        <View style={styles.detailProduct}>
          <Text style={styles.label}>Part Name</Text>
          <Text style={{ width: 10 }}>:</Text>
          <Text style={styles.value}>{product.partName}</Text>
        </View>
        <View style={styles.detailProduct}>
          <Text style={styles.label}>Lot No.</Text>
          <Text style={{ width: 10 }}>:</Text>
          <Text style={styles.value}>{product.lotNo}</Text>
        </View>
        <View style={styles.detailProduct}>
          <Text style={styles.label}>Type</Text>
          <Text style={{ width: 10 }}>:</Text>
          <Text style={styles.value}>{product.type}</Text>
        </View>
        <View style={styles.detailProduct}>
          <Text style={styles.label}>Unit</Text>
          <Text style={{ width: 10 }}>:</Text>
          <Text style={styles.value}>{product.unit}</Text>
        </View>
        <View style={styles.detailProduct}>
          <Text style={styles.label}>Description</Text>
          <Text style={{ width: 10 }}>:</Text>
          <Text style={styles.value}>{product.description}</Text>
        </View>
        <View style={styles.detailProduct}>
          <Text style={styles.label}>Department</Text>
          <Text style={{ width: 10 }}>:</Text>
          <Text style={styles.value}>{product.department}</Text>
        </View>
        <View style={styles.detailProduct}>
          <Text style={styles.label}>Area</Text>
          <Text style={{ width: 10 }}>:</Text>
          <Text style={styles.value}>{product.area}</Text>
        </View>
        <View style={styles.detailProduct}>
          <Text style={styles.label}>Rack</Text>
          <Text style={{ width: 10 }}>:</Text>
          <Text style={styles.value}>{product.rack}</Text>
        </View>
        <View style={styles.detailProduct}>
          <Text style={styles.label}>Stock</Text>
          <Text style={{ width: 10 }}>:</Text>
          <Text style={styles.value}>{product.qty}</Text>
        </View>
      </View>
    </MainLayout>
  );
}

export default StockOutScreen;
const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  boxScan: {
    height: 170,
  },
  detailProduct: {
    flexDirection: "row",
  },
  label: {
    flex: 1,
    color: "#333",
    width: 130,
    marginBottom: 5,
  },
  value: {
    color: "#333",
    flex: 2, // Menyediakan ruang lebih untuk nilai
    flexWrap: "wrap",
  },
  buttonSubmit: {
    width: "100%",
    backgroundColor: "red",
    padding: 10,
    borderRadius: 5,
    fontSize: 12,
  },
});
