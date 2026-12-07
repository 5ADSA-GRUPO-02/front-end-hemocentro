import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  StatusBar,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Image,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import api from "../services/api";
import { salvarToken, salvarDadosSessao } from "../services/authStorage";
import FeedbackModal from "../components/FeedbackModal";

// Tenta importar router do expo-router se disponivel
let router;
try {
  router = require("expo-router").router;
} catch {
  router = {
    push: (route) => console.log("Navegar para:", route),
    replace: (route) => console.log("Substituir rota por:", route),
  };
}

export default function LoginHemocentroScreen() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Estados para o FeedbackModal
  const [modalFeedback, setModalFeedback] = useState({
    visible: false,
    tipo: "erro",
    titulo: "",
    mensagem: "",
    textoBotao: "OK",
    onConfirm: null,
  });

  const exibirFeedback = (tipo, titulo, mensagem, onConfirm = null, textoBotao = "OK") => {
    setModalFeedback({
      visible: true,
      tipo,
      titulo,
      mensagem,
      textoBotao,
      onConfirm: () => {
        setModalFeedback((prev) => ({ ...prev, visible: false }));
        if (onConfirm) onConfirm();
      },
    });
  };

  const handleLogin = async () => {
    const emailLimpo = email.trim();
    const senhaLimpa = senha.trim();

    if (!emailLimpo || !senhaLimpa) {
      exibirFeedback(
        "alerta",
        "Campos obrigatórios",
        "Por favor, informe o e-mail institucional e a senha para acessar a plataforma."
      );
      return;
    }

    setLoading(true);
    try {
      const response = await api.post("/hemocentro/login", {
        email: emailLimpo.toLowerCase(),
        senha: senhaLimpa,
      });

      if (response.data && response.data.access_token) {
        await salvarToken(response.data.access_token);
        await salvarDadosSessao({
          gestor: response.data.gestor,
          hemocentro: response.data.hemocentro,
        });

        if (router && router.replace) {
          router.replace("/tab");
        } else {
          exibirFeedback(
            "sucesso",
            "Autenticado!",
            `Login realizado com sucesso.${response.data.hemocentro?.nome ? " Bem-vindo(a) " + response.data.hemocentro.nome : ""}`,
            () => router?.replace?.("/tab")
          );
        }
      } else {
        throw new Error("Resposta inválida recebida do servidor de autenticação.");
      }
    } catch (error) {
      let mensagemErro = "Não foi possível realizar o login institucional. Verifique suas credenciais.";

      if (error.response) {
        const status = error.response.status;
        const detalhe = error.response.data?.detail;

        if (status === 401) {
          mensagemErro = detalhe || "E-mail ou senha incorretos. Verifique suas credenciais.";
        } else if (status === 404) {
          mensagemErro = detalhe || "Instituição ou gestor não localizado no banco de dados.";
        } else if (detalhe) {
          mensagemErro = typeof detalhe === "string" ? detalhe : JSON.stringify(detalhe);
        }
      } else if (error.code === "ECONNABORTED" || error.message?.includes("Network Error")) {
        mensagemErro =
          "Servidor offline ou inalcançável. Verifique se o backend FastAPI está em execução na porta 8000 e se o IP no .env está configurado corretamente.";
      }

      exibirFeedback("erro", "Falha de Autenticação", mensagemErro);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    Alert.alert(
      "Google Workspace",
      "Conectando com o login institucional do Hemocentro via Google...",
      [{ text: "OK" }]
    );
  };

  const handleEsqueceuSenha = () => {
    Alert.alert(
      "Recuperar Senha",
      "Um link para redefinição de senha foi enviado para o e-mail cadastrado."
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#F4F7FA" />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardAvoid}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Topo / Header */}
          <View style={styles.headerSection}>
            <View style={styles.iconCard}>
              <MaterialCommunityIcons
                name="hospital-box-outline"
                size={42}
                color="#A72730"
              />
            </View>

            <View style={styles.logoRow}>
              <Text style={styles.logoHemo}>Hemo</Text>
              <Text style={styles.logoConnect}>Connect</Text>
            </View>

            <Text style={styles.slogan}>
              Conectando corações, abastecendo vidas!
            </Text>
          </View>

          {/* Badge Indicativo de Perfil: Sou Hemocentro */}
          <View style={styles.badgeContainer}>
            <Text style={styles.badgeText}>Sou Hemocentro</Text>
          </View>

          {/* Formulário de Login */}
          <View style={styles.formSection}>
            {/* Campo E-mail */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>E-mail</Text>
              <TextInput
                style={styles.textInput}
                placeholder="aluno@sptech.school"
                placeholderTextColor="#94A3B8"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={setEmail}
              />
            </View>

            {/* Campo Senha */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Senha</Text>
              <View style={styles.passwordContainer}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="••••••••"
                  secureTextEntry={!showPassword}
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={senha}
                  onChangeText={setSenha}
                />
                <Pressable
                  hitSlop={12}
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.eyeButton}
                >
                  <MaterialCommunityIcons
                    name={showPassword ? "eye-outline" : "eye-off-outline"}
                    size={22}
                    color="#8E9DAE"
                  />
                </Pressable>
              </View>
            </View>

            {/* Link Esqueceu a Senha */}
            <Pressable
              onPress={handleEsqueceuSenha}
              style={styles.forgotPasswordButton}
            >
              <Text style={styles.forgotPasswordText}>Esqueceu a senha?</Text>
            </Pressable>

            {/* Botão Entrar */}
            <Pressable
              style={({ pressed }) => [
                styles.buttonPrimary,
                pressed && styles.buttonPressed,
              ]}
              onPress={handleLogin}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.buttonPrimaryText}>Entrar</Text>
              )}
            </Pressable>

            {/* Botão Entrar com Google */}
            <Pressable
              style={({ pressed }) => [
                styles.buttonGoogle,
                pressed && styles.buttonGooglePressed,
              ]}
              onPress={handleGoogleLogin}
            >
              <Image
                source={{
                  uri: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c1/Google_%22G%22_logo.svg/48px-Google_%22G%22_logo.svg.png",
                }}
                style={styles.googleIcon}
                resizeMode="contain"
              />
              <Text style={styles.buttonGoogleText}>Entrar com Google</Text>
            </Pressable>
          </View>

          {/* Rodapé / Link de Cadastro */}
          <View style={styles.footerSection}>
            <Text style={styles.footerText}>Não tem uma conta? </Text>
            <Pressable
              onPress={() => {
                if (router && router.push) {
                  router.push("/cadastro");
                }
              }}
            >
              <Text style={styles.registerLink}>Criar conta</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <FeedbackModal
        visible={modalFeedback.visible}
        tipo={modalFeedback.tipo}
        titulo={modalFeedback.titulo}
        mensagem={modalFeedback.mensagem}
        textoBotao={modalFeedback.textoBotao}
        onConfirm={modalFeedback.onConfirm}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F4F7FA",
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    justifyContent: "space-between",
    paddingTop: Platform.OS === "android" ? 36 : 16,
    paddingBottom: 24,
  },
  headerSection: {
    alignItems: "center",
    marginTop: 8,
    marginBottom: 20,
  },
  iconCard: {
    width: 82,
    height: 82,
    borderRadius: 24,
    backgroundColor: "#FCECEF",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: "#FADCE2",
    shadowColor: "#A72730",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },
  logoHemo: {
    fontSize: 32,
    fontWeight: "800",
    color: "#A72730",
    letterSpacing: -0.5,
  },
  logoConnect: {
    fontSize: 32,
    fontWeight: "800",
    color: "#1D3557",
    letterSpacing: -0.5,
  },
  slogan: {
    fontSize: 14.5,
    fontWeight: "500",
    color: "#64748B",
    textAlign: "center",
  },
  badgeContainer: {
    width: "100%",
    height: 48,
    backgroundColor: "#E6EDF4",
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
  },
  badgeText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#5A6E85",
  },
  formSection: {
    width: "100%",
  },
  inputGroup: {
    marginBottom: 18,
  },
  inputLabel: {
    fontSize: 14.5,
    fontWeight: "700",
    color: "#1E293B",
    marginBottom: 8,
  },
  textInput: {
    height: 52,
    backgroundColor: "#FFFFFF",
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 16,
    fontSize: 15,
    color: "#1E293B",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  passwordContainer: {
    height: 52,
    backgroundColor: "#FFFFFF",
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  passwordInput: {
    flex: 1,
    fontSize: 15,
    color: "#1E293B",
  },
  eyeButton: {
    padding: 6,
    justifyContent: "center",
    alignItems: "center",
  },
  forgotPasswordButton: {
    alignSelf: "flex-end",
    marginTop: -2,
    marginBottom: 22,
  },
  forgotPasswordText: {
    fontSize: 13.5,
    fontWeight: "600",
    color: "#1D3557",
  },
  buttonPrimary: {
    width: "100%",
    height: 52,
    backgroundColor: "#1D3557",
    borderRadius: 13,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
    shadowColor: "#1D3557",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  buttonPrimaryText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  buttonGoogle: {
    width: "100%",
    height: 52,
    backgroundColor: "#FFFFFF",
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  googleIcon: {
    width: 20,
    height: 20,
    marginRight: 10,
  },
  buttonGoogleText: {
    color: "#1D3557",
    fontSize: 15,
    fontWeight: "700",
  },
  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  buttonGooglePressed: {
    backgroundColor: "#F8FAFC",
    transform: [{ scale: 0.99 }],
  },
  footerSection: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 28,
    marginBottom: 8,
  },
  footerText: {
    fontSize: 14,
    color: "#64748B",
    fontWeight: "500",
  },
  registerLink: {
    fontSize: 14,
    color: "#A72730",
    fontWeight: "700",
  },
});
