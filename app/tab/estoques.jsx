
import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import api from "../../services/api";
import { useFeedback } from "../../contexts/FeedbackContext";

// Tenta importar router com fallback seguro
let router;

try {
  router = require("expo-router").router;
} catch {
  router = {
    back: () => {},
  };
}

// Calcula o status usando os mesmos limites do backend
const calcularStatus = (quantidade, capacidade) => {
  if (!capacidade || capacidade <= 0) {
    return {
      label: "Sem capacidade",
      corTexto: "#64748B",
      corBadge: "#F1F5F9",
      corBarra: "#94A3B8",
    };
  }

  const percentual = (quantidade / capacidade) * 100;

  if (percentual <= 20) {
    return {
      label: "Crítico",
      corTexto: "#A72730",
      corBadge: "#FCECEF",
      corBarra: "#A72730",
    };
  }

  if (percentual <= 50) {
    return {
      label: "Alerta",
      corTexto: "#D4A017",
      corBadge: "#FEF9E7",
      corBarra: "#E9C46A",
    };
  }

  if (percentual <= 90) {
    return {
      label: "Normal",
      corTexto: "#2A9D8F",
      corBadge: "#E6F7F2",
      corBarra: "#2A9D8F",
    };
  }

  return {
    label: "Estável",
    corTexto: "#1D3557",
    corBadge: "#EAF0F7",
    corBarra: "#1D3557",
  };
};

// Converte o registro da API para o formato usado pela tela
const mapearEstoque = (item) => {
  const quantidade = Number(item.quantidade_bolsas ?? 0);
  const capacidade = Number(item.capacidade_recomendada ?? 0);

  const status = calcularStatus(quantidade, capacidade);

  return {
    id: String(item.id ?? item.tipo_sanguineo),
    tipo: item.tipo_sanguineo,
    quantidade,
    capacidade,
    corBadge: status.corBadge,
    corTexto: status.corTexto,
  };
};

export default function EstoquesHemocentroScreen() {
  const { mostrarFeedback } = useFeedback();
  const [filtroAtivo, setFiltroAtivo] = useState("Todos");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [erro, setErro] = useState(null);
  const [estoques, setEstoques] = useState([]);
  const [ajustesEmAndamento, setAjustesEmAndamento] = useState([]);

  // Busca os estoques reais do hemocentro autenticado
  const carregarEstoques = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const response = await api.get("/hemocentro/estoque");

      if (!Array.isArray(response.data)) {
        throw new Error("A resposta da API possui um formato inválido.");
      }

      const mapeados = response.data.map(mapearEstoque);

      // Inclusive quando a API retorna uma lista vazia
      setEstoques(mapeados);
      setErro(null);
    } catch (error) {
      console.error(
        "Erro ao carregar estoque:",
        error?.response?.data || error?.message
      );

      const mensagem =
        error?.response?.data?.detail ||
        "Não foi possível carregar os estoques. Verifique sua conexão e tente novamente.";

      setErro(mensagem);

      // Não substitui dados já carregados por dados fictícios.
      // Se for o primeiro carregamento, a lista permanece vazia.
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    carregarEstoques();
  }, [carregarEstoques]);

  // Ajuste rápido de estoque sincronizado com o banco
  const ajustarEstoque = async (tipo, delta) => {
    const itemAtual = estoques.find((item) => item.tipo === tipo);

    if (!itemAtual) return;

    if (ajustesEmAndamento.includes(tipo)) return;

    if (delta < 0 && itemAtual.quantidade <= 0) {
      mostrarFeedback({
        tipo: "alerta",
        titulo: "Estoque vazio",
        mensagem: "Não existem bolsas para remover.",
        textoBotao: "Entendi",
      });
      return;
    }

    setAjustesEmAndamento((anteriores) => [...anteriores, tipo]);

    try {
      const response = await api.patch(
        `/hemocentro/estoque/${encodeURIComponent(tipo)}/ajuste`,
        { delta }
      );

      // Atualiza com os dados retornados pelo backend
      if (
        response.data &&
        response.data.tipo_sanguineo !== undefined &&
        response.data.quantidade_bolsas !== undefined
      ) {
        const estoqueAtualizado = mapearEstoque(response.data);

        setEstoques((anteriores) =>
          anteriores.map((item) =>
            item.tipo === tipo ? estoqueAtualizado : item
          )
        );
      } else {
        // Se o backend não retornar o registro atualizado,
        // consulta novamente o banco para garantir a sincronização.
        await carregarEstoques();
      }

      setErro(null);
    } catch (error) {
      console.error(
        `Erro ao ajustar estoque ${tipo}:`,
        error?.response?.data || error?.message
      );

      const mensagem =
        error?.response?.data?.detail ||
        `Não foi possível registrar o ajuste de ${tipo} no servidor.`;

      mostrarFeedback({
        tipo: "erro",
        titulo: "Erro ao atualizar estoque",
        mensagem,
        textoBotao: "Entendi",
      });

      // Busca novamente os valores reais do banco
      await carregarEstoques();
    } finally {
      setAjustesEmAndamento((anteriores) =>
        anteriores.filter((item) => item !== tipo)
      );
    }
  };

  const handleVoltar = () => {
    if (router && router.back) {
      router.back();
    }
  };

  const handleNotificacoes = () => {
    const criticos = estoques.filter((item) => {
      const status = calcularStatus(item.quantidade, item.capacidade);
      return status.label === "Crítico";
    });

    if (criticos.length > 0) {
      const nomes = criticos
        .map((item) => `${item.tipo} (${item.quantidade} bolsas)`)
        .join(", ");

      mostrarFeedback({
        tipo: "radar",
        titulo: "Alerta de Estoque Crítico",
        mensagem: `Os seguintes tipos estão em nível crítico: ${nomes}.\n\nRecomenda-se acionar o Radar Inteligente para mobilizar doadores.`,
        textoBotao: "Ir para Home",
        textoBotaoCancelar: "Entendido",
        onConfirm: handleVoltar,
      });
    } else {
      mostrarFeedback({
        tipo: "sucesso",
        titulo: "Estoque Saudável",
        mensagem: "Nenhum tipo sanguíneo está em nível crítico no momento.",
        textoBotao: "Concluir",
      });
    }
  };

  // Filtra os estoques conforme o status calculado
  const estoquesFiltrados = estoques.filter((item) => {
    if (filtroAtivo === "Todos") return true;

    const status = calcularStatus(item.quantidade, item.capacidade);

    return status.label === filtroAtivo;
  });

  const filtros = [
    "Todos",
    "Crítico",
    "Alerta",
    "Normal",
    "Estável",
    "Sem capacidade",
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#F4F7FA" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => carregarEstoques(true)}
            colors={["#A72730"]}
            tintColor="#A72730"
          />
        }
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

            <View style={styles.titleContainer}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                Estoque de Bolsas
              </Text>

              {loading && !refreshing && (
                <ActivityIndicator
                  size="small"
                  color="#A72730"
                  style={{ marginLeft: 8 }}
                />
              )}
            </View>

            <Pressable
              hitSlop={10}
              onPress={handleNotificacoes}
              style={({ pressed }) => [
                styles.iconButton,
                pressed && styles.buttonPressed,
              ]}
            >
              <MaterialCommunityIcons
                name="bell-outline"
                size={22}
                color="#1D3557"
              />
            </Pressable>
          </View>

          <Text style={styles.headerSubtitle}>
            Painel de controle e ajuste
          </Text>
        </View>

        {/* Mensagem de erro */}
        {erro && (
          <View style={styles.errorContainer}>
            <MaterialCommunityIcons
              name="alert-circle-outline"
              size={20}
              color="#A72730"
            />

            <View style={styles.errorTextContainer}>
              <Text style={styles.errorText}>{erro}</Text>

              <Pressable onPress={() => carregarEstoques()}>
                <Text style={styles.retryText}>Tentar novamente</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* Filtros */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersContainer}
        >
          {filtros.map((filtro) => {
            const isSelected = filtroAtivo === filtro;

            return (
              <Pressable
                key={filtro}
                style={[
                  styles.filterPill,
                  isSelected && styles.filterPillActive,
                ]}
                onPress={() => setFiltroAtivo(filtro)}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    isSelected && styles.filterPillTextActive,
                  ]}
                >
                  {filtro}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Carregamento inicial */}
        {loading && estoques.length === 0 && (
          <View style={styles.emptyState}>
            <ActivityIndicator size="large" color="#A72730" />

            <Text style={styles.emptyTitle}>
              Carregando estoques...
            </Text>

            <Text style={styles.emptyDescription}>
              Buscando os dados do banco de dados.
            </Text>
          </View>
        )}

        {/* Erro sem dados carregados */}
        {!loading && estoques.length === 0 && erro && (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons
              name="cloud-alert-outline"
              size={48}
              color="#A72730"
            />

            <Text style={styles.emptyTitle}>
              Não foi possível carregar
            </Text>

            <Text style={styles.emptyDescription}>
              Verifique sua conexão com o servidor e tente novamente.
            </Text>

            <Pressable
              style={styles.retryButton}
              onPress={() => carregarEstoques()}
            >
              <MaterialCommunityIcons
                name="refresh"
                size={18}
                color="#FFFFFF"
              />

              <Text style={styles.retryButtonText}>
                Tentar novamente
              </Text>
            </Pressable>
          </View>
        )}

        {/* Banco sem registros */}
        {!loading && estoques.length === 0 && !erro && (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons
              name="database-search-outline"
              size={48}
              color="#64748B"
            />

            <Text style={styles.emptyTitle}>
              Nenhum estoque cadastrado
            </Text>

            <Text style={styles.emptyDescription}>
              Não existem registros de estoque vinculados a este hemocentro.
              Quando os registros forem cadastrados, aparecerão aqui.
            </Text>

            <Pressable
              style={styles.retryButton}
              onPress={() => carregarEstoques()}
            >
              <MaterialCommunityIcons
                name="refresh"
                size={18}
                color="#FFFFFF"
              />

              <Text style={styles.retryButtonText}>
                Atualizar
              </Text>
            </Pressable>
          </View>
        )}

        {/* Lista de estoques */}
        {!loading && estoques.length > 0 && (
          <View style={styles.stockCardsList}>
            {estoquesFiltrados.map((item) => {
              const status = calcularStatus(
                item.quantidade,
                item.capacidade
              );

              const percentual =
                item.capacidade > 0
                  ? Math.round(
                      (item.quantidade / item.capacidade) * 100
                    )
                  : null;

              const larguraBarra =
                percentual !== null
                  ? `${Math.min(percentual, 100)}%`
                  : "0%";

              const ajustando = ajustesEmAndamento.includes(item.tipo);

              return (
                <View key={item.id} style={styles.stockCard}>
                  {/* Cabeçalho do card */}
                  <View style={styles.cardHeaderRow}>
                    <View style={styles.bloodInfoGroup}>
                      <View
                        style={[
                          styles.bloodBadge,
                          { backgroundColor: item.corBadge },
                        ]}
                      >
                        <Text
                          style={[
                            styles.bloodBadgeText,
                            { color: item.corTexto },
                          ]}
                        >
                          {item.tipo}
                        </Text>
                      </View>

                      <View style={styles.quantitiesColumn}>
                        <Text style={styles.bagsAmountText}>
                          {item.quantidade} /{" "}
                          {item.capacidade > 0
                            ? item.capacidade
                            : "—"}{" "}
                          bolsas
                        </Text>

                        <Text style={styles.capacitySubtext}>
                          {percentual !== null
                            ? `${percentual}% da capacidade recomendada`
                            : "Capacidade não definida"}
                        </Text>
                      </View>
                    </View>

                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: status.corBadge },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusBadgeText,
                          { color: status.corTexto },
                        ]}
                      >
                        {status.label}
                      </Text>
                    </View>
                  </View>

                  {/* Barra de progresso */}
                  <View style={styles.progressBarBackground}>
                    <View
                      style={[
                        styles.progressBarFill,
                        {
                          width: larguraBarra,
                          backgroundColor: status.corBarra,
                        },
                      ]}
                    />
                  </View>

                  {/* Ajuste rápido */}
                  <View style={styles.adjustRow}>
                    <Text style={styles.adjustLabel}>
                      Ajuste rápido de estoque
                    </Text>

                    <View style={styles.stepperContainer}>
                      <Pressable
                        hitSlop={8}
                        disabled={ajustando || item.quantidade <= 0}
                        onPress={() => ajustarEstoque(item.tipo, -1)}
                        style={({ pressed }) => [
                          styles.stepperButton,
                          (pressed || ajustando) && styles.buttonPressed,
                        ]}
                      >
                        <MaterialCommunityIcons
                          name="minus"
                          size={18}
                          color={
                            ajustando || item.quantidade <= 0
                              ? "#CBD5E1"
                              : "#1D3557"
                          }
                        />
                      </Pressable>

                      {ajustando ? (
                        <ActivityIndicator
                          size="small"
                          color="#A72730"
                          style={styles.stepperLoading}
                        />
                      ) : (
                        <Text style={styles.stepperValue}>
                          {item.quantidade}
                        </Text>
                      )}

                      <Pressable
                        hitSlop={8}
                        disabled={ajustando}
                        onPress={() => ajustarEstoque(item.tipo, 1)}
                        style={({ pressed }) => [
                          styles.stepperButton,
                          (pressed || ajustando) && styles.buttonPressed,
                        ]}
                      >
                        <MaterialCommunityIcons
                          name="plus"
                          size={18}
                          color={ajustando ? "#CBD5E1" : "#1D3557"}
                        />
                      </Pressable>
                    </View>
                  </View>
                </View>
              );
            })}

            {/* Filtro sem resultados */}
            {estoquesFiltrados.length === 0 && (
              <View style={styles.filterEmptyState}>
                <MaterialCommunityIcons
                  name="filter-variant"
                  size={36}
                  color="#94A3B8"
                />

                <Text style={styles.emptyTitle}>
                  Nenhum resultado encontrado
                </Text>

                <Text style={styles.emptyDescription}>
                  Não existem estoques com o status "{filtroAtivo}".
                </Text>
              </View>
            )}
          </View>
        )}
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
  paddingTop: 14,
  paddingBottom: 16,
  },

  // Cabeçalho
  header: {
    marginBottom: 22,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 5,
  },
  titleContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
  },
  iconButton: {
    width: 38,
    height: 38,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E9EDF2",
  },
  headerTitle: {
    flex: 1,
    fontSize: 21,
    fontWeight: "800",
    color: "#1D3557",
    letterSpacing: -0.5,
    textAlign: "left",
    marginHorizontal: 12,
  },
  headerSubtitle: {
    fontSize: 13,
    color: "#8491A3",
    fontWeight: "500",
    marginTop: 5,
    marginLeft: 50,
  },

  // Filtros
  filtersContainer: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 18,
    paddingRight: 4,
  },
  filterPill: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E9EDF2",
  },
  filterPillActive: {
    backgroundColor: "#1D3557",
    borderColor: "#1D3557",
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#64748B",
  },
  filterPillTextActive: {
    color: "#FFFFFF",
    fontWeight: "700",
  },

  // Lista e cards
  stockCardsList: {
    gap: 11,
      alignSelf: "stretch",
  justifyContent: "flex-start",
  },
  stockCard: {
  backgroundColor: "#FFFFFF",
  borderRadius: 14,
  padding: 15,
  borderWidth: 1,
  borderColor: "#EDF0F4",
  alignSelf: "stretch",
  flexGrow: 0,
  },
  cardHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  bloodInfoGroup: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    minWidth: 0,
  },
  bloodBadge: {
    width: 43,
    height: 43,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  bloodBadgeText: {
    fontSize: 16,
    fontWeight: "800",
  },
  quantitiesColumn: {
    justifyContent: "center",
    flex: 1,
    minWidth: 0,
  },
  bagsAmountText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#1D3557",
    marginBottom: 3,
    flexShrink: 1,
  },
  capacitySubtext: {
    fontSize: 11,
    color: "#94A3B8",
    fontWeight: "500",
    flexShrink: 1,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    marginLeft: 7,
    flexShrink: 0,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: "700",
  },

  // Progresso
  progressBarBackground: {
    height: 5,
    backgroundColor: "#F1F5F9",
    borderRadius: 5,
    overflow: "hidden",
    marginTop: 15,
    marginBottom: 13,
  },
  progressBarFill: {
    height: "100%",
    borderRadius: 5,
  },

  // Ajuste de estoque
  adjustRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  adjustLabel: {
    flex: 1,
    fontSize: 11,
    fontWeight: "600",
    color: "#94A3B8",
    marginRight: 10,
  },
  stepperContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "#EDF0F4",
    height: 34,
    paddingHorizontal: 4,
  },
  stepperButton: {
    width: 29,
    height: 29,
    justifyContent: "center",
    alignItems: "center",
  },
  stepperValue: {
    fontSize: 13,
    fontWeight: "800",
    color: "#1D3557",
    minWidth: 30,
    textAlign: "center",
  },
  stepperLoading: {
    width: 30,
  },
  buttonPressed: {
    opacity: 0.65,
  },

  // Estados vazios
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 40,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#EDF0F4",
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1D3557",
    textAlign: "center",
    marginTop: 14,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 13,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 20,
  },
  retryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#A72730",
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 10,
    marginTop: 18,
  },
  retryButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },

  // Erros
  errorContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#FCECEF",
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
    gap: 10,
  },
  errorTextContainer: {
    flex: 1,
  },
  errorText: {
    fontSize: 12,
    color: "#A72730",
    lineHeight: 18,
  },
  retryText: {
    color: "#A72730",
    fontSize: 12,
    fontWeight: "800",
    marginTop: 6,
  },
  filterEmptyState: {
    alignItems: "center",
    padding: 25,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#EDF0F4",
  },
});
