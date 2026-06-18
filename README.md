# 🌵 FlorApp Caatinga

**Sua Enciclopédia Digital da Caatinga**

O **FlorApp Caatinga** é um aplicativo web focado na preservação, identificação e documentação da flora única do bioma Caatinga. Ele combina um catálogo interativo de espécies com uma poderosa ferramenta de identificação fotográfica baseada em Inteligência Artificial, além de um portal dinâmico de notícias ambientais.

---

## 🌟 Principais Funcionalidades

### 🌿 Catálogo Interativo de Espécies
- Navegue por um acervo visual e informativo sobre plantas nativas.
- Informações detalhadas, incluindo: nome comum, nome científico, requisitos de água e exposição solar.
- **Busca em tempo real:** Encontre espécies instantaneamente digitando seus nomes.

### 📸 Identificação por IA
- Tire uma foto ou envie uma imagem da galeria de qualquer planta que você encontrar.
- O aplicativo utiliza a API do **Google Cloud Vision** (via Cloud Functions) para analisar a foto e identificar a espécie com precisão.
- Salve o histórico das plantas que você descobriu diretamente no seu perfil.

### 📰 Portal de Notícias (Blog)
- Acompanhe novidades, eventos climáticos e descobertas sobre a Caatinga.
- **Leitura dinâmica:** As notícias são estruturadas em blocos ricos (títulos, textos, múltiplas imagens).
- **Inteligência de tempo:** Mostra dinamicamente quando a notícia foi publicada (ex: "Agora mesmo", "Há 2 h", "Ontem").

### 🛡️ Sistema de Permissões (Admin)
- Aplicativo totalmente protegido e gerenciado dinamicamente via Firestore.
- Apenas usuários com a flag de administrador no banco de dados conseguem visualizar as ferramentas de criação, edição e exclusão de plantas e notícias.
- Usuários comuns possuem uma experiência fluida focada em leitura e identificação.

### 🎨 Interface Moderna (UI/UX)
- Design **Mobile-First** pensado para uso prático em campo pelo celular.
- **Glassmorphism:** Efeitos visuais translúcidos e fundo embaçado com gradientes suaves de verde-esmeralda e lima.
- Menu de navegação inferior ("Bottom Nav") intuitivo e acessível.

---

## 🛠️ Tecnologias Utilizadas

- **Frontend:** React.js + Vite
- **Estilização:** Tailwind CSS (com foco profundo em micro-animações, hover states e flexbox)
- **Ícones:** Lucide React
- **Backend as a Service (BaaS):** Firebase
  - **Firebase Auth:** Autenticação segura via E-mail/Senha e Google.
  - **Firestore Database:** Banco de dados NoSQL em tempo real para armazenamento de Plantas, Notícias, Histórico de Usuários e Permissões.
  - **Firebase Storage:** Armazenamento escalável de imagens com compressão em Base64.
  - **Cloud Functions:** Execução de scripts seguros no lado do servidor para acessar APIs externas (Google Cloud Vision).

---

## 🚀 Como rodar o projeto localmente

1. Clone o repositório:
```bash
git clone https://github.com/Samuelaraujo10/florapp-caatinga.git
```
2. Entre na pasta do projeto:
```bash
cd florapp-caatinga
```
3. Instale as dependências:
```bash
npm install
```
4. Inicie o servidor de desenvolvimento:
```bash
npm run dev
```

---
*Desenvolvido com carinho para a valorização do bioma exclusivamente brasileiro.*
