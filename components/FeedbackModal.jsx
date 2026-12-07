import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

/**
 * Componente padronizado de Feedback (Sucesso, Atenção, Erro)
 * para todas as telas do HemoConnect Gestor.
 *
 * @param {boolean} visible - Controla se o modal está aberto
 * @param {string} tipo - 'sucesso' | 'alerta' | 'erro'
 * @param {string} titulo - Título em destaque
 * @param {string} mensagem - Texto explicativo
 * @param {string} textoBotao - Texto do botão de confirmação
 * @param {function} onConfirm - Ação disparada ao clicar no botão
 */
export default function FeedbackModal({
  visible = false,
  tipo = "sucesso",
  titulo = "Ação Concluída!",
  mensagem = "Operação realizada com sucesso no sistema.",
  textoBotao = "Concluir",
  onConfirm,
}) {
  const configuracaoTipo = {
    sucesso: {
      icone: "check-circle-outline",
      corIcone: "#10B981",
      corFundoIcone: "#E6F7F2",
      corBotao: "#1D3557",
    },
    alerta: {
      icone: "alert-outline",
      corIcone: "#A72730",
      corFundoIcone: "#FCECEF",
      corBotao: "#A72730",
    },
    radar: {
      icone: "broadcast",
      corIcone: "#A72730",
      corFundoIcone: "#FCECEF",
      corBotao: "#A72730",
    },
    erro: {
      icone: "close-circle-outline",
      corIcone: "#EF4444",
      corFundoIcone: "#FEE2E2",
      corBotao: "#1D3557",
    },
  };

  const estiloAtual = configuracaoTipo[tipo] || configuracaoTipo.sucesso;

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      statusBarTranslucent={true}
    >
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          {/* Círculo do Ícone Temático */}
          <View
            style={[
              styles.iconCircle,
              { backgroundColor: estiloAtual.corFundoIcone },
            ]}
          >
            <MaterialCommunityIcons
              name={estiloAtual.icone}
              size={48}
              color={estiloAtual.corIcone}
            />
          </View>

          {/* Título Principal */}
          <Text style={styles.title}>{titulo}</Text>

          {/* Mensagem Explicativa */}
          <Text style={styles.message}>{mensagem}</Text>

          {/* Botão de Ação */}
          <Pressable
            style={({ pressed }) => [
              styles.confirmButton,
              { backgroundColor: estiloAtual.corBotao },
              pressed && styles.buttonPressed,
            ]}
            onPress={onConfirm}
          >
            <Text style={styles.confirmButtonText}>{textoBotao}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  modalCard: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    paddingVertical: 30,
    paddingHorizontal: 24,
    alignItems: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  iconCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 21,
    fontWeight: "800",
    color: "#1D3557",
    textAlign: "center",
    marginBottom: 10,
    letterSpacing: -0.3,
  },
  message: {
    fontSize: 14.5,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 26,
    paddingHorizontal: 8,
  },
  confirmButton: {
    width: "100%",
    height: 52,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 5,
    elevation: 2,
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
});
