import React, { use, useEffect, useState } from "react";
import MainLayout from "../layouts/MainLayout";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
  ScrollView,
} from "react-native";
import { getProducts } from "../services/apiService";
import { TouchableOpacity } from "react-native";
import Header from "../components/Header";
import { useFocusEffect } from "@react-navigation/native";
import materialService from "../services/materialService";
import { Ionicons } from "react-native-vector-icons";
import { theme } from "../core/theme";

function BalanceScreen({ navigation }) {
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
      const response = await materialService.getAll(
        limit,
        currentPage,
        searchInput
      );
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

  useEffect(() => {
    navigation.setOptions({
      headerShown: true,
      title: "Balance",
      headerStyle: { backgroundColor: theme.colors.navbarPrimary },
      headerTintColor: "#fff",
      headerTitleStyle: { fontWeight: "bold" },
    });
  }, [navigation]);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={{ flex: 1 }}>
          {/* HEADER */}
          {/* <View style={styles.header}>
            <Text style={{ fontSize: 22, fontWeight: "600", color: "white" }}>
              Product List
            </Text>
            <Ionicons
              name="person-outline"
              size={24}
              color="#fff"
              style={{ marginRight: 15 }}
              onPress={() => setShowModal(true)}
            />
          </View> */}

          {/* CONTENT BODY */}
          <View style={styles.contentBody}>
            {/* Search */}
            {/* <TextInput
              placeholder="Search material..."
              onChangeText={onSearch}
              value={searchQuery}
              style={styles.searchInput}
            /> */}
            <View style={styles.searchContainer}>
              {/* Search Icon */}
              <Ionicons
                name="search-outline"
                size={20}
                color="#888"
                style={styles.searchIcon}
              />

              {/* Text Input */}
              <TextInput
                placeholder="Search material..."
                onChangeText={onSearch}
                value={searchQuery}
                style={styles.searchInput}
                placeholderTextColor="#888"
              />

              {/* Filter Icon */}
              <Ionicons
                name="filter-outline"
                size={20}
                color="#888"
                style={styles.filterIcon}
                onPress={() => {
                  // TODO: handle filter action
                }}
              />
            </View>

            {/* Header Card */}
            <View style={styles.headerCard}>
              <Text style={styles.headerName}>Material Name</Text>
              <Text style={styles.headerQty}>Qty</Text>
            </View>

            {/* Product list */}
            {products.length > 0 ? (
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

            {/* Load more */}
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
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  contentBody: {
    flex: 1, // Gunakan flex 1 agar isi menyesuaikan tinggi layar
    // backgroundColor: "#F1F2F3FF",
    paddingHorizontal: 20,
    paddingTop: 20,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingBottom: 30,
    marginTop: 60, // Agar sedikit naik menumpuk header
  },
  headerCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
    // paddingHorizontal: 16,
    marginBottom: 10,
    // marginTop: 10,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "black",
    height: 150,
    alignItems: "center",
    paddingHorizontal: 20,
  },
  headerName: {
    color: "black",
    fontWeight: "bold",
    fontSize: 16,
    width: "50%",
  },
  headerQty: {
    color: "black",
    fontWeight: "bold",
    fontSize: 16,
    width: "50%",
    textAlign: "right",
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
    borderColor: "#E5F1FDFF",
    borderRadius: 20,
    padding: 10,
    marginBottom: 12,
    marginTop: 10,
    fontSize: 15,
    backgroundColor: "#fff",
    marginTop: -45,
    shadowColor: "gray",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 15,
    paddingHorizontal: 10,
    marginBottom: 15,
    height: 54,
    marginTop: -43,
  },

  searchIcon: {
    marginRight: 8,
  },

  filterIcon: {
    marginLeft: 8,
  },

  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#000",
    paddingVertical: 0, // biar sejajar
  },
});

export default BalanceScreen;
