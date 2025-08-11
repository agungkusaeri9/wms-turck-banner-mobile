import Logo from "../components/Logo";
import Button from "../components/Button";
import TextInput from "../components/TextInput";
import { theme } from "../core/theme";
import authService, { loginService } from "../services/authService";
import { Ionicons } from "react-native-vector-icons";
import {
  ActivityIndicator,
  StyleSheet,
  ToastAndroid,
  View,
  Text,
} from "react-native";
import AuthLayout from "../layouts/AuthLayout";
import { isLogin } from "../middleware/authMiddleware";
import ApiConfigModal from "../components/apiModalConfig";
import React, { useContext, useState } from "react";
import { AuthContext } from "../context/authContext";

export default function LoginScreen({ navigation }) {
  const { login } = useContext(AuthContext);
  const [showModal, setShowModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState({ value: "admin", error: "" });
  const [password, setPassword] = useState({ value: "123123", error: "" });

  // const CekLogin = async () => {
  //   try {
  //     const cek = await isLogin();
  //     console.log("Check : ", cek);
  //     if (cek) {
  //       navigation.navigate("Main");
  //     }
  //   } catch (error) {
  //     console.log("error login", error);
  //   }
  // };

  // useEffect(() => {
  //   CekLogin();
  // }, []);

  const onLoginPressed = async () => {
    setIsLoading(true);
    try {
      setIsLoading(true);
      const response = await authService.login(email.value, password.value);
      console.log("response : ", response);
      if (response.status == 422) {
        Object.keys(response.errors).forEach((key) => {
          const message = response.errors[key]?.[0];
          ToastAndroid.show(message, ToastAndroid.SHORT);
        });
      }
      if (response.status == 401) {
        ToastAndroid.show(response.message, ToastAndroid.SHORT);
      }

      if (response.status == 200) {
        await login(response.data.token);
        navigation.reset({
          index: 0,
          routes: [{ name: "Main" }],
        });
      }
    } catch (error) {
      console.log("Error ", error);
    } finally {
      setIsLoading(false);
    }
  };

  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Ionicons
          name="settings-outline"
          size={24}
          color="#fff"
          style={{ marginRight: 15 }}
          onPress={() => setShowModal(true)}
        />
      ),
    });
  }, [navigation]);

  const handleSaveApiConfig = async () => {
    console.log("ok");
  };

  return (
    <AuthLayout>
      <View style={{ justifyContent: "center", alignItems: "center", flex: 1 }}>
        <View style={styles.containerTitle}>
          <Logo height={80} width={80} />
          {/* <Header>LOGIN</Header> */}
          <Text style={styles.title}>Warehouse Management System</Text>
        </View>
        <TextInput
          label="Email"
          returnKeyType="next"
          value={email.value}
          onChangeText={(text) => setEmail({ value: text, error: "" })}
          error={!!email.error}
          errorText={email.error}
          autoCapitalize="none"
          autoCompleteType="email"
          textContentType="emailAddress"
          keyboardType="email-address"
        />
        <TextInput
          label="Password"
          returnKeyType="done"
          value={password.value}
          onChangeText={(text) => setPassword({ value: text, error: "" })}
          error={!!password.error}
          errorText={password.error}
          secureTextEntry
        />
        <Button mode="contained" onPress={onLoginPressed} disabled={isLoading}>
          {isLoading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            "Login"
          )}{" "}
        </Button>
      </View>
      <ApiConfigModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        onSave={handleSaveApiConfig}
      />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  containerTitle: {
    alignItems: "center",
    textAlign: "center",
    marginBottom: 30,
  },
  errorContainer: {
    // marginVertical: 8,
    backgroundColor: theme.colors.error,
    padding: 8,
    borderRadius: 4,
    width: "100%",
  },
  errorText: {
    fontSize: 12,
    color: "white",
    textAlign: "center",
  },
  title: {
    fontSize: 28,
    textAlign: "center",
    fontWeight: "semibold",
    marginTop: 30,
  },
});
