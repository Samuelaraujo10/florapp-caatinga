// Import as funções que precisa do SDK do Firebase
import { initializeApp } from "firebase/app";
import { getStorage } from "firebase/storage";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getFunctions } from "firebase/functions";

// A sua configuração do Firebase para o projeto web
// Terá de substituir estes valores pelos que encontrar na consola do Firebase!
// Vá a: Consola Firebase -> Definições do Projeto -> Geral -> Adicionar app Web (</>)
const firebaseConfig = {
  apiKey: "AIzaSyBxv-lhNcquSsVjUiw6WeLGrdL5lXtyyxw",
  authDomain: "floraapp-caatinga.firebaseapp.com",
  projectId: "floraapp-caatinga",
  storageBucket: "floraapp-caatinga.firebasestorage.app",
  messagingSenderId: "966682998342",
  appId: "1:966682998342:web:bbee0776cba068eb75fc47"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);

// Exportar os serviços do Firebase que vai utilizar pela aplicação
export const storage = getStorage(app);    // Para guardar imagens das plantas
export const db = getFirestore(app);       // Para guardar os dados textuais/histórico
export const auth = getAuth(app);          // Para login e registo de utilizadores
export const functions = getFunctions(app); // Para chamar funções do Cloud Vision
