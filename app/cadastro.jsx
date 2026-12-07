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
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFeedback } from "../contexts/FeedbackContext";

// Tenta importar router com fallback seguro
let router;
try {
  router = require("expo-router").router;
} catch {
  router = {
    push: () => {},
    back: () => {},
  };
}

export default function CadastroHemocentroScreen() {
  const { mostrarFeedback } = useFeedback();
  const [nome, setNome] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [responsavel, setResponsavel] = useState("");
  const [registroInstitucional, setRegistroInstitucional] = useState("");
  const [loading, setLoading] = useState(false);

  // Máscara para CNPJ (00.000.000/0001-00)
  const formatarCNPJ = (valor) => {
    const apenasDigitos = valor.replace(/\D/g, "").slice(0, 14);
    if (apenasDigitos.length <= 2) return apenasDigitos;
    if (apenasDigitos.length <= 5) return `${apenasDigitos.slice(0, 2)}.${apenasDigitos.slice(2)}`;
    if (apenasDigitos.length <= 8) return `${apenasDigitos.slice(0, 2)}.${apenasDigitos.slice(2, 5)}.${apenasDigitos.slice(5)}`;
    if (apenasDigitos.length <= 12) return `${apenasDigitos.slice(0, 2)}.${apenasDigitos.slice(2, 5)}.${apenasDigitos.slice(5, 8)}/${apenasDigitos.slice(8)}`;
    return `${apenasDigitos.slice(0, 2)}.${apenasDigitos.slice(2, 5)}.${apenasDigitos.slice(5, 8)}/${apenasDigitos.slice(8, 12)}-${apenasDigitos.slice(12, 14)}`;
  };

  // Máscara para Telefone ((11) 4002-8922 ou (11) 94002-8922)
  const formatarTelefone = (valor) => {
    const apenasDigitos = valor.replace(/\D/g, "").slice(0, 11);
    if (apenasDigitos.length <= 2) return apenasDigitos ? `(${apenasDigitos}` : "";
    if (apenasDigitos.length <= 6) return `(${apenasDigitos.slice(0, 2)}) ${apenasDigitos.slice(2)}`;
    if (apenasDigitos.length <= 10) {
      return `(${apenasDigitos.slice(0, 2)}) ${apenasDigitos.slice(2, 6)}-${apenasDigitos.slice(6)}`;
    }
    return `(${apenasDigitos.slice(0, 2)}) ${apenasDigitos.slice(2, 7)}-${apenasDigitos.slice(7, 11)}`;
  };

  const handleVoltar = () => {
    if (router && router.back) {
      router.back();
    }
  };

  const handleContinuar = async () => {
    if (!nome.trim()) {
      mostrarFeedback({
        tipo: "alerta",
        titulo: "Campo obrigatório",
        mensagem: "Por favor, informe o nome do hemocentro.",
        textoBotao: "Entendi",
      });
      return;
    }
    if (!cnpj.trim()) {
      mostrarFeedback({
        tipo: "alerta",
        titulo: "Campo obrigatório",
        mensagem: "Por favor, informe o CNPJ da instituição.",
        textoBotao: "Entendi",
      });
      return;
    }
    if (!email.trim()) {
      mostrarFeedback({
        tipo: "alerta",
        titulo: "Campo obrigatório",
        mensagem: "Por favor, informe o e-mail institucional.",
        textoBotao: "Entendi",
      });
      return;
    }
    if (!telefone.trim()) {
      mostrarFeedback({
        tipo: "alerta",
        titulo: "Campo obrigatório",
        mensagem: "Por favor, informe o telefone de contato.",
        textoBotao: "Entendi",
      });
      return;
    }
    if (!responsavel.trim()) {
      mostrarFeedback({
        tipo: "alerta",
        titulo: "Campo obrigatório",
        mensagem: "Por favor, informe o nome do responsável.",
        textoBotao: "Entendi",
      });
      return;
    }
    if (!registroInstitucional.trim()) {
      mostrarFeedback({
        tipo: "alerta",
        titulo: "Campo obrigatório",
        mensagem: "Por favor, informe o registro institucional (Ex: MS-123456).",
        textoBotao: "Entendi",
      });
      return;
    }

    setLoading(true);
    try {
      // Simulação de transição / salvamento dos dados da primeira etapa
      setTimeout(() => {
        setLoading(false);
        mostrarFeedback({
          tipo: "sucesso",
          titulo: "Sucesso",
          mensagem: "Dados do hemocentro validados com sucesso!",
          textoBotao: "OK",
          onConfirm: () => {
            if (router && router.push) {
              router.push("/");
            }
          },
        });
      }, 600);
    } catch {
      setLoading(false);
      mostrarFeedback({
        tipo: "erro",
        titulo: "Erro",
        mensagem: "Ocorreu um erro ao processar o cadastro.",
        textoBotao: "Entendi",
      });
    }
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
          {/* Topo / Header com Botão Voltar e Título */}
          <View style={styles.header}>
            <Pressable
              hitSlop={10}
              onPress={handleVoltar}
              style={({ pressed }) => [
                styles.backButton,
                pressed && styles.buttonPressed,
              ]}
            >
              <MaterialCommunityIcons
                name="chevron-left"
                size={26}
                color="#A72730"
              />
            </Pressable>

            <Text style={styles.headerTitle}>Cadastre seu hemocentro</Text>
          </View>

          {/* Formulário de Cadastro */}
          <View style={styles.formContainer}>
            {/* Campo 1: Nome do Hemocentro */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>NOME DO HEMOCENTRO</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Ex: Hemocentro Regional"
                placeholderTextColor="#94A3B8"
                autoCapitalize="words"
                autoCorrect={false}
                value={nome}
                onChangeText={setNome}
              />
            </View>

            {/* Campo 2: CNPJ */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>CNPJ</Text>
              <TextInput
                style={styles.textInput}
                placeholder="00.000.000/0001-00"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
                autoCapitalize="none"
                autoCorrect={false}
                value={cnpj}
                onChangeText={(texto) => setCnpj(formatarCNPJ(texto))}
              />
            </View>

            {/* Campo 3: E-mail Institucional */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>E-MAIL INSTITUCIONAL</Text>
              <TextInput
                style={styles.textInput}
                placeholder="contato@hemocentro.gov.br"
                placeholderTextColor="#94A3B8"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={setEmail}
              />
            </View>

            {/* Campo 4: Telefone */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>TELEFONE</Text>
              <TextInput
                style={styles.textInput}
                placeholder="(11) 4002-8922"
                placeholderTextColor="#94A3B8"
                keyboardType="phone-pad"
                autoCapitalize="none"
                autoCorrect={false}
                value={telefone}
                onChangeText={(texto) => setTelefone(formatarTelefone(texto))}
              />
            </View>

            {/* Campo 5: Responsável */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>RESPONSÁVEL</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Nome do administrador"
                placeholderTextColor="#94A3B8"
                autoCapitalize="words"
                autoCorrect={false}
                value={responsavel}
                onChangeText={setResponsavel}
              />
            </View>

            {/* Campo 6: Registro Institucional */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>REGISTRO INSTITUCIONAL</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Ex: MS-123456"
                placeholderTextColor="#94A3B8"
                autoCapitalize="characters"
                autoCorrect={false}
                value={registroInstitucional}
                onChangeText={setRegistroInstitucional}
              />
            </View>
          </View>

          {/* Botão de Ação Inferior */}
          <View style={styles.footer}>
            <Pressable
              style={({ pressed }) => [
                styles.buttonPrimary,
                pressed && styles.buttonPressed,
              ]}
              onPress={handleContinuar}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.buttonPrimaryText}>Continuar</Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "android" ? 36 : 14,
    paddingBottom: 24,
    justifyContent: "space-between",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
  },
  backButton: {
    width: 42,
    height: 42,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
    marginRight: 14,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1D3557",
    letterSpacing: -0.4,
  },
  formContainer: {
    width: "100%",
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#64748B",
    marginBottom: 8,
    letterSpacing: 0.4,
  },
  textInput: {
    height: 52,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 16,
    fontSize: 15,
    color: "#1D3557",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 2,
    elevation: 1,
  },
  footer: {
    marginTop: 24,
    marginBottom: 8,
  },
  buttonPrimary: {
    width: "100%",
    height: 54,
    backgroundColor: "#A72730",
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#A72730",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 3,
  },
  buttonPrimaryText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
});
