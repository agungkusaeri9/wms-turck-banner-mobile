import React, { use, useEffect, useState } from "react";
import MainLayout from "../layouts/MainLayout";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { getProducts } from "../services/apiService";
import { TouchableOpacity } from "react-native";
import Header from "../components/Header";
import { useFocusEffect } from "@react-navigation/native";

function BalanceScreen() {
  const [products, setProducts] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMoreData, setHasMoreData] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const limit = 10;
  const [refreshing, setRefreshing] = useState(false);

  const CekLogin = async () => {
    try {
      const cek = await isLogin();
      if (!cek) {
        navigation.navigate("LogoutScreen");
      }
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    CekLogin();
    if (hasMoreData) {
      fetchProducts(limit, currentPage, searchQuery);
    }
  }, [currentPage, hasMoreData]);

  useFocusEffect(
    React.useCallback(() => {
      if (hasMoreData) {
        fetchProducts(limit, currentPage, searchQuery);
      }
    }, [currentPage, hasMoreData])
  );

  const fetchProducts = async (limit, currentPage, searchInput) => {
    setIsLoading(true);
    try {
      const response = await getProducts(limit, currentPage, searchInput);
      if (response.data.length > 0) {
        // Menghindari duplikasi data produk
        setProducts((prevProducts) => {
          const newProducts = response.data.filter(
            (newProduct) =>
              !prevProducts.some((product) => product.id === newProduct.id)
          );
          return [...prevProducts, ...newProducts];
        });
      }

      // Cek apakah masih ada data untuk dimuat
      if (
        response.data.length < limit ||
        (response.meta &&
          response.meta.pagination.current_page >=
            response.meta.pagination.last_page)
      ) {
        setHasMoreData(false); // Jika sudah sampai halaman terakhir atau data kurang dari limit
      }
    } catch (err) {
      console.log(err);
    } finally {
      setIsLoading(false); // Selesai loading
    }
  };

  // Fungsi untuk memuat data lebih lanjut
  const loadMoreData = () => {
    if (!isLoading && hasMoreData) {
      setCurrentPage((prevPage) => prevPage + 1); // Naikkan currentPage
    }
  };

  const onSearch = (text) => {
    setSearchQuery(text);
    setProducts([]);
    setCurrentPage(1);
    setHasMoreData(true);
    fetchProducts(limit, 1, text);
  };

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    setProducts([]);
    setCurrentPage(1);
    setHasMoreData(true);
    fetchProducts(limit, 1, searchQuery).finally(() => setRefreshing(false));
  }, [searchQuery]);

  return (
    <MainLayout refreshing={refreshing} onRefresh={onRefresh}>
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
          Balance
        </Text>
        <TouchableOpacity onPress={onRefresh} disabled={refreshing}>
          <Text style={{ fontSize: 22 }}>{refreshing ? "⏳" : "🔄"}</Text>
        </TouchableOpacity>
      </View>
      <View>
        <TextInput
          placeholder="Search material..."
          onChangeText={onSearch}
          value={searchQuery}
          style={styles.searchInput}
        />
      </View>
      <View style={styles.headerCard}>
        <Text style={styles.headerName}>Material Name</Text>
        <Text style={styles.headerQty}>Qty</Text>
      </View>

      {products && products.length > 0 ? (
        products.map((product, index) => (
          <View style={styles.productCard} key={`${product.id}-${index}`}>
            <Text style={styles.productName}>{product.description}</Text>
            <View style={styles.qtyBadge}>
              <Text style={styles.productQty}>{product.balance}</Text>
            </View>
          </View>
        ))
      ) : !isLoading ? (
        <Text style={{ textAlign: "center", marginTop: 20 }}>
          No products found
        </Text>
      ) : null}

      {/* Tombol Load More */}
      {products.length >= limit && hasMoreData && (
        <TouchableOpacity onPress={loadMoreData} disabled={isLoading}>
          <Text style={{ fontSize: 12, textAlign: "center" }}>
            {isLoading ? (
              <ActivityIndicator size="small" color="#000" />
            ) : (
              "Load More"
            )}
          </Text>
        </TouchableOpacity>
      )}
    </MainLayout>
  );
}

const styles = StyleSheet.create({
  headerCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#1976d2",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginBottom: 10,
    marginTop: 10,
    elevation: 2,
  },
  headerName: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
    width: "70%",
  },
  headerQty: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
    width: "30%",
    textAlign: "center",
  },
  productCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  productName: {
    fontSize: 15,
    color: "#222",
    width: "70%",
    fontWeight: "500",
  },
  qtyBadge: {
    backgroundColor: "#e3f2fd",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 6,
    minWidth: 50,
    alignItems: "center",
    justifyContent: "center",
  },
  productQty: {
    color: "#1976d2",
    fontWeight: "bold",
    fontSize: 16,
    textAlign: "center",
  },
  searchInput: {
    borderWidth: 1,
    borderColor: "#1976d2",
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
    marginTop: 10,
    fontSize: 15,
    backgroundColor: "#fff",
  },
});

export default BalanceScreen;
