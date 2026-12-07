import React, { useState, useEffect } from "react";
import { useLocalSearchParams } from "expo-router";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  StatusBar,
  TextInput,
  Modal,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import api from "../services/api";
import { useFeedback } from "../contexts/FeedbackContext";

let router;
try {
  router = require("expo-router").router;
} catch {
  router = {
    back: () => {},
    push: () => {},
  };
}

const TIPOS_SANGUINEOS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export default function CriarCampanhaScreen() {
  const { mostrarFeedback } = useFeedback();
  const params = useLocalSearchParams();

const campanhaId = params.campanhaId
  ? String(params.campanhaId)
  : null;

const modoEdicao = Boolean(campanhaId);
  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");
  const [meta, setMeta] = useState("");
  const [tiposSelecionados, setTiposSelecionados] = useState([]);
  const [modalSucessoVisible, setModalSucessoVisible] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erros, setErros] = useState({});

  useEffect(() => {
  if (!modoEdicao) return;

  try {
    const campanha = params.campanha
      ? JSON.parse(params.campanha)
      : null;

    if (!campanha) {
      mostrarFeedback({
        tipo: "erro",
        titulo: "Erro",
        mensagem: "Não foi possível carregar os dados da campanha.",
        textoBotao: "Entendi",
      });
      return;
    }

    setNome(campanha.nome_campanha || "");
    setDescricao(campanha.descricao || "");

    setDataInicio(
      campanha.data_inicio
        ? formatarDataInput(campanha.data_inicio.split("-").reverse().join(""))
        : ""
    );

    setDataFim(
      campanha.data_fim
        ? formatarDataInput(campanha.data_fim.split("-").reverse().join(""))
        : ""
    );

    setMeta(String(campanha.meta_doacoes || ""));

    setTiposSelecionados(
      campanha.tipos_sanguineos_foco
        ? campanha.tipos_sanguineos_foco
            .split(",")
            .map((tipo) => tipo.trim())
            .filter(Boolean)
        : []
    );

  } catch (error) {
    console.error("Erro ao carregar campanha para edição:", error);
  }
}, [modoEdicao, params.campanha]);

  const handleVoltar = () => {
    if (router && router.back) router.back();
  };

  const toggleTipo = (tipo) => {
    setTiposSelecionados((prev) =>
      prev.includes(tipo) ? prev.filter((t) => t !== tipo) : [...prev, tipo]
    );
  };

  // Máscara automática DD/MM/AAAA para digitação
  const formatarDataInput = (valor) => {
    const digitos = valor.replace(/\D/g, "").slice(0, 8);
    if (digitos.length <= 2) return digitos;
    if (digitos.length <= 4) return `${digitos.slice(0, 2)}/${digitos.slice(2)}`;
    return `${digitos.slice(0, 2)}/${digitos.slice(2, 4)}/${digitos.slice(4, 8)}`;
  };

  // Normalização segura para ISO YYYY-MM-DD aceita pelo backend
  const formatarDataISO = (str) => {
    if (!str) return new Date().toISOString().split("T")[0];
    const digitos = str.replace(/\D/g, "");
    if (digitos.length === 8) {
      const dia = digitos.slice(0, 2);
      const mes = digitos.slice(2, 4);
      const ano = digitos.slice(4, 8);
      return `${ano}-${mes}-${dia}`;
    }
    const partes = str.trim().split("/");
    if (partes.length === 3) {
      const [dia, mes, ano] = partes;
      return `${ano.length === 2 ? "20" + ano : ano}-${mes.padStart(2, "0")}-${dia.padStart(2, "0")}`;
    }
    return str.trim();
  };

  const validar = () => {
    const e = {};
    if (!nome.trim()) e.nome = "Informe o nome da campanha.";
    if (!dataInicio.trim()) e.dataInicio = "Informe a data de início.";
    if (!dataFim.trim()) e.dataFim = "Informe o encerramento.";
    if (!meta.trim() || isNaN(Number(meta)) || Number(meta) <= 0)
      e.meta = "Informe uma meta válida (número de bolsas).";
    if (tiposSelecionados.length === 0)
      e.tipos = "Selecione ao menos um tipo sanguíneo.";
    setErros(e);
    return Object.keys(e).length === 0;
  };

 const handleSalvar = async () => {
  if (!validar()) return;

  const inicioISO = formatarDataISO(dataInicio);
  const fimISO = formatarDataISO(dataFim);

  const dataInicioObj = new Date(`${inicioISO}T00:00:00`);
  const dataFimObj = new Date(`${fimISO}T00:00:00`);

  if (
    isNaN(dataInicioObj.getTime()) ||
    isNaN(dataFimObj.getTime()) ||
    dataFimObj < dataInicioObj
  ) {
    mostrarFeedback({
      tipo: "erro",
      titulo: "Período inválido",
      mensagem: "A data de encerramento não pode ser anterior à data de início.",
      textoBotao: "Entendi",
    });
    return;
  }

  setSalvando(true);

  try {
    const campanhaOriginal = modoEdicao && params.campanha
      ? JSON.parse(params.campanha)
      : {};

    const dadosCampanha = {
      nome_campanha: nome.trim(),
      descricao: descricao.trim() || null,
      imagem_banner_url: campanhaOriginal.imagem_banner_url || null,
      tipos_sanguineos_foco: tiposSelecionados.join(", "),
      data_inicio: inicioISO,
      data_fim: fimISO,
      horario_funcionamento:
        campanhaOriginal.horario_funcionamento || "08:00 às 17:00",
      meta_doacoes: parseInt(meta, 10),
    };

    if (modoEdicao) {
      await api.put(
        `/hemocentro/campanhas/${campanhaId}`,
        dadosCampanha
      );
    } else {
      await api.post(
        "/hemocentro/campanhas",
        dadosCampanha
      );
    }

    setModalSucessoVisible(true);

  } catch (error) {
    let detalhe = modoEdicao
      ? "Não foi possível atualizar a campanha."
      : "Não foi possível cadastrar a campanha no momento.";

    if (error.response?.data?.detail) {
      const d = error.response.data.detail;

      if (Array.isArray(d)) {
        detalhe = d.map((item) => item.msg || JSON.stringify(item)).join(", ");
      } else if (typeof d === "string") {
        detalhe = d;
      }
    }

    console.error("Erro ao salvar campanha:", detalhe);

    mostrarFeedback({
      tipo: "erro",
      titulo: modoEdicao ? "Erro ao editar campanha" : "Erro ao criar campanha",
      mensagem: detalhe,
      textoBotao: "Entendi",
    });

  } finally {
    setSalvando(false);
  }
};

  const handleFecharSucesso = () => {
    setModalSucessoVisible(false);
    if (router && router.back) router.back();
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
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTopRow}>
              <Pressable
                hitSlop={10}
                onPress={handleVoltar}
                style={({ pressed }) => [
                  styles.iconButton,
                  pressed && styles.buttonPressed,
                ]}
              >
                <MaterialCommunityIcons
                  name="arrow-left"
                  size={24}
                  color="#1D3557"
                />
              </Pressable>

              <Text style={styles.headerTitle}>
  {modoEdicao ? "Editar Campanha" : "Nova Campanha"}
</Text>

              <View style={styles.iconButton} />
            </View>

            <Text style={styles.headerSubtitle}>
              Preencha as informacoes para lancar a campanha
            </Text>
          </View>

          {/* Card Formulario */}
          <View style={styles.formCard}>
            {/* Nome */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>NOME DA CAMPANHA</Text>
              <TextInput
                style={[styles.fieldInput, erros.nome && styles.fieldInputError]}
                placeholder="Ex: Junho Vermelho 2025"
                placeholderTextColor="#94A3B8"
                value={nome}
                onChangeText={(v) => {
                  setNome(v);
                  if (erros.nome) setErros((e) => ({ ...e, nome: null }));
                }}
              />
              {erros.nome ? <Text style={styles.errorText}>{erros.nome}</Text> : null}
            </View>

            {/* Descricao */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>DESCRICAO (OPCIONAL)</Text>
              <View style={styles.textAreaContainer}>
                <TextInput
                  style={styles.textAreaInput}
                  multiline
                  numberOfLines={3}
                  placeholder="Descreva o objetivo da campanha..."
                  placeholderTextColor="#94A3B8"
                  value={descricao}
                  onChangeText={setDescricao}
                />
              </View>
            </View>

            {/* Periodo */}
            <View style={styles.periodRow}>
              <View style={[styles.fieldGroup, styles.halfField]}>
                <Text style={styles.fieldLabel}>INICIO</Text>
                <TextInput
                  style={[
                    styles.fieldInput,
                    erros.dataInicio && styles.fieldInputError,
                  ]}
                  placeholder="DD/MM/AAAA"
                  placeholderTextColor="#94A3B8"
                  value={dataInicio}
                  onChangeText={(v) => {
                    setDataInicio(formatarDataInput(v));
                    if (erros.dataInicio)
                      setErros((e) => ({ ...e, dataInicio: null }));
                  }}
                  keyboardType="numeric"
                  maxLength={10}
                />
                {erros.dataInicio ? (
                  <Text style={styles.errorText}>{erros.dataInicio}</Text>
                ) : null}
              </View>

              <View style={[styles.fieldGroup, styles.halfField]}>
                <Text style={styles.fieldLabel}>ENCERRAMENTO</Text>
                <TextInput
                  style={[
                    styles.fieldInput,
                    erros.dataFim && styles.fieldInputError,
                  ]}
                  placeholder="DD/MM/AAAA"
                  placeholderTextColor="#94A3B8"
                  value={dataFim}
                  onChangeText={(v) => {
                    setDataFim(formatarDataInput(v));
                    if (erros.dataFim)
                      setErros((e) => ({ ...e, dataFim: null }));
                  }}
                  keyboardType="numeric"
                  maxLength={10}
                />
                {erros.dataFim ? (
                  <Text style={styles.errorText}>{erros.dataFim}</Text>
                ) : null}
              </View>
            </View>

            {/* Meta de bolsas */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>META DE BOLSAS</Text>
              <View
                style={[
                  styles.metaRow,
                  erros.meta && styles.fieldInputError,
                ]}
              >
                <MaterialCommunityIcons
                  name="water-outline"
                  size={20}
                  color="#A72730"
                  style={styles.metaIcon}
                />
                <TextInput
                  style={styles.metaInput}
                  placeholder="Ex: 500"
                  placeholderTextColor="#94A3B8"
                  value={meta}
                  onChangeText={(v) => {
                    setMeta(v);
                    if (erros.meta) setErros((e) => ({ ...e, meta: null }));
                  }}
                  keyboardType="numeric"
                />
                <Text style={styles.metaSuffix}>bolsas</Text>
              </View>
              {erros.meta ? <Text style={styles.errorText}>{erros.meta}</Text> : null}
            </View>

            {/* Tipos sanguineos */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>TIPOS SANGUINEOS ALVO</Text>
              <Text style={styles.fieldHint}>
                Selecione os tipos que a campanha deseja captar
              </Text>
              <View style={styles.bloodTypesGrid}>
                {TIPOS_SANGUINEOS.map((tipo) => {
                  const ativo = tiposSelecionados.includes(tipo);
                  return (
                    <Pressable
                      key={tipo}
                      style={({ pressed }) => [
                        styles.bloodPill,
                        ativo && styles.bloodPillActive,
                        pressed && styles.buttonPressed,
                      ]}
                      onPress={() => {
                        toggleTipo(tipo);
                        if (erros.tipos)
                          setErros((e) => ({ ...e, tipos: null }));
                      }}
                    >
                      <Text
                        style={[
                          styles.bloodPillText,
                          ativo && styles.bloodPillTextActive,
                        ]}
                      >
                        {tipo}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {erros.tipos ? (
                <Text style={styles.errorText}>{erros.tipos}</Text>
              ) : null}
            </View>
          </View>

          {/* Botao */}
          <View style={styles.footer}>
            <Pressable
              style={({ pressed }) => [
                styles.buttonPrimary,
                pressed && styles.buttonPressed,
                salvando && { opacity: 0.7 },
              ]}
              onPress={handleSalvar}
              disabled={salvando}
            >
              {salvando ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <MaterialCommunityIcons
                    name="check"
                    size={20}
                    color="#FFFFFF"
                    style={styles.btnIcon}
                  />
                  <Text style={styles.buttonPrimaryText}>
  {modoEdicao ? "Salvar Alterações" : "Criar Campanha"}
</Text>
                </>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Modal Sucesso */}
      <Modal
        visible={modalSucessoVisible}
        transparent
        animationType="fade"
        onRequestClose={handleFecharSucesso}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.successIconCircle}>
              <MaterialCommunityIcons
                name="check-circle"
                size={52}
                color="#FFFFFF"
              />
            </View>

            <Text style={styles.modalTitle}>
  {modoEdicao ? "Campanha Atualizada!" : "Campanha Criada!"}
</Text>
            <Text style={styles.modalBody}>
  A campanha{" "}
  <Text style={styles.modalHighlight}>{nome}</Text>{" "}
  {modoEdicao
    ? "foi atualizada com sucesso."
    : "foi lançada com sucesso e já está visível para os doadores."}
</Text>

            <View style={styles.modalInfoRow}>
              <View style={styles.modalInfoItem}>
                <MaterialCommunityIcons
                  name="calendar-range"
                  size={16}
                  color="#A72730"
                />
                <Text style={styles.modalInfoText}>
                  {dataInicio} - {dataFim}
                </Text>
              </View>
              <View style={styles.modalInfoItem}>
                <MaterialCommunityIcons
                  name="water-outline"
                  size={16}
                  color="#A72730"
                />
                <Text style={styles.modalInfoText}>Meta: {meta} bolsas</Text>
              </View>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.modalButton,
                pressed && styles.buttonPressed,
              ]}
              onPress={handleFecharSucesso}
            >
              <Text style={styles.modalButtonText}>Voltar as Campanhas</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F4F7FA" },
  keyboardAvoid: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "android" ? 34 : 14,
    paddingBottom: 36,
  },

  // Header
  header: { marginBottom: 22 },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  iconButton: {
    width: 42,
    height: 42,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1D3557",
    letterSpacing: -0.4,
  },
  headerSubtitle: {
    fontSize: 13.5,
    color: "#64748B",
    fontWeight: "500",
    marginTop: 2,
    textAlign: "center",
  },

  // Card
  formCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
    marginBottom: 20,
  },
  fieldGroup: { marginBottom: 16 },
  fieldLabel: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#64748B",
    letterSpacing: 0.5,
    marginBottom: 7,
    textTransform: "uppercase",
  },
  fieldHint: {
    fontSize: 12.5,
    color: "#94A3B8",
    marginBottom: 10,
    marginTop: -4,
  },
  fieldInput: {
    height: 48,
    backgroundColor: "#F4F7FA",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 14,
    fontSize: 14.5,
    color: "#1D3557",
    fontWeight: "500",
  },
  fieldInputError: {
    borderColor: "#A72730",
    backgroundColor: "#FFF5F5",
  },
  textAreaContainer: {
    backgroundColor: "#F4F7FA",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 12,
    minHeight: 84,
  },
  textAreaInput: {
    fontSize: 14.5,
    lineHeight: 21,
    color: "#1D3557",
    textAlignVertical: "top",
  },
  periodRow: { flexDirection: "row", gap: 12 },
  halfField: { flex: 1 },

  // Meta
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F4F7FA",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 14,
    height: 48,
  },
  metaIcon: { marginRight: 8 },
  metaInput: { flex: 1, fontSize: 14.5, color: "#1D3557", fontWeight: "600" },
  metaSuffix: { fontSize: 13.5, color: "#64748B", fontWeight: "500" },

  // Tipos
  bloodTypesGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  bloodPill: {
    width: 54,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    justifyContent: "center",
    alignItems: "center",
  },
  bloodPillActive: {
    backgroundColor: "#A72730",
    borderColor: "#A72730",
    shadowColor: "#A72730",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 2,
  },
  bloodPillText: { fontSize: 14, fontWeight: "700", color: "#1D3557" },
  bloodPillTextActive: { color: "#FFFFFF" },

  errorText: {
    fontSize: 12,
    color: "#A72730",
    fontWeight: "600",
    marginTop: 5,
  },

  // Footer
  footer: { marginTop: 4 },
  buttonPrimary: {
    width: "100%",
    height: 54,
    backgroundColor: "#A72730",
    borderRadius: 16,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#A72730",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 3,
  },
  btnIcon: { marginRight: 8 },
  buttonPrimaryText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  buttonPressed: { opacity: 0.88, transform: [{ scale: 0.99 }] },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  modalContent: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 28,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 8,
  },
  successIconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: "#A72730",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    shadowColor: "#A72730",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1D3557",
    marginBottom: 10,
    letterSpacing: -0.3,
  },
  modalBody: {
    fontSize: 14.5,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 21,
    marginBottom: 20,
  },
  modalHighlight: { fontWeight: "700", color: "#1D3557" },
  modalInfoRow: {
    width: "100%",
    backgroundColor: "#F4F7FA",
    borderRadius: 14,
    padding: 14,
    gap: 10,
    marginBottom: 22,
  },
  modalInfoItem: { flexDirection: "row", alignItems: "center", gap: 8 },
  modalInfoText: { fontSize: 13.5, color: "#1D3557", fontWeight: "600" },
  modalButton: {
    width: "100%",
    height: 50,
    backgroundColor: "#A72730",
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#A72730",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 6,
    elevation: 3,
  },
  modalButtonText: { fontSize: 15, fontWeight: "700", color: "#FFFFFF" },
});
