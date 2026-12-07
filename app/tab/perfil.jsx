import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { limparSessao, obterDadosSessao } from "../../services/authStorage";
import { useFeedback } from "../../contexts/FeedbackContext";

// Tenta importar router com fallback seguro
let router;
try {
  router = require("expo-router").router;
} catch {
  router = {
    replace: () => {},
  };
}

export default function PerfilHemocentroScreen() {
  const { mostrarFeedback } = useFeedback();
  const [sessao, setSessao] = useState(null);

  useEffect(() => {
    async function carregarSessao() {
      const dados = await obterDadosSessao();
      if (dados) {
        setSessao(dados);
      }
    }
    carregarSessao();
  }, []);

  const handleItemPress = (titulo) => {
    mostrarFeedback({
      tipo: "alerta",
      titulo,
      mensagem: `Gerenciamento de "${titulo}" da instituição.`,
      textoBotao: "Entendi",
    });
  };

  const handleLogout = () => {
    mostrarFeedback({
      tipo: "alerta",
      titulo: "Sair da conta",
      mensagem: "Deseja realmente encerrar a sessão deste hemocentro?",
      textoBotao: "Sair",
      textoBotaoCancelar: "Cancelar",
      onConfirm: async () => {
        await limparSessao();
        if (router && router.replace) {
          router.replace("/");
        }
      },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#F4F7FA" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Cabeçalho */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Perfil da Instituição</Text>
          <Text style={styles.headerSubtitle}>
            Gerenciamento do hemocentro no HemoConnect Gestor
          </Text>
        </View>

        {/* Card Principal */}
        <View style={styles.mainProfileCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>
              {sessao?.hemocentro?.nome
                ? sessao.hemocentro.nome.slice(0, 2).toUpperCase()
                : "HC"}
            </Text>
          </View>
          <View style={styles.mainInfo}>
            <Text style={styles.institutionName}>
              {sessao?.hemocentro?.nome || "Hemocentro Central"}
            </Text>
            <Text style={styles.subInfoText}>
              {sessao?.hemocentro?.cnpj
                ? `CNPJ: ${sessao.hemocentro.cnpj}`
                : "CNPJ não informado"}
            </Text>
            <Text style={styles.subInfoText}>
              {sessao?.gestor?.nome_completo
                ? `Gestor: ${sessao.gestor.nome_completo} (${sessao.gestor.cargo || "Administrador"})`
                : (sessao?.hemocentro?.endereco || "Endereço não informado")}
            </Text>
          </View>
        </View>

        {/* Seção 1: DADOS INSTITUCIONAIS */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>DADOS INSTITUCIONAIS</Text>
          <View style={styles.menuGroup}>
            <Pressable
              style={({ pressed }) => [
                styles.menuItem,
                styles.menuItemBorder,
                pressed && styles.itemPressed,
              ]}
              onPress={() => handleItemPress("Dados Institucionais")}
            >
              <Text style={styles.menuItemText}>Dados Institucionais</Text>
              <MaterialCommunityIcons
                name="chevron-right"
                size={22}
                color="#94A3B8"
              />
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.menuItem,
                styles.menuItemBorder,
                pressed && styles.itemPressed,
              ]}
              onPress={() => handleItemPress("Endereço e Contato")}
            >
              <Text style={styles.menuItemText}>Endereço e Contato</Text>
              <MaterialCommunityIcons
                name="chevron-right"
                size={22}
                color="#94A3B8"
              />
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.menuItem,
                pressed && styles.itemPressed,
              ]}
              onPress={() => handleItemPress("Horário de Funcionamento")}
            >
              <Text style={styles.menuItemText}>Horário de Funcionamento</Text>
              <MaterialCommunityIcons
                name="chevron-right"
                size={22}
                color="#94A3B8"
              />
            </Pressable>
          </View>
        </View>

        {/* Seção 2: EQUIPE / GESTORES */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>EQUIPE / GESTORES</Text>
          <View style={styles.menuGroup}>
            <Pressable
              style={({ pressed }) => [
                styles.menuItem,
                styles.menuItemBorder,
                pressed && styles.itemPressed,
              ]}
              onPress={() => handleItemPress("Usuários e Permissões")}
            >
              <Text style={styles.menuItemText}>Usuários e Permissões</Text>
              <MaterialCommunityIcons
                name="chevron-right"
                size={22}
                color="#94A3B8"
              />
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.menuItem,
                pressed && styles.itemPressed,
              ]}
              onPress={() => handleItemPress("Alterar Senha")}
            >
              <Text style={styles.menuItemText}>Alterar Senha</Text>
              <MaterialCommunityIcons
                name="chevron-right"
                size={22}
                color="#94A3B8"
              />
            </Pressable>
          </View>
        </View>

        {/* Seção 3: NOTIFICAÇÕES DE ALERTA */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>NOTIFICAÇÕES DE ALERTA</Text>
          <View style={styles.menuGroup}>
            <Pressable
              style={({ pressed }) => [
                styles.menuItem,
                styles.menuItemBorder,
                pressed && styles.itemPressed,
              ]}
              onPress={() => handleItemPress("Gerenciamento de Alertas")}
            >
              <Text style={styles.menuItemText}>Gerenciamento de Alertas</Text>
              <MaterialCommunityIcons
                name="chevron-right"
                size={22}
                color="#94A3B8"
              />
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.menuItem,
                pressed && styles.itemPressed,
              ]}
              onPress={() => handleItemPress("Campanhas Integradas")}
            >
              <Text style={styles.menuItemText}>Campanhas Integradas</Text>
              <MaterialCommunityIcons
                name="chevron-right"
                size={22}
                color="#94A3B8"
              />
            </Pressable>
          </View>
        </View>

        {/* Seção 4: TERMOS E PRIVACIDADE */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>TERMOS E PRIVACIDADE</Text>
          <View style={styles.menuGroup}>
            <Pressable
              style={({ pressed }) => [
                styles.menuItem,
                styles.menuItemBorder,
                pressed && styles.itemPressed,
              ]}
              onPress={() => handleItemPress("Tratamento de Dados")}
            >
              <Text style={styles.menuItemText}>Tratamento de Dados</Text>
              <MaterialCommunityIcons
                name="chevron-right"
                size={22}
                color="#94A3B8"
              />
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.menuItem,
                pressed && styles.itemPressed,
              ]}
              onPress={() => handleItemPress("Políticas e Termos")}
            >
              <Text style={styles.menuItemText}>Políticas e Termos</Text>
              <MaterialCommunityIcons
                name="chevron-right"
                size={22}
                color="#94A3B8"
              />
            </Pressable>
          </View>
        </View>

        {/* Botão Sair da Conta */}
        <Pressable
          style={({ pressed }) => [
            styles.logoutButton,
            pressed && styles.buttonPressed,
          ]}
          onPress={handleLogout}
        >
          <Text style={styles.logoutButtonText}>Sair da conta</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F4F7FA",
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 28,
  },
  header: {
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: "#1D3557",
    letterSpacing: -0.4,
  },
  headerSubtitle: {
    fontSize: 13.5,
    color: "#64748B",
    fontWeight: "500",
    marginTop: 4,
  },
  mainProfileCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 5,
    elevation: 1,
    marginBottom: 22,
  },
  avatarCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#1D3557",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  avatarText: {
    fontSize: 22,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: 0.5,
  },
  mainInfo: {
    flex: 1,
  },
  institutionName: {
    fontSize: 19,
    fontWeight: "800",
    color: "#1D3557",
    marginBottom: 4,
    letterSpacing: -0.2,
  },
  subInfoText: {
    fontSize: 13.5,
    color: "#64748B",
    fontWeight: "500",
    lineHeight: 19,
  },
  sectionContainer: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#64748B",
    marginBottom: 8,
    marginLeft: 4,
    letterSpacing: 0.5,
  },
  menuGroup: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 3,
    elevation: 1,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: 52,
    paddingHorizontal: 16,
    backgroundColor: "#FFFFFF",
  },
  menuItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  menuItemText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1D3557",
  },
  itemPressed: {
    backgroundColor: "#F8FAFC",
  },
  logoutButton: {
    width: "100%",
    height: 52,
    backgroundColor: "#A72730",
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 6,
    marginBottom: 10,
    shadowColor: "#A72730",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  logoutButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
});
