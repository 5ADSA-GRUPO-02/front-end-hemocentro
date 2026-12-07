#  HemoConnect — Frontend Hemocentro

##  Passo a passo — Executar após clonar

### 1. Clone o repositório

```bash
git clone https://github.com/<seu-usuario>/HemoConnect.git
cd HemoConnect/front-end-hemocentro
```

### 2. Instale as dependências

```bash
npm install
```

> Se houver erro de peer dependency, use `npm install --legacy-peer-deps`

### 3. Configure as variáveis de ambiente

Crie um arquivo `.env` na raiz de `front-end-hemocentro/`:

```bash
# .env
EXPO_PUBLIC_API_URL=http://localhost:8000
```

> Substitua `localhost:8000` pelo endereço real do backend caso esteja em outra máquina.

### 4. Inicie o servidor de desenvolvimento

```bash
npm start
# ou
npx expo start
```

O terminal exibirá um **QR Code**.

### 5. Abra no dispositivo

| Plataforma | Como abrir |
|---|---|
| 📱 Celular físico | Leia o QR Code com o app **Expo Go** |
| 🤖 Android (emulador) | Pressione `a` no terminal |
| 🍎 iOS (simulador) | Pressione `i` no terminal (requer macOS + Xcode) |
| 🌐 Web | Pressione `w` no terminal |

---

## 🗂️ Estrutura do projeto

```
front-end-hemocentro/
├── app/                    # Telas (expo-router — file-based routing)
│   ├── _layout.jsx         # Layout raiz com Stack Navigator
│   ├── index.jsx           # Tela de login do hemocentro
│   ├── cadastro.jsx        # Cadastro de novo hemocentro
│   ├── criarAlerta.jsx     # Formulário de criação de alerta
│   ├── previaAlerta.jsx    # Prévia antes de enviar o alerta
│   ├── criarCampanha.jsx   # Formulário de criação de campanha
│   └── tab/                # Telas do menu principal (Tab Navigator)
│       ├── _layout.jsx     # Layout das tabs
│       ├── index.jsx       # Dashboard principal
│       ├── campanhas.jsx   # Gerenciamento de campanhas
│       ├── estoques.jsx    # Estoque de sangue
│       └── perfil.jsx      # Perfil do hemocentro
├── assets/                 # Ícones e imagens
├── components/             # Componentes reutilizáveis
├── services/               # Chamadas à API (axios)
├── app.json                # Configuração do Expo
├── package.json            # Dependências e scripts
└── .gitignore
```

---

## 🛠️ Scripts disponíveis

| Comando | Descrição |
|---|---|
| `npm start` | Inicia o Expo no modo interativo |
| `npm run android` | Abre direto no emulador Android |
| `npm run ios` | Abre direto no simulador iOS |
| `npm run web` | Abre no navegador |

---

## 🎨 Identidade Visual

| Elemento | Valor |
|---|---|
| Vermelho principal | `#A72730` |
| Azul escuro | `#1D3557` |
| Fundo claro | `#F4F7FA` |
| Branco | `#FFFFFF` |
| Fonte | Roboto (via sistema) |

---

## 🔗 Backend

Este frontend consome a API REST do HemoConnect, localizada em `/back-end`.  
Consulte o README do backend para instruções de execução da API.

---

## 📄 Licença

Distribuído sob a licença MIT. Veja o arquivo [`LICENSE`](./LICENSE) para mais detalhes.