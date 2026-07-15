/* eslint-disable no-unused-vars */
import { useState, useEffect, createContext, useContext, useRef } from 'react';
import { 
  Search, Image as ImageIcon, History, Home, Plus, Newspaper, 
  ArrowLeft, Camera, Globe, ChevronLeft, Settings, 
  LogOut, Leaf, Droplets, Sun, CheckCircle2, X, Share2
} from 'lucide-react';
import { auth, functions, db, storage } from './firebase';
import { httpsCallable } from 'firebase/functions';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { collection, getDocs, getDoc, addDoc, serverTimestamp, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  onAuthStateChanged, 
  signOut,
  GoogleAuthProvider,
  signInWithPopup,
  updateProfile
} from 'firebase/auth';

import { AppContext } from './AppContext';

const defaultPlants = [
    { 
      name: "Umbuzeiro", 
      scientific: "Spondias tuberosa", 
      img: "https://images.unsplash.com/photo-1622396481328-9b1b78cdd9fd?w=300&h=300&fit=crop",
      description: "A 'árvore sagrada do Sertão'. Armazena água nas raízes para resistir à seca.",
      water: "Baixa",
      sun: "Pleno",
    },
    { 
      name: "Xique-xique", 
      scientific: "Pilosocereus gounellei", 
      img: "https://images.unsplash.com/photo-1518534159516-724bc2f81156?w=300&h=200&fit=crop",
      description: "Cacto arbustivo muito comum, vital como forragem na seca extrema.",
      water: "Muito Baixa",
      sun: "Pleno",
    },
    { 
      name: "Mandacaru", 
      scientific: "Cereus jamacaru", 
      img: "https://images.unsplash.com/photo-1550410787-1644782bb166?w=300&h=200&fit=crop",
      description: "Símbolo de resistência. Flores brancas abrem à noite.",
      water: "Muito Baixa",
      sun: "Pleno",
    },
    { 
      name: "Angico", 
      scientific: "Anadenanthera colubrina", 
      img: "https://images.unsplash.com/photo-1542273917363-3b1817f69a2d?w=300&h=200&fit=crop",
      description: "Madeira nobre e casca rica em taninos, usada na medicina.",
      water: "Média",
      sun: "Pleno",
    }
  ];

const defaultNews = [
    { 
      title: "Previsão aponta para chuvas acima da média no Sertão", 
      img: "https://images.unsplash.com/photo-1541426062085-8025ee743ee0?w=300&h=200&fit=crop",
      time: "Há 2 horas",
      tag: "Clima",
      content: [
        { type: "paragraph", content: "Especialistas do instituto de meteorologia informaram hoje que as precipitações no semiárido devem superar a média histórica neste trimestre." },
        { type: "heading", content: "Impacto Positivo" },
        { type: "paragraph", content: "A expectativa é que as chuvas ajudem a recuperar os principais reservatórios e impulsionem a agricultura familiar na região, trazendo alívio para milhares de produtores." }
      ]
    },
    { 
      title: "Novas espécies medicinais catalogadas este mês", 
      img: "https://images.unsplash.com/photo-1550989460-0adf9ea622e2?w=300&h=200&fit=crop",
      time: "Ontem",
      tag: "Ciência",
      content: [
        { type: "heading", content: "Descoberta Botânica" },
        { type: "paragraph", content: "Botânicos da Universidade Federal identificaram três novas espécies de plantas herbáceas com alto potencial farmacológico escondidas no coração da Caatinga." },
        { type: "image", url: "https://images.unsplash.com/photo-1518534159516-724bc2f81156?w=600&h=400&fit=crop" },
        { type: "paragraph", content: "Testes iniciais revelaram compostos anti-inflamatórios inéditos que poderão ser utilizados em novos medicamentos num futuro próximo." }
      ]
    },
    { 
      title: "Projeto de reflorestamento planta 10 mil mudas", 
      img: "https://images.unsplash.com/photo-1473445763615-5ac840ebda2d?w=300&h=200&fit=crop",
      time: "2 dias atrás",
      tag: "Meio Ambiente",
      content: [
        { type: "paragraph", content: "Uma força-tarefa composta por ONGs locais e voluntários bateu um novo recorde. Em um esforço contínuo para restaurar áreas degradadas, mais de 10 mil mudas de umbuzeiro e aroeira foram plantadas no fim de semana." }
      ]
    }
  ];

const compressImage = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target.result;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 800;
          const MAX_HEIGHT = 800;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.6));
        };
        img.onerror = (e) => reject(e);
      };
      reader.onerror = (e) => reject(e);
    });
  };

const getTimeAgo = (timestamp, fallbackString) => {
    if (!timestamp) return fallbackString || "Agora mesmo";
    
    let date;
    if (typeof timestamp.toDate === 'function') {
      date = timestamp.toDate();
    } else if (timestamp instanceof Date) {
      date = timestamp;
    } else if (timestamp.seconds) {
      date = new Date(timestamp.seconds * 1000);
    } else {
      return fallbackString || "Agora mesmo";
    }
    
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return "Agora mesmo";
    if (diffMins < 60) return `Há ${diffMins} min`;
    if (diffHours < 24) return `Há ${diffHours} h`;
    if (diffDays === 1) return "Ontem";
    if (diffDays < 7) return `Há ${diffDays} dias`;
    
    return date.toLocaleDateString('pt-BR');
  };

export default function App() {
  const [currentScreen, setCurrentScreen] = useState('login');
  const [selectedPlant, setSelectedPlant] = useState(null);
  const [isIdentifying, setIsIdentifying] = useState(false);
  const [identifiedResult, setIdentifiedResult] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [imageFile, setImageFile] = useState(null); // Arquivo real para upload
  const [editingPlant, setEditingPlant] = useState(null);
  const [editingNews, setEditingNews] = useState(null);
  const [selectedNews, setSelectedNews] = useState(null);
  
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('theme') === 'dark';
  });

  const [toast, setToast] = useState({ visible: false, message: '', type: 'info' });
  const [dialog, setDialog] = useState({ visible: false, title: '', message: '', onConfirm: null });

  const showToast = (message, type = 'info') => {
    setToast({ visible: true, message, type });
    setTimeout(() => setToast(prev => ({ ...prev, visible: false })), 3000);
  };

  const showConfirm = (title, message, onConfirm) => {
    setDialog({ visible: true, title, message, onConfirm });
  };

  useEffect(() => {
    if (darkMode) {
      localStorage.setItem('theme', 'dark');
    } else {
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  

  

  

  const [plantsList, setPlantsList] = useState(defaultPlants);
  const [newsList, setNewsList] = useState(defaultNews);

  useEffect(() => {
    const loadFirestoreData = async () => {
      try {
        const plantsSnap = await getDocs(collection(db, 'plants'));
        if (plantsSnap.empty) {
          // Se o banco estiver vazio, importa automaticamente os 4 modelos
          const importedPlants = [];
          for (const p of defaultPlants) {
            const docRef = await addDoc(collection(db, 'plants'), { ...p, createdAt: serverTimestamp(), createdBy: 'system' });
            importedPlants.push({ id: docRef.id, ...p });
          }
          setPlantsList(importedPlants);
        } else {
          setPlantsList(plantsSnap.docs.map(d => ({ id: d.id, ...d.data() })));
        }

        const newsSnap = await getDocs(collection(db, 'news'));
        if (newsSnap.empty) {
          const importedNews = [];
          for (const n of defaultNews) {
            const docRef = await addDoc(collection(db, 'news'), { ...n, createdAt: serverTimestamp(), createdBy: 'system' });
            importedNews.push({ id: docRef.id, ...n });
          }
          setNewsList(importedNews);
        } else {
          setNewsList(newsSnap.docs.map(d => ({ id: d.id, ...d.data() })));
        }
      } catch (err) {
        console.error("Erro ao ler db", err);
      }
    };
    loadFirestoreData();
  }, []);

  // Estados de Autenticação
  // Estados de Autenticação - Movidos para dentro do LoginScreen
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        try {
          const adminDoc = await getDoc(doc(db, 'administradores', currentUser.email));
          setIsAdmin(adminDoc.exists());
        } catch (e) {
          console.error("Erro ao verificar admin", e);
          setIsAdmin(false);
        }

        if (currentScreen === 'login') {
          setCurrentScreen('home');
        }
      } else {
        setIsAdmin(false);
      }
    });
    return () => unsubscribe();
  }, [currentScreen]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setCurrentScreen('login');
    } catch (error) {
      console.error("Erro ao fazer logout", error);
    }
  };

  // Animações suaves
  const scaleHover = "active:scale-95 transition-transform duration-300";

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  
  const contextValue = {
      currentScreen, setCurrentScreen, selectedPlant, setSelectedPlant, 
      isIdentifying, setIsIdentifying, identifiedResult, setIdentifiedResult, 
      previewImage, setPreviewImage, imageFile, setImageFile, 
      editingPlant, setEditingPlant, editingNews, setEditingNews, 
      selectedNews, setSelectedNews, darkMode, setDarkMode, 
      toast, setToast, dialog, setDialog, showToast, showConfirm, 
      plantsList, setPlantsList, newsList, setNewsList, 
      user, setUser, isAdmin, setIsAdmin, handleLogout, scaleHover 
  };

  return (
    <AppContext.Provider value={contextValue}>
      <div className={darkMode ? 'dark' : ''}>

      <div className="bg-emerald-700 md:bg-gray-200/50 dark:bg-gray-950 min-h-[100dvh] flex md:items-center justify-center font-sans">
        <div className="w-full h-[100dvh] md:max-w-[400px] md:h-[850px] bg-white dark:bg-emerald-950 relative md:rounded-[3rem] md:border-[12px] md:border-gray-900 overflow-hidden md:shadow-[0_20px_50px_-12px_rgba(0,0,0,0.5)] flex flex-col">
        <div className="hidden md:block absolute top-0 left-1/2 -translate-x-1/2 w-32 h-7 bg-gray-900 rounded-b-3xl z-[60]"></div>
        
        <div className="flex-1 overflow-hidden relative">
          {currentScreen === 'login' && <LoginScreen />}
          {currentScreen === 'home' && <HomeScreen />}
          {currentScreen === 'search' && <SearchScreen />}
          {currentScreen === 'camera' && <CameraScreen />}
          {currentScreen === 'news' && <NewsScreen />}
          {currentScreen === 'profile' && <ProfileScreen />}
          {currentScreen === 'settings' && <SettingsScreen />}
          {currentScreen === 'addNews' && <AddNewsScreen />}
          {currentScreen === 'newsDetails' && <NewsDetailsScreen />}
          {currentScreen === 'plantDetails' && <PlantDetailsScreen />}
          {currentScreen === 'identificationResult' && <IdentificationResultScreen />}
          
          {/* TOAST OVERLAY */}
          <div className={`absolute top-10 left-1/2 -translate-x-1/2 z-[100] transition-all duration-400 ${toast.visible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 -translate-y-8 scale-95 pointer-events-none'}`}>
            <div className={`px-5 py-3 rounded-full shadow-2xl font-semibold text-[15px] flex items-center gap-3 backdrop-blur-xl border ${
              toast.type === 'error' ? 'bg-red-500/90 text-white border-red-500/50' : 
              toast.type === 'success' ? 'bg-black/80 dark:bg-white/90 text-white dark:text-black border-white/10' : 
              'bg-black/80 dark:bg-white/90 text-white dark:text-black border-white/10'
            }`}>
              {toast.type === 'error' ? <X size={18} /> : <CheckCircle2 size={18} className={toast.type === 'success' ? "text-lime-400" : ""} />}
              {toast.message}
            </div>
          </div>

          {/* CONFIRM DIALOG OVERLAY */}
          {dialog.visible && (
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm z-[100] flex items-center justify-center p-6 animate-in fade-in duration-200">
              <div className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-xl w-full max-w-[270px] rounded-3xl shadow-2xl border border-white/20 dark:border-gray-700/50 flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
                <div className="p-5 pt-6 text-center">
                  <h3 className="text-[17px] font-semibold text-black dark:text-white mb-1 leading-tight">{dialog.title}</h3>
                  <p className="text-[13px] text-gray-600 dark:text-gray-300 font-medium leading-tight">{dialog.message}</p>
                </div>
                <div className="flex border-t border-gray-200 dark:border-gray-700">
                  <button 
                    onClick={() => setDialog({ ...dialog, visible: false })}
                    className="flex-1 py-3 text-[17px] text-blue-500 font-normal hover:bg-gray-100 dark:hover:bg-gray-700/50 transition-colors border-r border-gray-200 dark:border-gray-700 active:bg-gray-200 dark:active:bg-gray-700"
                  >
                    Cancelar
                  </button>
                  <button 
                    onClick={() => {
                      setDialog({ ...dialog, visible: false });
                      if (dialog.onConfirm) dialog.onConfirm();
                    }}
                    className="flex-1 py-3 text-[17px] text-red-500 font-semibold hover:bg-gray-100 dark:hover:bg-gray-700/50 transition-colors active:bg-gray-200 dark:active:bg-gray-700"
                  >
                    Excluir
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      {currentScreen === 'addPlant' && <AddPlantScreen />}
    </div>
    </div>
    </AppContext.Provider>
  );
}

const BottomNav = () => {

    // eslint-disable no-unused-vars
    const { 
      currentScreen, setCurrentScreen, selectedPlant, setSelectedPlant, 
      isIdentifying, setIsIdentifying, identifiedResult, setIdentifiedResult, 
      previewImage, setPreviewImage, imageFile, setImageFile, 
      editingPlant, setEditingPlant, editingNews, setEditingNews, 
      selectedNews, setSelectedNews, darkMode, setDarkMode, 
      toast, setToast, dialog, setDialog, showToast, showConfirm, 
      plantsList, setPlantsList, newsList, setNewsList, 
      user, setUser, isAdmin, setIsAdmin, handleLogout, scaleHover 
    } = useContext(AppContext);
    // eslint-enable no-unused-vars
    
return (
    <div className="absolute bottom-0 w-full z-50">
      {/* Gradiente sutil atrás da nav */}
      <div className="absolute bottom-0 w-full h-32 bg-gradient-to-t from-black/10 to-transparent pointer-events-none"></div>
      
      <div className="bg-white/85 dark:bg-emerald-950/85 backdrop-blur-2xl border-t border-white/60 dark:border-white/10 shadow-[0_-10px_40px_rgba(0,0,0,0.08)] dark:shadow-[0_-10px_40px_rgba(0,0,0,0.5)] rounded-t-[2.5rem] flex justify-between items-center px-8 py-5 pb-8 relative">
        <button onClick={() => setCurrentScreen('home')} className={`flex flex-col items-center gap-1 ${scaleHover}`}>
          <Home size={28} className={currentScreen === 'home' ? 'text-emerald-700 dark:text-lime-400' : 'text-gray-400 dark:text-gray-500'} strokeWidth={currentScreen === 'home' ? 2.5 : 2} />
        </button>
        <button onClick={() => setCurrentScreen('search')} className={`flex flex-col items-center gap-1 ${scaleHover}`}>
          <Search size={28} className={currentScreen === 'search' ? 'text-emerald-700 dark:text-lime-400' : 'text-gray-400 dark:text-gray-500'} strokeWidth={currentScreen === 'search' ? 2.5 : 2} />
        </button>
        
        <button 
          onClick={() => setCurrentScreen('camera')}
          className={`bg-emerald-600 dark:bg-lime-500 text-white dark:text-emerald-950 p-4 rounded-full shadow-[0_8px_20px_rgba(5,150,105,0.4)] dark:shadow-[0_8px_20px_rgba(163,230,53,0.3)] -mt-12 ${scaleHover} border-[6px] border-white/90 dark:border-emerald-950`}
        >
          <Plus size={32} strokeWidth={2.5} />
        </button>

        <button onClick={() => setCurrentScreen('news')} className={`flex flex-col items-center gap-1 ${scaleHover}`}>
          <Newspaper size={28} className={currentScreen === 'news' ? 'text-emerald-700 dark:text-lime-400' : 'text-gray-400 dark:text-gray-500'} strokeWidth={currentScreen === 'news' ? 2.5 : 2} />
        </button>
        <button 
          onClick={() => setCurrentScreen('profile')} 
          className={`overflow-hidden h-10 w-10 rounded-full ${scaleHover} flex items-center justify-center bg-emerald-100 ${currentScreen === 'profile' ? 'ring-4 ring-emerald-600/30 dark:ring-lime-400/30' : 'border-2 border-gray-200 dark:border-gray-700'}`}
        >
          {user?.photoURL ? (
            <img src={user.photoURL} alt="User" className="w-full h-full object-cover" />
          ) : (
            <span className="text-lg">🌵</span>
          )}
        </button>
      </div>
    </div>
  )};

const LoginScreen = () => {
    // eslint-disable no-unused-vars
    const { 
      currentScreen, setCurrentScreen, selectedPlant, setSelectedPlant, 
      isIdentifying, setIsIdentifying, identifiedResult, setIdentifiedResult, 
      previewImage, setPreviewImage, imageFile, setImageFile, 
      editingPlant, setEditingPlant, editingNews, setEditingNews, 
      selectedNews, setSelectedNews, darkMode, setDarkMode, 
      toast, setToast, dialog, setDialog, showToast, showConfirm, 
      plantsList, setPlantsList, newsList, setNewsList, 
      user, setUser, isAdmin, setIsAdmin, handleLogout, scaleHover 
    } = useContext(AppContext);
    // eslint-enable no-unused-vars
    
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [authError, setAuthError] = useState('');
    const [isRegistering, setIsRegistering] = useState(false);
    const [isLoadingAuth, setIsLoadingAuth] = useState(false);

    const handleEmailAuth = async (e) => {
      e?.preventDefault();
      if (!email || !password) {
        setAuthError("Preencha email e senha.");
        return;
      }
      setIsLoadingAuth(true);
      setAuthError('');
      try {
        if (isRegistering) {
          await createUserWithEmailAndPassword(auth, email, password);
        } else {
          await signInWithEmailAndPassword(auth, email, password);
        }
        setCurrentScreen('home');
      } catch (error) {
        console.error(error);
        if (error.code === 'auth/email-already-in-use') setAuthError("Este e-mail já está em uso.");
        else if (error.code === 'auth/weak-password') setAuthError("A senha deve ter pelo menos 6 caracteres.");
        else if (error.code === 'auth/invalid-email') setAuthError("E-mail inválido.");
        else if (error.code === 'auth/operation-not-allowed') setAuthError("Login por e-mail e senha está desativado no Console do Firebase!");
        else setAuthError(error.message);
      } finally {
        setIsLoadingAuth(false);
      }
    };

    const handleGoogleAuth = async () => {
      try {
        const provider = new GoogleAuthProvider();
        await signInWithPopup(auth, provider);
        setCurrentScreen('home');
      } catch (error) {
        console.error(error);
        setAuthError("Erro ao autenticar com Google.");
      }
    };

    return (
    <div className="h-full w-full bg-emerald-700 relative overflow-y-auto overflow-x-hidden flex flex-col items-center justify-between py-8 px-6 md:py-12 md:px-8">
      {/* Decorative Blobs */}
      <div className="absolute top-[-10%] right-[-10%] w-64 h-64 bg-emerald-500 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-blob"></div>
      <div className="absolute bottom-[-10%] left-[-10%] w-64 h-64 bg-emerald-900 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-blob animation-delay-2000"></div>
      
      <div className="flex-1 flex flex-col items-center justify-center w-full relative z-10 py-6">
        <img src="/logo.png" alt="FlorApp Caatinga Logo" className="w-24 h-24 md:w-32 md:h-32 object-cover rounded-[2rem] shadow-2xl mb-6 md:mb-10" />

        <div className="text-center mb-8 md:mb-12 w-full">
          <h1 className="text-emerald-50 text-3xl md:text-4xl font-light mb-1">Bem-vindo ao</h1>
          <h1 className="text-white text-4xl md:text-5xl font-black tracking-widest drop-shadow-lg">FLORAPP</h1>
        </div>

        <form onSubmit={handleEmailAuth} className="w-full space-y-4 mb-6 relative z-10">
          {authError && (
             <div className="bg-red-500/20 border border-red-500/50 text-white p-3 rounded-xl text-center text-sm">
                {authError}
             </div>
          )}
          <input 
            type="email" 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="email@exemplo.com" 
            className="w-full px-6 py-4 rounded-2xl bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-lime-300/50 focus:bg-white/20 transition-all backdrop-blur-md text-lg"
          />
          <input 
            type="password" 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Sua senha" 
            className="w-full px-6 py-4 rounded-2xl bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-lime-300/50 focus:bg-white/20 transition-all backdrop-blur-md text-lg"
          />
          <button 
            type="submit"
            disabled={isLoadingAuth}
            className={`w-full bg-lime-400 text-emerald-950 font-black py-4 rounded-2xl shadow-[0_10px_20px_rgba(163,230,53,0.2)] text-lg uppercase tracking-wide ${scaleHover} disabled:opacity-50`}
          >
            {isLoadingAuth ? 'Carregando...' : (isRegistering ? 'Criar Conta' : 'Entrar')}
          </button>
          
          <p className="text-center text-white/70 text-sm mt-2">
            {isRegistering ? 'Já tem uma conta?' : 'Ainda não tem conta?'}
            <button 
              type="button" 
              onClick={() => setIsRegistering(!isRegistering)} 
              className="ml-2 text-lime-300 font-bold hover:underline"
            >
              {isRegistering ? 'Faça Login' : 'Registe-se'}
            </button>
          </p>
        </form>

        <div className="flex items-center w-full mb-6 opacity-60 relative z-10">
          <div className="flex-grow border-t border-white/30"></div>
          <span className="px-4 text-white text-sm font-medium">ou</span>
          <div className="flex-grow border-t border-white/30"></div>
        </div>

        <div className="w-full space-y-3 relative z-10">
          <button 
            onClick={handleGoogleAuth}
            type="button"
            className={`w-full bg-white/90 backdrop-blur-sm text-gray-800 font-bold py-4 rounded-2xl flex items-center justify-center gap-3 shadow-md ${scaleHover}`}
          >
            <Globe size={22} className="text-blue-500" />
            Continuar com Google
          </button>
        </div>
      </div>

      <p className="text-emerald-100/60 text-xs text-center mt-6 px-4 relative z-10">
        Ao continuar, aceita os nossos <span className="underline font-bold">Termos</span> e <span className="underline font-bold">Privacidade</span>.
      </p>
    </div>
    );
  };

const HomeScreen = () => {
    // eslint-disable no-unused-vars
    const { 
      currentScreen, setCurrentScreen, selectedPlant, setSelectedPlant, 
      isIdentifying, setIsIdentifying, identifiedResult, setIdentifiedResult, 
      previewImage, setPreviewImage, imageFile, setImageFile, 
      editingPlant, setEditingPlant, editingNews, setEditingNews, 
      selectedNews, setSelectedNews, darkMode, setDarkMode, 
      toast, setToast, dialog, setDialog, showToast, showConfirm, 
      plantsList, setPlantsList, newsList, setNewsList, 
      user, setUser, isAdmin, setIsAdmin, handleLogout, scaleHover 
    } = useContext(AppContext);
    // eslint-enable no-unused-vars
    
    const [searchTerm, setSearchTerm] = useState('');
    const filteredPlants = plantsList.filter(plant => 
      plant.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      plant.scientific.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
    <div className="h-full w-full bg-[#f4f6f5] dark:bg-gray-900 flex flex-col relative overflow-hidden transition-colors duration-300">
      {/* Header Fixo */}
      <div className="px-6 pt-12 pb-4 bg-emerald-700/95 dark:bg-emerald-950/95 backdrop-blur-xl z-40 sticky top-0 shadow-sm border-b border-white/10 dark:border-emerald-800/30 transition-colors duration-300">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-md">
              <span className="text-xl">🌵</span>
            </div>
            <div>
              <p className="text-emerald-100 text-xs font-semibold uppercase tracking-wider">Bom dia,</p>
              <h1 className="text-white text-xl font-black truncate max-w-[150px]">{user?.displayName || user?.email?.split('@')[0] || 'Aventureiro(a)'}</h1>
            </div>
          </div>
          <button onClick={() => setCurrentScreen('profile')} className={`h-12 w-12 rounded-full overflow-hidden border-2 border-lime-400 shadow-md flex items-center justify-center bg-emerald-100 ${scaleHover}`}>
            {user?.photoURL ? (
              <img src={user.photoURL} alt="User" className="w-full h-full object-cover" />
            ) : (
              <span className="text-xl">🌵</span>
            )}
          </button>
        </div>

        <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-3 flex items-center gap-3 shadow-inner focus-within:ring-2 ring-lime-400/50 transition-all">
          <Search size={22} className="text-lime-300 ml-2" />
          <input 
            type="text" 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Procure por espécies..." 
            className="flex-grow focus:outline-none text-white placeholder-emerald-200/70 bg-transparent text-lg font-medium"
          />
          <button className="p-2 bg-white/10 rounded-xl active:bg-white/20 transition-colors">
             <ImageIcon size={20} className="text-white" />
          </button>
        </div>
      </div>

      {/* Conteúdo com scroll */}
      <div className="flex-1 overflow-y-auto pb-32 px-6 pt-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-gray-800 dark:text-emerald-50 font-black text-2xl tracking-tight">Catálogo</h2>
          <div className="flex gap-2">
            {isAdmin && (
              <button 
                onClick={() => {
                  setEditingPlant(null);
                  setCurrentScreen('addPlant');
                }}
                className={`bg-lime-400 text-emerald-900 rounded-full px-4 py-2 flex items-center gap-2 text-sm font-bold ${scaleHover}`}
              >
                <Plus size={16} /> Nova
              </button>
            )}
            <button className={`bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 rounded-full px-4 py-2 flex items-center gap-2 text-sm font-bold ${scaleHover} hidden md:flex`}>
              <History size={16} /> Recentes
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {filteredPlants.map((plant, idx) => (
            <div 
              key={idx} 
              className={`bg-white dark:bg-gray-800 p-3.5 rounded-3xl flex flex-col gap-3 ${scaleHover} shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-none border border-gray-100 dark:border-gray-700 relative group transition-colors duration-300`}
            >
              <div className="flex items-center gap-4">
                <img 
                  src={plant.img} 
                  alt={plant.name} 
                  className="w-24 h-24 object-cover rounded-2xl shadow-sm cursor-pointer"
                  onClick={() => {
                    setSelectedPlant(plant);
                    setCurrentScreen('plantDetails');
                  }} 
                />
                <div 
                  className="flex-1 py-1 cursor-pointer"
                  onClick={() => {
                    setSelectedPlant(plant);
                    setCurrentScreen('plantDetails');
                  }}
                >
                  <h3 className="text-gray-900 dark:text-white font-extrabold text-xl leading-tight mb-1">{plant.name}</h3>
                  <p className="text-emerald-600 dark:text-emerald-400 font-semibold italic text-sm mb-2">{plant.scientific}</p>
                  <div className="flex gap-2">
                     <span className="bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs px-2 py-1 rounded-md font-bold flex items-center gap-1"><Sun size={12}/> {plant.sun}</span>
                     <span className="bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300 text-xs px-2 py-1 rounded-md font-bold flex items-center gap-1"><Droplets size={12}/> {plant.water}</span>
                  </div>
                </div>
              </div>

              {plant.id && isAdmin && (
                <div className="flex justify-end gap-2 border-t border-gray-100 dark:border-gray-700 pt-3 mt-1">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingPlant(plant);
                      setCurrentScreen('addPlant');
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 rounded-xl text-blue-600 hover:bg-blue-100 transition-colors border border-blue-100 text-xs font-bold"
                    title="Editar"
                  >
                    <Settings size={14} /> Editar
                  </button>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      showConfirm('Excluir Planta', `Deseja realmente excluir ${plant.name}?`, async () => {
                        try {
                          await deleteDoc(doc(db, 'plants', plant.id));
                          setPlantsList(prev => prev.filter(p => p.id !== plant.id));
                          showToast('Planta excluída com sucesso!', 'success');
                        } catch (err) {
                          console.error(err);
                          showToast("Erro ao excluir planta: " + err.message, 'error');
                        }
                      });
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 rounded-xl text-red-600 hover:bg-red-100 transition-colors border border-red-100 text-xs font-bold"
                    title="Excluir"
                  >
                    <X size={14} /> Excluir
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="w-full flex justify-center mt-8 pb-4">
          <button className={`text-emerald-700 font-bold text-base px-8 py-4 rounded-full bg-emerald-100 ${scaleHover}`}>
            Ver mais espécies
          </button>
        </div>
      </div>

      <BottomNav />
    </div>
    );
  };

const SearchScreen = () => {
    // eslint-disable no-unused-vars
    const { 
      currentScreen, setCurrentScreen, selectedPlant, setSelectedPlant, 
      isIdentifying, setIsIdentifying, identifiedResult, setIdentifiedResult, 
      previewImage, setPreviewImage, imageFile, setImageFile, 
      editingPlant, setEditingPlant, editingNews, setEditingNews, 
      selectedNews, setSelectedNews, darkMode, setDarkMode, 
      toast, setToast, dialog, setDialog, showToast, showConfirm, 
      plantsList, setPlantsList, newsList, setNewsList, 
      user, setUser, isAdmin, setIsAdmin, handleLogout, scaleHover 
    } = useContext(AppContext);
    // eslint-enable no-unused-vars
    
    const [searchQuery, setSearchQuery] = useState('');

    const filteredPlants = plantsList.filter(p => 
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      (p.scientific && p.scientific.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    const filteredNews = newsList.filter(n => 
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      n.tag.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
      <div className="h-full w-full bg-[#f4f6f5] dark:bg-gray-900 flex flex-col relative overflow-hidden transition-colors duration-300">
        <div className="px-6 pt-12 pb-6 bg-emerald-700/95 dark:bg-emerald-950/95 backdrop-blur-xl z-40 sticky top-0 shadow-sm transition-colors duration-300 rounded-b-3xl">
          <div className="flex items-center text-white mb-4">
            <h1 className="font-bold text-2xl">Descobrir</h1>
          </div>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500" size={20} />
            <input 
              type="text" 
              placeholder="Buscar plantas e notícias..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white dark:bg-gray-800 text-gray-800 dark:text-white rounded-2xl py-3 pl-12 pr-4 outline-none font-medium placeholder-gray-400 border-none shadow-sm focus:ring-2 focus:ring-lime-400 transition-all"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 pt-6 pb-32">
          {searchQuery && filteredPlants.length === 0 && filteredNews.length === 0 && (
            <div className="text-center mt-10">
              <div className="w-20 h-20 bg-gray-200 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                <Search size={32} className="text-gray-400" />
              </div>
              <p className="text-gray-500 font-bold">Nenhum resultado encontrado.</p>
            </div>
          )}

          {(!searchQuery || filteredPlants.length > 0) && (
            <div className="mb-8">
              <h2 className="text-lg font-black text-emerald-900 dark:text-emerald-400 mb-4">
                {searchQuery ? "Plantas Encontradas" : "Plantas em Destaque"}
              </h2>
              <div className="grid grid-cols-2 gap-4">
                {(searchQuery ? filteredPlants : plantsList.slice(0, 4)).map(plant => (
                  <div 
                    key={plant.id} 
                    onClick={() => { setSelectedPlant(plant); setCurrentScreen('plantDetails'); }}
                    className={`bg-white dark:bg-gray-800 rounded-3xl p-3 shadow-sm border border-gray-100 dark:border-gray-700 cursor-pointer ${scaleHover}`}
                  >
                    <div className="w-full h-24 rounded-2xl overflow-hidden mb-3">
                      <img src={plant.img} alt={plant.name} className="w-full h-full object-cover" />
                    </div>
                    <h3 className="font-bold text-gray-800 dark:text-white text-sm leading-tight">{plant.name}</h3>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(!searchQuery || filteredNews.length > 0) && (
            <div>
              <h2 className="text-lg font-black text-emerald-900 dark:text-emerald-400 mb-4">
                {searchQuery ? "Notícias Relacionadas" : "Notícias Recentes"}
              </h2>
              <div className="flex flex-col gap-4">
                {(searchQuery ? filteredNews : newsList.slice(0, 3)).map(news => (
                  <div 
                    key={news.id} 
                    onClick={() => { setSelectedNews(news); setCurrentScreen('newsDetails'); }}
                    className={`bg-white dark:bg-gray-800 rounded-3xl p-3 shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-3 cursor-pointer ${scaleHover}`}
                  >
                    <div className="w-20 h-20 rounded-2xl overflow-hidden shrink-0">
                      <img src={news.img} alt={news.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0 py-1">
                      <span className="text-[10px] font-black uppercase text-lime-600 dark:text-lime-400 tracking-wider mb-1 block">{news.tag}</span>
                      <h3 className="text-sm font-bold text-gray-900 dark:text-white leading-snug line-clamp-2">{news.title}</h3>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <BottomNav />
      </div>
    );
  };

const CameraScreen = () => {
    // eslint-disable no-unused-vars
    const { 
      currentScreen, setCurrentScreen, selectedPlant, setSelectedPlant, 
      isIdentifying, setIsIdentifying, identifiedResult, setIdentifiedResult, 
      previewImage, setPreviewImage, imageFile, setImageFile, 
      editingPlant, setEditingPlant, editingNews, setEditingNews, 
      selectedNews, setSelectedNews, darkMode, setDarkMode, 
      toast, setToast, dialog, setDialog, showToast, showConfirm, 
      plantsList, setPlantsList, newsList, setNewsList, 
      user, setUser, isAdmin, setIsAdmin, handleLogout, scaleHover 
    } = useContext(AppContext);
    // eslint-enable no-unused-vars
    
    const videoRef = useRef(null);
    const [stream, setStream] = useState(null);

    useEffect(() => {
      let activeStream;
      const startCamera = async () => {
        try {
          activeStream = await navigator.mediaDevices.getUserMedia({ 
            video: { facingMode: "environment" } 
          });
          setStream(activeStream);
          if (videoRef.current) {
            videoRef.current.srcObject = activeStream;
          }
        } catch (err) {
          console.error("Erro ao acessar a câmera: ", err);
          showToast("Não foi possível acessar a câmera", "error");
        }
      };

      startCamera();

      return () => {
        if (activeStream) {
          activeStream.getTracks().forEach(track => track.stop());
        }
      };
    }, []);

    const processImageFile = async (file) => {
      setImageFile(file);

      const readerPreview = new FileReader();
      readerPreview.onload = (e) => setPreviewImage(e.target.result);
      readerPreview.readAsDataURL(file);

      setIsIdentifying(true);
      
      try {
        const API_KEY = '2b10bTdzZMhYT4354VGyct9tLe'; 
        
        const formData = new FormData();
        formData.append('images', file);
        formData.append('organs', 'auto');

        const response = await fetch(`https://my-api.plantnet.org/v2/identify/all?api-key=${API_KEY}`, {
          method: 'POST',
          body: formData
        });
        
        const data = await response.json();
        
        if (data.results && data.results.length > 0) {
          const bestMatch = data.results[0];
          setIdentifiedResult({ 
            nome: bestMatch.species.commonNames[0] || bestMatch.species.scientificNameWithoutAuthor, 
            certeza: Math.round(bestMatch.score * 100),
            scientific: bestMatch.species.scientificNameWithoutAuthor
          });
        } else {
          setIdentifiedResult({ nome: "Planta não identificada", certeza: 0 });
        }

        setCurrentScreen('identificationResult');
      } catch (error) {
        console.error("Erro ao chamar API:", error);
        setIdentifiedResult({ nome: "Erro na identificação", certeza: 0 });
        setCurrentScreen('identificationResult');
      } finally {
        setIsIdentifying(false);
      }
    };

    const capturePhoto = () => {
      if (!videoRef.current) return;
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      
      canvas.toBlob((blob) => {
        if (!blob) return;
        const file = new File([blob], "camera-capture.jpg", { type: "image/jpeg" });
        processImageFile(file);
      }, 'image/jpeg', 0.8);
    };

    const handleGalleryUpload = (e) => {
      const file = e.target.files[0];
      if (file) processImageFile(file);
    };

    return (
    <div className="h-full w-full bg-black flex flex-col relative">
      <div className="absolute inset-0 bg-emerald-900/20 z-0"></div>
      
      {/* Header Overlay */}
      <div className="px-6 pt-12 pb-4 flex items-center justify-between z-10 text-white bg-gradient-to-b from-black/80 to-transparent absolute top-0 w-full">
        <button onClick={() => setCurrentScreen('home')} className={`p-3 rounded-full bg-black/40 backdrop-blur-md ${scaleHover}`}>
          <X size={24} />
        </button>
        <div className="flex gap-4">
           <button className={`p-3 rounded-full bg-black/40 backdrop-blur-md ${scaleHover}`}>
             <Sun size={24} />
           </button>
        </div>
      </div>

      {/* Camera Viewport */}
      <div className="flex-1 relative z-0 flex items-center justify-center overflow-hidden bg-gray-900">
         <video 
           ref={videoRef} 
           autoPlay 
           playsInline 
           muted 
           className="absolute inset-0 w-full h-full object-cover"
         />
         
         {/* Focus Frame */}
         <div className="w-64 h-64 border-2 border-lime-400/80 rounded-3xl relative z-10 shadow-[0_0_0_9999px_rgba(0,0,0,0.5)] flex items-center justify-center pointer-events-none">
            <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-lime-400 rounded-tl-3xl"></div>
            <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-lime-400 rounded-tr-3xl"></div>
            <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-lime-400 rounded-bl-3xl"></div>
            <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-lime-400 rounded-br-3xl"></div>
            <p className="text-white/80 font-bold bg-black/40 px-4 py-2 rounded-full backdrop-blur-md text-sm">Alinhe a planta</p>
         </div>
      </div>

      {/* Bottom Controls */}
      <div className="bg-black/80 backdrop-blur-2xl pt-6 pb-12 px-8 z-10 rounded-t-[3rem] border-t border-white/10">
        <div className="flex items-center justify-between">
          <label className={`p-4 rounded-full bg-white/10 ${scaleHover} cursor-pointer`}>
             <input type="file" accept="image/*" className="hidden" onChange={handleGalleryUpload} disabled={isIdentifying} />
             <ImageIcon size={28} className="text-white" />
          </label>
          
          <button 
            onClick={capturePhoto}
            disabled={isIdentifying || !stream}
            className={`w-24 h-24 rounded-full border-4 border-lime-400 flex items-center justify-center ${!isIdentifying && stream && scaleHover} relative`}
          >
             {isIdentifying ? (
               <div className="absolute inset-0 rounded-full border-4 border-t-transparent border-lime-400 animate-spin"></div>
             ) : (
               <div className="w-20 h-20 bg-white rounded-full shadow-[0_0_20px_rgba(255,255,255,0.5)]"></div>
             )}
          </button>
          
          <button className={`p-4 rounded-full bg-white/10 ${scaleHover}`}>
             <History size={28} className="text-white" />
          </button>
        </div>
        {isIdentifying && (
           <p className="text-lime-400 font-bold text-center mt-6 animate-pulse uppercase tracking-widest text-sm">A analisar imagem...</p>
        )}
      </div>
    </div>
  )};

const IdentificationResultScreen = () => {

    // eslint-disable no-unused-vars
    const { 
      currentScreen, setCurrentScreen, selectedPlant, setSelectedPlant, 
      isIdentifying, setIsIdentifying, identifiedResult, setIdentifiedResult, 
      previewImage, setPreviewImage, imageFile, setImageFile, 
      editingPlant, setEditingPlant, editingNews, setEditingNews, 
      selectedNews, setSelectedNews, darkMode, setDarkMode, 
      toast, setToast, dialog, setDialog, showToast, showConfirm, 
      plantsList, setPlantsList, newsList, setNewsList, 
      user, setUser, isAdmin, setIsAdmin, handleLogout, scaleHover 
    } = useContext(AppContext);
    // eslint-enable no-unused-vars
    
return (
    <div className="h-full w-full bg-[#f4f6f5] flex flex-col relative overflow-hidden">
      <div className="absolute top-0 w-full h-64 bg-emerald-700 rounded-b-[3rem]"></div>
      
      <div className="px-6 pt-12 flex items-center mb-6 z-10 text-white relative">
        <button onClick={() => setCurrentScreen('camera')} className={`p-2 -ml-2 rounded-full ${scaleHover}`}>
          <ArrowLeft size={28} />
        </button>
        <h1 className="font-bold text-xl ml-2">Resultado da Análise</h1>
      </div>

      <div className="flex-1 px-6 relative z-10 flex flex-col">
        <div className="bg-white rounded-[2.5rem] shadow-[0_20px_40px_rgba(0,0,0,0.06)] p-8 flex flex-col items-center mt-4">
          <div className="bg-emerald-50 w-24 h-24 rounded-full flex items-center justify-center mb-6 border-8 border-white shadow-lg -mt-16">
            <CheckCircle2 size={48} className="text-emerald-500" />
          </div>
          
          <h2 className="text-gray-900 text-3xl font-black text-center mb-2 tracking-tight">Espécie Identificada!</h2>
          <p className="text-gray-500 text-center mb-8 font-medium">Encontrámos uma correspondência com {identifiedResult?.certeza || 0}% de certeza.</p>

          <div className="w-full bg-[#f8f9fa] border border-gray-100 rounded-[2rem] p-4 flex gap-5 items-center mb-8 shadow-inner">
            <img src={previewImage || "https://images.unsplash.com/photo-1622396481328-9b1b78cdd9fd?w=300&h=300&fit=crop"} alt="Umbuzeiro" className="w-24 h-24 object-cover rounded-2xl shadow-sm" />
            <div>
              <span className="bg-lime-100 text-emerald-800 text-[10px] font-black px-3 py-1 rounded-full mb-2 inline-block tracking-widest uppercase">
                {identifiedResult?.certeza > 80 ? 'Certeza Alta' : 'Certeza Média'}
              </span>
              <h3 className="font-black text-gray-900 text-xl leading-tight">{identifiedResult?.nome || 'Desconhecida'}</h3>
              <p className="text-emerald-600 text-sm font-semibold italic">Resultado do Google Cloud Vision</p>
            </div>
          </div>

          <button 
            onClick={async () => {
              let finalImageUrl = previewImage || "https://images.unsplash.com/photo-1622396481328-9b1b78cdd9fd?w=300&h=300&fit=crop";
              
              if (user) {
                try {
                  // 1. Comprimir imagem para salvar direto no Firestore
                  if (imageFile) {
                    finalImageUrl = await compressImage(imageFile);
                  }

                  // 2. Salvar no Firestore
                  await addDoc(collection(db, 'history'), {
                    userId: user.uid,
                    plantName: identifiedResult?.nome || "Planta Desconhecida",
                    imageUrl: finalImageUrl,
                    timestamp: serverTimestamp()
                  });
                } catch(e) { console.error("Erro ao fazer upload ou salvar histórico", e); }
              }

              const plantData = { 
                name: identifiedResult?.nome || "Planta Desconhecida", 
                scientific: "Nome Científico", 
                img: finalImageUrl,
                description: "Dados analisados pela Cloud Function usando Google Cloud Vision API.",
                water: "Média",
                sun: "Pleno",
              };

              setSelectedPlant(plantData);
              setCurrentScreen('plantDetails');
            }}
            className={`w-full bg-emerald-600 text-white font-black py-5 rounded-2xl shadow-[0_10px_20px_rgba(5,150,105,0.2)] ${scaleHover} mb-4 text-lg`}
          >
            VER DETALHES COMPLETOS E SALVAR
          </button>
          <button onClick={() => setCurrentScreen('camera')} className={`w-full bg-transparent text-gray-500 font-bold py-4 rounded-2xl ${scaleHover}`}>
            Tentar outra foto
          </button>
        </div>
      </div>
    </div>
  )};

const NewsScreen = () => {
    // eslint-disable no-unused-vars
    const { 
      currentScreen, setCurrentScreen, selectedPlant, setSelectedPlant, 
      isIdentifying, setIsIdentifying, identifiedResult, setIdentifiedResult, 
      previewImage, setPreviewImage, imageFile, setImageFile, 
      editingPlant, setEditingPlant, editingNews, setEditingNews, 
      selectedNews, setSelectedNews, darkMode, setDarkMode, 
      toast, setToast, dialog, setDialog, showToast, showConfirm, 
      plantsList, setPlantsList, newsList, setNewsList, 
      user, setUser, isAdmin, setIsAdmin, handleLogout, scaleHover 
    } = useContext(AppContext);
    // eslint-enable no-unused-vars
    
    const [searchTerm, setSearchTerm] = useState('');
    const filteredNews = newsList.filter(news => 
      news.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
      news.tag.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
    <div className="h-full w-full bg-[#f4f6f5] dark:bg-gray-900 flex flex-col relative transition-colors duration-300">
      <div className="px-6 pt-14 pb-6 bg-emerald-700 dark:bg-emerald-950 text-white z-40 sticky top-0 rounded-b-3xl shadow-sm transition-colors duration-300">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-3xl font-black tracking-tight mb-2">Notícias</h1>
            <p className="text-emerald-100 font-medium">Fique a par das novidades da Caatinga</p>
          </div>
          {isAdmin && (
            <button 
              onClick={() => {
                setEditingNews(null);
                setCurrentScreen('addNews');
              }}
              className={`bg-lime-400 text-emerald-900 p-3 rounded-full flex items-center justify-center shrink-0 ${scaleHover}`}
            >
              <Plus size={24} />
            </button>
          )}
        </div>
        
        <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-3 flex items-center gap-3 shadow-inner focus-within:ring-2 ring-lime-400/50 transition-all">
          <Search size={22} className="text-lime-300 ml-2" />
          <input 
            type="text" 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar notícias..." 
            className="flex-grow focus:outline-none text-white placeholder-emerald-200/70 bg-transparent text-lg font-medium"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 space-y-4 pt-6 pb-32">
        {filteredNews.length === 0 ? (
          <p className="text-center text-gray-500 mt-10">Nenhuma notícia encontrada.</p>
        ) : (
          filteredNews.map((item, idx) => (
            <div 
              key={idx} 
              onClick={() => {
                setSelectedNews(item);
                setCurrentScreen('newsDetails');
              }}
              className={`bg-white dark:bg-gray-800 rounded-3xl p-4 flex flex-col gap-3 ${scaleHover} shadow-[0_4px_15px_rgba(0,0,0,0.03)] dark:shadow-none border border-gray-100 dark:border-gray-700 relative group cursor-pointer transition-colors duration-300`}
            >
              <div className="flex gap-4 items-center">
                <img src={item.img} alt="Notícia" className="w-28 h-28 object-cover rounded-2xl shrink-0" />
                <div className="flex flex-col justify-center py-1 flex-1">
                  <span className="text-emerald-600 dark:text-emerald-400 text-[10px] font-black uppercase tracking-widest mb-2">{item.tag}</span>
                  <h3 className="text-gray-900 dark:text-white font-bold text-base leading-snug mb-2">{item.title}</h3>
                  <span className="text-gray-400 dark:text-gray-400 text-xs font-semibold flex items-center gap-1"><History size={12}/> {getTimeAgo(item.updatedAt || item.createdAt, item.time)}</span>
                </div>
              </div>
              
              {item.id && isAdmin && (
                <div className="flex justify-end gap-2 border-t border-gray-100 dark:border-gray-700 pt-3 mt-1" onClick={(e) => e.stopPropagation()}>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingNews(item);
                      setCurrentScreen('addNews');
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 rounded-xl text-blue-600 hover:bg-blue-100 transition-colors border border-blue-100 text-xs font-bold"
                    title="Editar"
                  >
                    <Settings size={14} /> Editar
                  </button>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      showConfirm('Excluir Notícia', `Deseja realmente excluir esta notícia?`, async () => {
                        try {
                          await deleteDoc(doc(db, 'news', item.id));
                          setNewsList(prev => prev.filter(n => n.id !== item.id));
                          showToast('Notícia excluída com sucesso!', 'success');
                        } catch (err) {
                          console.error(err);
                          showToast("Erro ao excluir notícia: " + err.message, 'error');
                        }
                      });
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 rounded-xl text-red-600 hover:bg-red-100 transition-colors border border-red-100 text-xs font-bold"
                    title="Excluir"
                  >
                    <X size={14} /> Excluir
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <BottomNav />
    </div>
    );
  };

const AddNewsScreen = () => {
    // eslint-disable no-unused-vars
    const { 
      currentScreen, setCurrentScreen, selectedPlant, setSelectedPlant, 
      isIdentifying, setIsIdentifying, identifiedResult, setIdentifiedResult, 
      previewImage, setPreviewImage, imageFile, setImageFile, 
      editingPlant, setEditingPlant, editingNews, setEditingNews, 
      selectedNews, setSelectedNews, darkMode, setDarkMode, 
      toast, setToast, dialog, setDialog, showToast, showConfirm, 
      plantsList, setPlantsList, newsList, setNewsList, 
      user, setUser, isAdmin, setIsAdmin, handleLogout, scaleHover 
    } = useContext(AppContext);
    // eslint-enable no-unused-vars
    
    const [title, setTitle] = useState(editingNews ? editingNews.title : "");
    const [tag, setTag] = useState(editingNews ? editingNews.tag : "");
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState(editingNews ? editingNews.img : null);
    const [isSaving, setIsSaving] = useState(false);

    // Converte textos antigos (string) para o novo formato de blocos
    const initialBlocks = () => {
      if (!editingNews) return [{ type: 'paragraph', content: '' }];
      if (Array.isArray(editingNews.content)) return editingNews.content;
      return [{ type: 'paragraph', content: editingNews.content || '' }];
    };
    const [blocks, setBlocks] = useState(initialBlocks());

    const handleFile = (e) => {
      const f = e.target.files[0];
      if (f) {
        setFile(f);
        const reader = new FileReader();
        reader.onload = ev => setPreview(ev.target.result);
        reader.readAsDataURL(f);
      }
    };

    const handleSave = async (e) => {
      e.preventDefault();
      if (!title || !tag) return showToast("Preencha o título e a categoria!", 'error');
      if (blocks.length === 0) return showToast("Adicione pelo menos um bloco de conteúdo!", 'error');
      if (!editingNews && !file) return showToast("Adicione uma foto para a notícia!", 'error');
      setIsSaving(true);
      try {
        let url = editingNews ? editingNews.img : "";
        if (file) {
          url = await compressImage(file);
        }

        const newsData = {
          title, tag, content: blocks, img: url,
          updatedAt: serverTimestamp(),
        };

        if (editingNews) {
          await updateDoc(doc(db, 'news', editingNews.id), newsData);
          setNewsList(prev => prev.map(n => n.id === editingNews.id ? { ...n, ...newsData } : n));
        } else {
          newsData.createdAt = serverTimestamp();
          newsData.createdBy = user?.uid || 'anon';
          const docRef = await addDoc(collection(db, 'news'), newsData);
          setNewsList(prev => [{ id: docRef.id, ...newsData }, ...prev]);
        }
        
        setEditingNews(null);
        showToast(editingNews ? "Notícia atualizada!" : "Notícia criada com sucesso!", 'success');
        setCurrentScreen('news');
      } catch (err) {
        console.error("Erro ao salvar notícia", err);
        showToast("Erro ao salvar notícia: " + err.message, 'error');
      } finally {
        setIsSaving(false);
      }
    };

    return (
      <div className="h-full w-full bg-[#f4f6f5] flex flex-col relative overflow-y-auto">
        <div className="px-6 pt-14 pb-6 bg-emerald-700 text-white sticky top-0 z-40 rounded-b-3xl shadow-md">
          <div className="flex items-center justify-between mb-4">
            <button onClick={() => setCurrentScreen('news')} className={`bg-white/20 p-2 rounded-full ${scaleHover}`}><ArrowLeft size={24} /></button>
            <h2 className="text-xl font-bold">{editingNews ? "Editar Notícia" : "Nova Notícia"}</h2>
            <div className="w-10"></div>
          </div>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-6 pb-32">
          {/* FOTO */}
          <div className="bg-white p-4 rounded-3xl shadow-sm border border-gray-100">
            <label className="block text-emerald-900 font-bold mb-3">Foto da Notícia</label>
            <div className="relative w-full h-48 bg-emerald-50 rounded-2xl overflow-hidden border-2 border-dashed border-emerald-200 flex flex-col items-center justify-center">
              {preview ? (
                <img src={preview} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                <div className="text-emerald-400 flex flex-col items-center">
                  <Camera size={40} className="mb-2 opacity-50" />
                  <span className="text-sm font-semibold">Tocar para abrir câmera/galeria</span>
                </div>
              )}
              <input type="file" accept="image/*" onChange={handleFile} className="absolute inset-0 opacity-0 cursor-pointer" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 space-y-4">
            <div>
              <label className="block text-emerald-900 font-bold mb-2">Título da Notícia</label>
              <input value={title} onChange={e=>setTitle(e.target.value)} type="text" className="w-full bg-emerald-50 border-none rounded-xl p-4 text-gray-800 font-medium focus:ring-2 focus:ring-emerald-400 outline-none" placeholder="Ex: Chuvas no Sertão" />
            </div>
            <div>
              <label className="block text-emerald-900 font-bold mb-2">Categoria/Tag</label>
              <input value={tag} onChange={e=>setTag(e.target.value)} type="text" className="w-full bg-emerald-50 border-none rounded-xl p-4 text-gray-800 font-medium focus:ring-2 focus:ring-emerald-400 outline-none" placeholder="Ex: Clima" />
            </div>
            
            <div className="pt-4 border-t border-gray-100">
              <label className="block text-emerald-900 font-bold mb-4">Conteúdo da Matéria (Blocos)</label>
              
              <div className="space-y-4 mb-4">
                {blocks.map((block, index) => (
                  <div key={index} className="bg-emerald-50/50 p-4 rounded-2xl relative border border-emerald-100 group">
                    <button type="button" onClick={() => setBlocks(blocks.filter((_, i) => i !== index))} className="absolute top-2 right-2 p-1.5 bg-red-100 text-red-600 rounded-full opacity-0 group-hover:opacity-100 transition-opacity" title="Remover bloco">
                      <X size={14} />
                    </button>
                    
                    {block.type === 'heading' && (
                      <input type="text" placeholder="Título da Seção..." value={block.content} onChange={e => {
                        const newB = [...blocks]; newB[index].content = e.target.value; setBlocks(newB);
                      }} className="w-full bg-transparent border-none text-xl font-bold text-emerald-900 outline-none placeholder-emerald-300" />
                    )}
                    
                    {block.type === 'paragraph' && (
                      <textarea placeholder="Escreva um parágrafo..." value={block.content} onChange={e => {
                        const newB = [...blocks]; newB[index].content = e.target.value; setBlocks(newB);
                      }} rows="3" className="w-full bg-transparent border-none text-gray-700 font-medium outline-none resize-none placeholder-emerald-300"></textarea>
                    )}
                    
                    {block.type === 'image' && (
                      <div className="relative w-full h-32 bg-emerald-100 rounded-xl overflow-hidden flex items-center justify-center border border-emerald-200">
                        {block.url ? (
                          <img src={block.url} className="w-full h-full object-cover" alt="Bloco Imagem" />
                        ) : (
                          <div className="text-emerald-500 flex flex-col items-center">
                            <Camera size={24} className="mb-1 opacity-50" />
                            <span className="text-xs font-semibold">Tocar para enviar foto</span>
                          </div>
                        )}
                        <input type="file" accept="image/*" onChange={async (e) => {
                          const f = e.target.files[0];
                          if (f) {
                            const b64 = await compressImage(f);
                            const newB = [...blocks]; newB[index].url = b64; setBlocks(newB);
                          }
                        }} className="absolute inset-0 opacity-0 cursor-pointer" />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <button type="button" onClick={() => setBlocks([...blocks, { type: 'heading', content: '' }])} className="flex-1 bg-white border border-emerald-200 text-emerald-700 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-1 hover:bg-emerald-50">
                  + Título
                </button>
                <button type="button" onClick={() => setBlocks([...blocks, { type: 'paragraph', content: '' }])} className="flex-1 bg-white border border-emerald-200 text-emerald-700 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-1 hover:bg-emerald-50">
                  + Texto
                </button>
                <button type="button" onClick={() => setBlocks([...blocks, { type: 'image', url: '' }])} className="flex-1 bg-white border border-emerald-200 text-emerald-700 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-1 hover:bg-emerald-50">
                  + Foto
                </button>
              </div>
            </div>
          </div>

          <button type="submit" disabled={isSaving} className={`w-full bg-emerald-600 text-white font-black py-5 rounded-2xl shadow-[0_10px_20px_rgba(5,150,105,0.2)] ${scaleHover} text-lg`}>
            {isSaving ? "SALVANDO..." : (editingNews ? "ATUALIZAR NOTÍCIA" : "SALVAR NOTÍCIA")}
          </button>
        </form>
      </div>
    );
  };

const NewsDetailsScreen = () => {
    // eslint-disable no-unused-vars
    const { 
      currentScreen, setCurrentScreen, selectedPlant, setSelectedPlant, 
      isIdentifying, setIsIdentifying, identifiedResult, setIdentifiedResult, 
      previewImage, setPreviewImage, imageFile, setImageFile, 
      editingPlant, setEditingPlant, editingNews, setEditingNews, 
      selectedNews, setSelectedNews, darkMode, setDarkMode, 
      toast, setToast, dialog, setDialog, showToast, showConfirm, 
      plantsList, setPlantsList, newsList, setNewsList, 
      user, setUser, isAdmin, setIsAdmin, handleLogout, scaleHover 
    } = useContext(AppContext);
    // eslint-enable no-unused-vars
    
    if (!selectedNews) return null;

    return (
      <div className="h-full w-full bg-[#f4f6f5] dark:bg-gray-900 flex flex-col relative overflow-y-auto transition-colors duration-300">
        <div className="relative w-full h-[40vh]">
          <img src={selectedNews.img} alt={selectedNews.title} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-gray-900/90 via-gray-900/30 to-transparent"></div>
          
          {/* Header Controls */}
          <div className="absolute top-6 left-6 right-6 flex justify-between items-center z-10">
            <button onClick={() => setCurrentScreen('news')} className={`bg-white/20 backdrop-blur-md p-3 rounded-full text-white shadow-sm border border-white/20 ${scaleHover}`}>
              <ArrowLeft size={24} />
            </button>
            <div className="flex gap-2">
              <button className={`bg-white/20 backdrop-blur-md p-3 rounded-full text-white shadow-sm border border-white/20 ${scaleHover}`}>
                <Share2 size={24} />
              </button>
            </div>
          </div>

        </div>

        {/* Article Body */}
        <div className="bg-white dark:bg-gray-900 rounded-t-3xl -mt-6 p-6 flex-1 shadow-[-0_-10px_20px_rgba(0,0,0,0.05)] dark:shadow-none z-20 pb-10 transition-colors duration-300">
          <div className="w-12 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full mx-auto mb-6"></div>
          
          <div className="mb-8">
            <span className="bg-lime-400 text-emerald-900 text-xs font-black uppercase tracking-widest px-3 py-1.5 rounded-lg mb-3 inline-block">
              {selectedNews.tag}
            </span>
            <h1 className="text-3xl font-black text-gray-900 dark:text-white leading-tight mb-3">
              {selectedNews.title}
            </h1>
            <span className="text-emerald-600 dark:text-emerald-400 text-sm font-bold flex items-center gap-1">
              <History size={14}/> {selectedNews.time}
            </span>
          </div>
          
          <div className="prose prose-emerald max-w-none text-gray-700 dark:text-gray-300 font-medium leading-relaxed">
            {(() => {
              const blocksToRender = Array.isArray(selectedNews.content) 
                ? selectedNews.content 
                : [{ type: 'paragraph', content: selectedNews.content || "Conteúdo indisponível." }];

              return blocksToRender.map((block, index) => {
                if (block.type === 'heading') {
                  return <h2 key={index} className="text-2xl font-black text-emerald-900 dark:text-emerald-50 mt-8 mb-4 leading-tight">{block.content}</h2>;
                }
                if (block.type === 'image') {
                  return (
                    <div key={index} className="my-6 rounded-2xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-800">
                      <img src={block.url} alt="Seção" className="w-full h-auto object-cover" />
                    </div>
                  );
                }
                // default: paragraph
                return <p key={index} className="mb-4 text-[17px]">{block.content}</p>;
              });
            })()}
          </div>
          
          <div className="mt-12 pt-8 border-t border-gray-100 dark:border-gray-800 flex items-center gap-4">
             <div className="h-12 w-12 rounded-full overflow-hidden border-2 border-emerald-100 dark:border-emerald-800">
               {user?.photoURL ? (
                 <img src={user.photoURL} alt="Autor" className="w-full h-full object-cover" />
               ) : (
                 <div className="w-full h-full bg-emerald-100 flex items-center justify-center text-xl">🌵</div>
               )}
             </div>
             <div>
               <p className="text-emerald-900 dark:text-emerald-500 font-bold text-sm">Escrito por</p>
               <p className="text-emerald-600 dark:text-emerald-300 font-semibold text-base">{user?.displayName || 'Redação FloraApp'}</p>
             </div>
          </div>
        </div>
      </div>
    );
  };

const AddPlantScreen = () => {
    // eslint-disable no-unused-vars
    const { 
      currentScreen, setCurrentScreen, selectedPlant, setSelectedPlant, 
      isIdentifying, setIsIdentifying, identifiedResult, setIdentifiedResult, 
      previewImage, setPreviewImage, imageFile, setImageFile, 
      editingPlant, setEditingPlant, editingNews, setEditingNews, 
      selectedNews, setSelectedNews, darkMode, setDarkMode, 
      toast, setToast, dialog, setDialog, showToast, showConfirm, 
      plantsList, setPlantsList, newsList, setNewsList, 
      user, setUser, isAdmin, setIsAdmin, handleLogout, scaleHover 
    } = useContext(AppContext);
    // eslint-enable no-unused-vars
    
    const [name, setName] = useState(editingPlant ? editingPlant.name : "");
    const [scientific, setScientific] = useState(editingPlant ? editingPlant.scientific : "");
    const [description, setDescription] = useState(editingPlant ? editingPlant.description : "");
    const [water, setWater] = useState(editingPlant ? editingPlant.water : "Média");
    const [sun, setSun] = useState(editingPlant ? editingPlant.sun : "Pleno");
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState(editingPlant ? editingPlant.img : null);
    const [isSaving, setIsSaving] = useState(false);

    const handleFile = (e) => {
      const f = e.target.files[0];
      if (f) {
        setFile(f);
        const reader = new FileReader();
        reader.onload = ev => setPreview(ev.target.result);
        reader.readAsDataURL(f);
      }
    };

    const handleSave = async (e) => {
      e.preventDefault();
      if (!name || !description) return showToast("Preencha o nome e a descrição!", 'error');
      if (!editingPlant && !file) return showToast("Adicione uma foto da planta!", 'error');
      setIsSaving(true);
      try {
        let url = editingPlant ? editingPlant.img : "";
        if (file) {
          console.log("Iniciando compressão da imagem e conversão para Base64...");
          url = await compressImage(file);
          console.log("Imagem comprimida!");
        }

        const plantData = {
          name, scientific, description, water, sun, img: url,
          updatedAt: serverTimestamp(),
        };

        if (editingPlant) {
          console.log("Atualizando documento no Firestore...");
          await updateDoc(doc(db, 'plants', editingPlant.id), plantData);
          setPlantsList(prev => prev.map(p => p.id === editingPlant.id ? { ...p, ...plantData } : p));
        } else {
          plantData.createdAt = serverTimestamp();
          plantData.createdBy = user?.uid || 'anon';
          console.log("Adicionando novo documento no Firestore...");
          const docRef = await addDoc(collection(db, 'plants'), plantData);
          console.log("Documento adicionado com ID:", docRef.id);
          setPlantsList(prev => [{ id: docRef.id, ...plantData }, ...prev]);
        }
        
        setEditingPlant(null);
        showToast(editingPlant ? 'Planta atualizada!' : 'Planta adicionada com sucesso!', 'success');
        setCurrentScreen('home');
      } catch (err) {
        console.error("Erro ao salvar planta no catálogo", err);
        showToast("Erro ao salvar planta: " + err.message, 'error');
      } finally {
        console.log("Finalizando processo de salvamento.");
        setIsSaving(false);
      }
    };

    return (
      <div className="h-full w-full bg-[#f4f6f5] flex flex-col relative overflow-hidden">
        <div className="px-6 pt-12 pb-4 bg-emerald-700/95 backdrop-blur-xl z-40 sticky top-0 shadow-sm flex items-center text-white">
          <button onClick={() => { setEditingPlant(null); setCurrentScreen('home'); }} className={`p-2 -ml-2 rounded-full ${scaleHover}`}>
            <ArrowLeft size={28} />
          </button>
          <h1 className="font-bold text-xl ml-2">{editingPlant ? "Editar Planta" : "Adicionar ao Catálogo"}</h1>
        </div>
        
        <div className="flex-1 overflow-y-auto px-6 py-6 pb-32">
          <form onSubmit={handleSave} className="space-y-5">
            <label className="block w-full h-48 rounded-3xl border-2 border-dashed border-emerald-300 bg-emerald-50 flex flex-col items-center justify-center cursor-pointer overflow-hidden relative">
              <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
              {preview ? (
                <img src={preview} alt="Preview" className="absolute inset-0 w-full h-full object-cover" />
              ) : (
                <>
                  <Camera size={32} className="text-emerald-500 mb-2" />
                  <span className="text-emerald-700 font-bold">Toque para adicionar foto</span>
                </>
              )}
            </label>

            <div>
              <label className="text-sm font-bold text-emerald-800 ml-2">Nome Comum</label>
              <input type="text" value={name} onChange={e=>setName(e.target.value)} className="w-full bg-white p-4 rounded-2xl border border-gray-200 mt-1 focus:ring-2 focus:ring-lime-400 outline-none shadow-sm" placeholder="Ex: Umbuzeiro" required />
            </div>

            <div>
              <label className="text-sm font-bold text-emerald-800 ml-2">Nome Científico</label>
              <input type="text" value={scientific} onChange={e=>setScientific(e.target.value)} className="w-full bg-white p-4 rounded-2xl border border-gray-200 mt-1 focus:ring-2 focus:ring-lime-400 outline-none shadow-sm" placeholder="Ex: Spondias tuberosa" />
            </div>

            <div>
              <label className="text-sm font-bold text-emerald-800 ml-2">Descrição</label>
              <textarea value={description} onChange={e=>setDescription(e.target.value)} className="w-full bg-white p-4 rounded-2xl border border-gray-200 mt-1 focus:ring-2 focus:ring-lime-400 outline-none shadow-sm min-h-[100px]" placeholder="Fale um pouco sobre a planta..." required></textarea>
            </div>

            <div className="flex gap-4">
              <div className="flex-1">
                <label className="text-sm font-bold text-emerald-800 ml-2">Água</label>
                <select value={water} onChange={e=>setWater(e.target.value)} className="w-full bg-white p-4 rounded-2xl border border-gray-200 mt-1 focus:ring-2 focus:ring-lime-400 outline-none shadow-sm">
                  <option>Muito Baixa</option>
                  <option>Baixa</option>
                  <option>Média</option>
                  <option>Alta</option>
                </select>
              </div>
              <div className="flex-1">
                <label className="text-sm font-bold text-emerald-800 ml-2">Sol</label>
                <select value={sun} onChange={e=>setSun(e.target.value)} className="w-full bg-white p-4 rounded-2xl border border-gray-200 mt-1 focus:ring-2 focus:ring-lime-400 outline-none shadow-sm">
                  <option>Sombra</option>
                  <option>Meia-sombra</option>
                  <option>Pleno</option>
                </select>
              </div>
            </div>

            <button type="submit" disabled={isSaving} className={`w-full bg-lime-400 text-emerald-950 font-black py-4 rounded-2xl shadow-[0_10px_20px_rgba(163,230,53,0.2)] text-lg uppercase tracking-wide mt-4 ${scaleHover} disabled:opacity-50`}>
              {isSaving ? "Salvando..." : (editingPlant ? "Atualizar Planta" : "Salvar no Catálogo")}
            </button>
          </form>
        </div>
      </div>
    );
  };

const SettingsScreen = () => {
    // eslint-disable no-unused-vars
    const { 
      currentScreen, setCurrentScreen, selectedPlant, setSelectedPlant, 
      isIdentifying, setIsIdentifying, identifiedResult, setIdentifiedResult, 
      previewImage, setPreviewImage, imageFile, setImageFile, 
      editingPlant, setEditingPlant, editingNews, setEditingNews, 
      selectedNews, setSelectedNews, darkMode, setDarkMode, 
      toast, setToast, dialog, setDialog, showToast, showConfirm, 
      plantsList, setPlantsList, newsList, setNewsList, 
      user, setUser, isAdmin, setIsAdmin, handleLogout, scaleHover 
    } = useContext(AppContext);
    // eslint-enable no-unused-vars
    
    const [displayName, setDisplayName] = useState(user?.displayName || '');
    const [photoFile, setPhotoFile] = useState(null);
    const [photoPreview, setPhotoPreview] = useState(user?.photoURL || '');
    const [isSaving, setIsSaving] = useState(false);
    const [notifications, setNotifications] = useState(true);

    const handleFile = (e) => {
      const file = e.target.files[0];
      if (file) {
        setPhotoFile(file);
        const reader = new FileReader();
        reader.onload = (ev) => setPhotoPreview(ev.target.result);
        reader.readAsDataURL(file);
      }
    };

    const handleSave = async (e) => {
      e.preventDefault();
      setIsSaving(true);
      try {
        let url = user?.photoURL;
        if (photoFile) {
          const fileRef = ref(storage, `users/${user.uid}/profile_${Date.now()}`);
          await uploadBytes(fileRef, photoFile);
          url = await getDownloadURL(fileRef);
        }
        
        await updateProfile(auth.currentUser, {
          displayName: displayName,
          photoURL: url
        });
        
        // Atualiza a interface
        setUser({ ...user, displayName, photoURL: url });
        showToast("Configurações salvas com sucesso!", 'success');
        setCurrentScreen('profile');
      } catch (err) {
        console.error(err);
        showToast("Erro ao salvar: " + err.message, 'error');
      } finally {
        setIsSaving(false);
      }
    };

    return (
      <div className="h-full w-full bg-[#f4f6f5] dark:bg-gray-900 flex flex-col relative overflow-hidden transition-colors duration-300">
        <div className="px-6 pt-12 pb-4 bg-emerald-700/95 dark:bg-emerald-950/95 backdrop-blur-xl z-40 sticky top-0 shadow-sm flex items-center text-white transition-colors duration-300">
          <button onClick={() => setCurrentScreen('profile')} className={`p-2 -ml-2 rounded-full ${scaleHover}`}>
            <ArrowLeft size={28} />
          </button>
          <h1 className="font-bold text-xl ml-2">Configurações</h1>
        </div>
        
        <div className="flex-1 overflow-y-auto px-6 py-8 pb-32">
          <form onSubmit={handleSave} className="space-y-8">
            <div className="flex flex-col items-center">
              <label className="relative cursor-pointer group">
                <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
                <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-white shadow-lg bg-emerald-100 flex items-center justify-center text-5xl">
                  {photoPreview ? (
                    <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <span>🌵</span>
                  )}
                </div>
                <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Camera size={32} className="text-white" />
                </div>
                <div className="absolute bottom-0 right-0 bg-emerald-600 p-2.5 rounded-full border-2 border-white shadow-sm">
                  <Camera size={18} className="text-white"/>
                </div>
              </label>
              <p className="text-emerald-700 font-bold mt-3 text-sm">Tocar para alterar foto</p>
            </div>

            <div className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] shadow-sm dark:shadow-none border border-emerald-100 dark:border-gray-700 space-y-5 transition-colors duration-300">
              <h2 className="text-emerald-800 dark:text-emerald-400 font-black text-lg">Perfil</h2>
              
              <div>
                <label className="block text-emerald-800 dark:text-emerald-500 font-bold mb-2 text-sm ml-1">Nome de Exibição</label>
                <input 
                  type="text" 
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full bg-emerald-50 dark:bg-gray-700 text-emerald-900 dark:text-white px-4 py-3 rounded-2xl outline-none focus:ring-2 focus:ring-lime-400 border border-emerald-100 dark:border-gray-600 transition-colors"
                  placeholder="Como você quer ser chamado?"
                />
              </div>
              
              <div>
                <label className="block text-emerald-800 dark:text-emerald-500 font-bold mb-2 text-sm ml-1">E-mail</label>
                <input 
                  type="email" 
                  value={user?.email || ''}
                  disabled
                  className="w-full bg-gray-100 dark:bg-gray-900 text-gray-500 dark:text-gray-400 px-4 py-3 rounded-2xl outline-none border border-gray-200 dark:border-gray-800 opacity-70 transition-colors"
                />
                <p className="text-xs text-emerald-600 dark:text-emerald-500 mt-2 ml-1">O e-mail não pode ser alterado por aqui.</p>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 p-5 rounded-[2rem] shadow-sm dark:shadow-none border border-emerald-100 dark:border-gray-700 space-y-6 transition-colors duration-300">
              <h2 className="text-emerald-800 dark:text-emerald-400 font-black text-lg">Preferências</h2>
              
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-gray-800 dark:text-white">Notificações</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Avisos de novas matérias</p>
                </div>
                <button 
                  type="button"
                  onClick={() => setNotifications(!notifications)}
                  className={`w-12 h-6 rounded-full p-1 transition-colors ${notifications ? 'bg-lime-400 dark:bg-lime-500' : 'bg-gray-300 dark:bg-gray-600'}`}
                >
                  <div className={`w-4 h-4 rounded-full bg-white shadow-sm transform transition-transform ${notifications ? 'translate-x-6' : 'translate-x-0'}`}></div>
                </button>
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-gray-800 dark:text-white">Modo Escuro</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Tema noturno do app</p>
                </div>
                <button 
                  type="button"
                  onClick={() => setDarkMode(!darkMode)}
                  className={`w-12 h-6 rounded-full p-1 transition-colors ${darkMode ? 'bg-emerald-600' : 'bg-gray-300'}`}
                >
                  <div className={`w-4 h-4 rounded-full bg-white shadow-sm transform transition-transform ${darkMode ? 'translate-x-6' : 'translate-x-0'}`}></div>
                </button>
              </div>
            </div>

            <button type="submit" disabled={isSaving} className={`w-full bg-lime-400 text-emerald-950 font-black py-4 rounded-2xl shadow-[0_10px_20px_rgba(163,230,53,0.2)] text-lg tracking-wide ${scaleHover} disabled:opacity-50`}>
              {isSaving ? "Salvando..." : "Salvar Configurações"}
            </button>
          </form>
        </div>
      </div>
    );
  };

const ProfileScreen = () => {

    // eslint-disable no-unused-vars
    const { 
      currentScreen, setCurrentScreen, selectedPlant, setSelectedPlant, 
      isIdentifying, setIsIdentifying, identifiedResult, setIdentifiedResult, 
      previewImage, setPreviewImage, imageFile, setImageFile, 
      editingPlant, setEditingPlant, editingNews, setEditingNews, 
      selectedNews, setSelectedNews, darkMode, setDarkMode, 
      toast, setToast, dialog, setDialog, showToast, showConfirm, 
      plantsList, setPlantsList, newsList, setNewsList, 
      user, setUser, isAdmin, setIsAdmin, handleLogout, scaleHover 
    } = useContext(AppContext);
    // eslint-enable no-unused-vars
    
return (
    <div className="h-full w-full bg-emerald-800 flex flex-col relative">
      <div className="absolute inset-0 bg-gradient-to-b from-emerald-700 to-emerald-950 z-0"></div>
      
      <div className="px-6 pt-12 flex items-center mb-8 relative z-10">
        <button onClick={() => setCurrentScreen('home')} className={`mr-4 p-2 -ml-2 rounded-full text-white bg-white/10 backdrop-blur-md ${scaleHover}`}>
          <ArrowLeft size={28} />
        </button>
        <h1 className="text-white text-2xl font-bold">Meu Perfil</h1>
      </div>

      <div className="flex-1 overflow-y-auto flex flex-col items-center px-6 relative z-10 pb-32">
        <div className="h-36 w-36 rounded-full overflow-hidden border-4 border-lime-400 mb-5 shadow-[0_0_30px_rgba(163,230,53,0.3)] relative bg-white/20 flex items-center justify-center text-4xl">
          {user?.photoURL ? (
            <img src={user.photoURL} alt="User Profile" className="w-full h-full object-cover" />
          ) : (
            <span>🌵</span>
          )}
          <div className="absolute bottom-0 right-0 bg-white p-2.5 rounded-full border-2 border-lime-400 cursor-pointer hover:bg-gray-50">
             <Camera size={18} className="text-emerald-700"/>
          </div>
        </div>
        
        <h2 className="text-white text-3xl font-black drop-shadow-md mb-1">{user?.displayName || user?.email?.split('@')[0] || 'Explorador(a)'}</h2>
        <p className="text-lime-100/80 font-semibold mb-8 text-lg flex items-center gap-2">{user?.email || 'Amante da Caatinga'} <Leaf size={18}/></p>

        <div className="bg-white/10 backdrop-blur-xl w-full rounded-[2.5rem] p-6 flex justify-around mb-8 border border-white/20 shadow-xl">
          <div className="text-center">
            <h3 className="text-lime-300 text-4xl font-black">12</h3>
            <p className="text-emerald-100 font-bold text-xs uppercase tracking-widest mt-2">Espécies</p>
          </div>
          <div className="w-px bg-white/20 my-2"></div>
          <div className="text-center">
            <h3 className="text-lime-300 text-4xl font-black">5</h3>
            <p className="text-emerald-100 font-bold text-xs uppercase tracking-widest mt-2">Salvas</p>
          </div>
        </div>

        <div className="w-full space-y-4">
          <button 
            onClick={async () => {
               try {
                  for (const p of defaultPlants) {
                    await addDoc(collection(db, 'plants'), { ...p, createdAt: serverTimestamp(), createdBy: user?.uid || 'anon' });
                  }
                  showToast("Modelos copiados com sucesso!", 'success');
                  // Atualizar local
                  const snap = await getDocs(collection(db, 'plants'));
                  setPlantsList(snap.docs.map(d => ({ id: d.id, ...d.data() })));
               } catch (e) {
                  console.error(e);
                  showToast("Erro ao importar modelos.", 'error');
               }
            }}
            className={`w-full bg-lime-400 text-emerald-900 font-black py-4 px-6 rounded-3xl flex items-center justify-center gap-3 shadow-xl ${scaleHover}`}
          >
            <CheckCircle2 size={22} /> IMPORTAR MODELOS
          </button>

          <button 
            onClick={() => setCurrentScreen('settings')}
            className={`w-full bg-white/10 backdrop-blur-md text-white border border-white/20 font-bold py-5 px-6 rounded-3xl flex items-center justify-between shadow-sm ${scaleHover}`}>
            <span className="flex items-center gap-4 text-lg"><Settings size={24} className="text-lime-300" /> Configurações</span>
            <ChevronLeft size={20} className="rotate-180 text-white/50" />
          </button>
          
          <button onClick={handleLogout} className={`w-full bg-white text-emerald-900 font-black py-5 px-6 rounded-3xl flex items-center justify-center gap-3 shadow-xl ${scaleHover} mt-4`}>
            <LogOut size={22} /> TERMINAR SESSÃO
          </button>
        </div>
      </div>
      <BottomNav />
    </div>
  )};

const PlantDetailsScreen = () => {
    // eslint-disable no-unused-vars
    const { 
      currentScreen, setCurrentScreen, selectedPlant, setSelectedPlant, 
      isIdentifying, setIsIdentifying, identifiedResult, setIdentifiedResult, 
      previewImage, setPreviewImage, imageFile, setImageFile, 
      editingPlant, setEditingPlant, editingNews, setEditingNews, 
      selectedNews, setSelectedNews, darkMode, setDarkMode, 
      toast, setToast, dialog, setDialog, showToast, showConfirm, 
      plantsList, setPlantsList, newsList, setNewsList, 
      user, setUser, isAdmin, setIsAdmin, handleLogout, scaleHover 
    } = useContext(AppContext);
    // eslint-enable no-unused-vars
    
    if (!selectedPlant) return null;

    return (
      <div className="h-full w-full bg-[#f4f6f5] dark:bg-gray-900 flex flex-col relative overflow-hidden transition-colors duration-300">
        <div className="relative h-2/5 w-full shrink-0">
          <img src={selectedPlant.img} alt={selectedPlant.name} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/60"></div>
          
          <button 
            onClick={() => setCurrentScreen('home')} 
            className={`absolute top-6 left-6 bg-white/20 backdrop-blur-xl p-3 rounded-full text-white border border-white/30 ${scaleHover}`}
          >
            <ArrowLeft size={24} />
          </button>
        </div>

        <div className="flex-1 bg-[#f4f6f5] dark:bg-gray-900 relative -mt-10 rounded-t-[3rem] shadow-[0_-20px_40px_rgba(0,0,0,0.15)] flex flex-col overflow-hidden transition-colors duration-300">
          <div className="flex-1 overflow-y-auto px-8 pt-8 pb-32">
            <div className="flex flex-col gap-4 mb-6">
              <div>
                <h1 className="text-4xl font-black text-gray-900 dark:text-white leading-none mb-2 tracking-tight">{selectedPlant.name}</h1>
                <p className="text-emerald-600 dark:text-emerald-400 font-bold italic text-lg">{selectedPlant.scientific}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {selectedPlant.id && (
                  <>
                    <button 
                      onClick={() => { setEditingPlant(selectedPlant); setCurrentScreen('addPlant'); }}
                      className={`bg-blue-100 px-4 py-2 rounded-xl text-blue-700 shadow-sm border border-blue-200 font-bold text-sm flex items-center gap-2 ${scaleHover}`}
                    >
                      <Settings size={16} /> Editar
                    </button>
                    <button 
                      onClick={() => {
                        showConfirm('Excluir Planta', "Deseja realmente excluir esta planta?", async () => {
                          try {
                            await deleteDoc(doc(db, 'plants', selectedPlant.id));
                            setPlantsList(prev => prev.filter(p => p.id !== selectedPlant.id));
                            showToast('Planta excluída!', 'success');
                            setCurrentScreen('home');
                          } catch (e) {
                            console.error(e);
                            showToast("Erro ao excluir.", 'error');
                          }
                        });
                      }}
                      className={`bg-red-100 px-4 py-2 rounded-xl text-red-700 shadow-sm border border-red-200 font-bold text-sm flex items-center gap-2 ${scaleHover}`}
                    >
                      <X size={16} /> Excluir
                    </button>
                  </>
                )}
                {!selectedPlant.id && (
                  <button 
                    onClick={() => showToast("Atualize a página (F5) para sincronizar esta planta e liberar a edição!", 'info')}
                    className={`bg-lime-100 px-4 py-2 rounded-xl text-emerald-700 shadow-sm border border-lime-200 font-bold text-xs ${scaleHover}`}
                  >
                    Sincronizando...
                  </button>
                )}
              </div>
            </div>

            <h3 className="text-xl font-black text-gray-900 dark:text-emerald-50 mb-3 flex items-center gap-2">
               Sobre a planta
            </h3>
            <p className="text-gray-600 dark:text-gray-300 text-lg leading-relaxed mb-8 font-medium">
              {selectedPlant.description}
            </p>

            <h3 className="text-xl font-black text-gray-900 dark:text-emerald-50 mb-4">Condições Ideais</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white dark:bg-gray-800 p-5 rounded-3xl flex flex-col gap-3 border border-gray-100 dark:border-gray-700 shadow-[0_4px_15px_rgba(0,0,0,0.03)] dark:shadow-none transition-colors duration-300">
                <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/40 rounded-full flex items-center justify-center">
                   <Droplets className="text-blue-500 dark:text-blue-300" size={24} />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-400 dark:text-gray-400 uppercase tracking-widest mb-1">Água</p>
                  <p className="font-black text-gray-800 dark:text-white text-lg">{selectedPlant.water}</p>
                </div>
              </div>
              <div className="bg-white dark:bg-gray-800 p-5 rounded-3xl flex flex-col gap-3 border border-gray-100 dark:border-gray-700 shadow-[0_4px_15px_rgba(0,0,0,0.03)] dark:shadow-none transition-colors duration-300">
                <div className="w-12 h-12 bg-orange-50 dark:bg-orange-900/40 rounded-full flex items-center justify-center">
                   <Sun className="text-orange-500 dark:text-orange-300" size={24} />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-400 dark:text-gray-400 uppercase tracking-widest mb-1">Luz Solar</p>
                  <p className="font-black text-gray-800 dark:text-white text-lg">{selectedPlant.sun}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
        <BottomNav />
      </div>
    );
  };