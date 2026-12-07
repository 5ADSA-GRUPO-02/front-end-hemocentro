
import React, {
  createContext,
  useCallback,
  useContext,
  useState,
} from "react";
import FeedbackModal from "../components/FeedbackModal";

const FeedbackContext = createContext(null);

export function FeedbackProvider({ children }) {
  const [feedback, setFeedback] = useState({
    visible: false,
    tipo: "sucesso",
    titulo: "",
    mensagem: "",
    textoBotao: "Concluir",
    onConfirm: null,
  });

  const mostrarFeedback = useCallback(({
    tipo = "sucesso",
    titulo = "Ação Concluída!",
    mensagem = "",
    textoBotao = "Concluir",
    onConfirm = null,
  }) => {
    setFeedback({
      visible: true,
      tipo,
      titulo,
      mensagem,
      textoBotao,
      onConfirm,
    });
  }, []);

  const fecharFeedback = useCallback(() => {
    setFeedback((atual) => ({
      ...atual,
      visible: false,
    }));
  }, []);

  const confirmarFeedback = useCallback(() => {
    const acao = feedback.onConfirm;

    fecharFeedback();

    if (acao) {
      acao();
    }
  }, [feedback.onConfirm, fecharFeedback]);

  return (
    <FeedbackContext.Provider
      value={{ mostrarFeedback, fecharFeedback }}
    >
      {children}

      <FeedbackModal
        visible={feedback.visible}
        tipo={feedback.tipo}
        titulo={feedback.titulo}
        mensagem={feedback.mensagem}
        textoBotao={feedback.textoBotao}
        onConfirm={confirmarFeedback}
      />
    </FeedbackContext.Provider>
  );
}

export function useFeedback() {
  const context = useContext(FeedbackContext);

  if (!context) {
    throw new Error(
      "useFeedback deve ser utilizado dentro de FeedbackProvider."
    );
  }

  return context;
}
