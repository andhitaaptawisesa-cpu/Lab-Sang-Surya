import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as THREE from 'three';
import { Play, BookOpen, Wrench, Home, Volume2, VolumeX, ShieldAlert, Thermometer, Waves, Zap, Activity, Target, Sun, Wind, Beaker, RefreshCw, LogOut, CheckCircle2, Leaf, AlertCircle, Moon, Sparkles, Wand2, X, FlaskConical, MessageCircle, ChevronDown, PenTool, Trash2 } from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously, onAuthStateChanged, signOut, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { getFirestore, collection, doc, setDoc, getDoc, onSnapshot, query, addDoc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';

// ==========================================
// 1. KONFIGURASI & KONSTANTA
// ==========================================
const firebaseConfig = {
  apiKey: "AIzaSyAxyFycnr2jpRtaeWq4j-6Xb7Q7dyEF14o",
  authDomain: "lab-sang-surya.firebaseapp.com",
  projectId: "lab-sang-surya",
  storageBucket: "lab-sang-surya.firebasestorage.app",
  messagingSenderId: "21821679614",
  appId: "1:21821679614:web:92b474853f8871277102af",
  measurementId: "G-RXXE5E0K0Z"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = 'funphysics-ghibli';

const SIMULATIONS = [
  { id: 'optik_kaca', title: 'Kaca Plan Paralel', category: 'Optik', icon: Sun, color: 'text-amber-500 border-amber-500/40 bg-amber-500/10 hover:shadow-amber-500/30 hover:border-amber-500', isReady: true, is3D: true },
  { id: 'optik_difraksi', title: 'Difraksi Cahaya', category: 'Optik', icon: Waves, color: 'text-sky-500 border-sky-500/40 bg-sky-500/10 hover:shadow-sky-500/30 hover:border-sky-500', isReady: true, is3D: true },
  { id: 'mekanika_titik_berat', title: 'Titik Berat', category: 'Mekanika', icon: Target, color: 'text-emerald-500 border-emerald-500/40 bg-emerald-500/10 hover:shadow-emerald-500/30 hover:border-emerald-500', isReady: true, is3D: true },
  { id: 'mekanika_pengukuran', title: 'Pengukuran Berulang', category: 'Mekanika', icon: Wrench, color: 'text-stone-500 border-stone-500/40 bg-stone-500/10 hover:shadow-stone-500/30 hover:border-stone-500', isReady: true, is3D: false },
  { id: 'mekanika_ayunan', title: 'Ayunan Matematis', category: 'Mekanika', icon: Activity, color: 'text-teal-500 border-teal-500/40 bg-teal-500/10 hover:shadow-teal-500/30 hover:border-teal-500', isReady: true, is3D: true },
  { id: 'mekanika_archimedes', title: 'Hukum Archimedes', category: 'Mekanika', icon: Beaker, color: 'text-cyan-500 border-cyan-500/40 bg-cyan-500/10 hover:shadow-cyan-500/30 hover:border-cyan-500', isReady: true, is3D: true },
  { id: 'mekanika_pegas', title: 'Getaran Pegas', category: 'Mekanika', icon: Activity, color: 'text-rose-500 border-rose-500/40 bg-rose-500/10 hover:shadow-rose-500/30 hover:border-rose-500', isReady: true, is3D: false },
  { id: 'listrik_ohm', title: 'Hukum Ohm', category: 'Listrik', icon: Zap, color: 'text-fuchsia-500 border-fuchsia-500/40 bg-fuchsia-500/10 hover:shadow-fuchsia-500/30 hover:border-fuchsia-500', isReady: true, is3D: true },
  { id: 'kalor_asas_black', title: 'Asas Black', category: 'Suhu & Kalor', icon: Thermometer, color: 'text-red-500 border-red-500/40 bg-red-500/10 hover:shadow-red-500/30 hover:border-red-500', isReady: true, is3D: false },
  { id: 'akustik_resonansi', title: 'Resonansi Bunyi', category: 'Akustik', icon: Wind, color: 'text-indigo-500 border-indigo-500/40 bg-indigo-500/10 hover:shadow-indigo-500/30 hover:border-indigo-500', isReady: true, is3D: false },
];

const TOOL_DESCRIPTIONS = {
  kaca: "Kaca plan paralel ajaib. Sinar cahaya akan bergeser secara lateral saat melewatinya.",
  laser: "Sinar Laser monokromatik kristal. Sumber pancaran partikel foton lurus tak terhingga.",
  resistor: "Batu Hambatan (Resistor). Semakin besar nilai hambatannya, semakin sulit energi mengalir.",
  battery: "Inti Energi (Baterai). Memberikan dorongan potensial (V) untuk partikel elektron bergerak.",
  celah: "Celah penghalang mikroskopis. Mengakibatkan gelombang cahaya melentur dan berinterferensi.",
  layar: "Layar penangkap pola terang-gelap hasil difraksi gelombang cahaya di baliknya.",
  balok1: "Segmen massa pertama. Titik berat individunya berada tepat di perpotongan diagonalnya.",
  balok2: "Segmen massa kedua. Gabungan massa ini akan menggeser titik setimbang keseluruhan sistem.",
  tali: "Tali ajaib tak bermassa. Panjang tali merupakan satu-satunya penentu periode ayunan.",
  beban: "Bob bandul (Beban). Berat bebannya sama sekali tidak memengaruhi periode ayunan.",
  air: "Kolam air. Memberikan gaya apung (Fa) berlawanan arah dengan gaya berat.",
  pegas: "Pegas elastis. Kekakuannya (k) berbanding terbalik dengan kuadrat waktu tempuhnya.",
  kalorimeter: "Wadah isolasi termal. Mencegah perpindahan kalor dengan alam sekitar agar energi kekal.",
  tabung: "Tabung pipa organa. Gelombang stasioner akustik akan bergema menciptakan resonansi di dalamnya.",
  garputala: "Garpu tala (Tuning Fork). Sumber getaran pemicu frekuensi natural untuk tabung."
};

const THEORY_CONTENT = {
  optik_kaca: { title: "Kaca Plan Paralel", description: "Sebuah balok kaca murni. Cahaya yang memasukinya akan dibiaskan mendekati garis normal, lalu dibiaskan menjauhi normal saat keluar, menghasilkan pergeseran sejajar yang ajaib.", goal: "Membuktikan Hukum Snellius dan menghitung besaran pergeseran lateral sinar.", formula: "t = d × [ sin(θ₁ - θ₂) / cos(θ₂) ]", variables: [{ symbol: "θ₁", desc: "Sudut datang", unit: "°" }, { symbol: "θ₂", desc: "Sudut bias", unit: "°" }, { symbol: "d", desc: "Tebal kaca", unit: "cm" }, { symbol: "n₂", desc: "Indeks bias", unit: "" }], steps: ["Atur sudut datang sinar laser.", "Sesuaikan tebal kaca (d) dan kerapatan (indeks bias).", "Amati sinar membelok di dalam kaca.", "Hitung jarak pergeseran lateral (t)."], analysis: "Pergeseran lateral sinar (t) berbanding lurus dengan tebal kaca (d). Semakin besar sudut datang, pergeserannya juga makin ekstrem.", conclusion: "Sinar yang menembus kaca plan paralel selalu keluar sejajar dengan sinar masuknya, hanya posisinya yang bergeser sejajar (translasi)." },
  optik_difraksi: { title: "Difraksi Cahaya", description: "Sifat gelombang cahaya terungkap saat ia 'melentur' ketika melewati celah sangat sempit, menciptakan pola pita cahaya-gelap yang indah pada layar proyektor.", goal: "Mempelajari pengaruh lebar celah terhadap jarak penyebaran pola difraksi.", formula: "y = (λ × L) / d", variables: [{ symbol: "d", desc: "Lebar celah", unit: "mm" }, { symbol: "λ", desc: "Panjang gelombang", unit: "nm" }, { symbol: "L", desc: "Jarak layar", unit: "m" }, { symbol: "y", desc: "Jarak Pita Ke-1", unit: "mm" }], steps: ["Pilih warna cahaya (λ).", "Atur lebar hambatan celah (d).", "Amati rentang antar pita difraksi pada layar."], analysis: "Jarak antar pita berbanding lurus dengan panjang gelombang (λ) dan jarak layar (L), tapi berbanding terbalik dengan lebar celah (d).", conclusion: "Semakin sempit jalan celah yang dilalui cahaya, semakin luas gelombang tersebut akan menyebar (melentur) di layar belakang." },
  mekanika_titik_berat: { title: "Titik Berat Sistem", description: "Titik ajaib di mana seluruh massa benda terasa terpusat secara merata. Menyeimbangkan sistem di titik ini berarti menyeimbangkan seluruh wujud fisiknya.", goal: "Menentukan koordinat titik setimbang presisi dari dua bidang gabungan.", formula: "X₀ = Σ(Ax) / ΣA", variables: [{ symbol: "A", desc: "Luas benda", unit: "m²" }, { symbol: "x, y", desc: "Koordinat pusat", unit: "" }, { symbol: "X₀, Y₀", desc: "Titik berat gabungan", unit: "" }], steps: ["Atur ukuran kedua segmen balok.", "Geser koordinat tata letak balok.", "Lihat lokasi bola penanda merah (Center of Mass)."], analysis: "Titik berat sistem akan ditarik sangat kuat ke arah objek yang memiliki luasan (massa penampang) yang paling besar.", conclusion: "Titik berat bukanlah sekadar titik tengah visual, melainkan pusat kesetimbangan rata-rata terbobot dari seluruh bagian penyusunnya." },
  mekanika_pengukuran: { title: "Seni Pengukuran Berulang", description: "Di dunia nyata, tidak ada instrumen yang mutlak sempurna. Kita wajib mengukur berkali-kali untuk menepis ralat tak terduga dan menemukan kebenaran yang konvergen.", goal: "Mendapatkan nilai rata-rata ukur yang paling stabil dari ralat acak mikrometer.", formula: "x̄ = (Σxᵢ) / n", variables: [{ symbol: "xᵢ", desc: "Hasil ukur ke-i", unit: "mm" }, { symbol: "n", desc: "Jumlah percobaan", unit: "" }, { symbol: "x̄", desc: "Rata-rata ukur", unit: "mm" }], steps: ["Pilih jenis objek yang ingin diamati di panel.", "Klik 'Ambil Ukuran' berulang kali pada panel kendali.", "Amati penggaris ukur mengkalibrasi besaran objek.", "Perhatikan indikator nilai rata-rata menjadi makin presisi."], analysis: "Sampel yang sedikit menyebabkan kalkulasi rata-rata berfluktuasi tajam. Sepuluh sampel ke atas akan membuat nilai menetap mutlak.", conclusion: "Ketepatan ilmu fisika sejati selalu lahir dari repetisi kesabaran dan perhitungan nilai rata-rata, bukan pengukuran tunggal." },
  mekanika_ayunan: { title: "Ayunan Matematis", description: "Tarian pendulum konstan. Benda yang digantung bebas akan berayun abadi mematuhi tarikan gravitasi dan hambatan panjang tali pelindungnya.", goal: "Menganalisis parameter fundamental yang memengaruhi periode waktu satu getar ayun.", formula: "T = 2π √(L/g)", variables: [{ symbol: "T", desc: "Periode ayun", unit: "s" }, { symbol: "L", desc: "Panjang tali", unit: "m" }, { symbol: "g", desc: "Gravitasi planet", unit: "m/s²" }], steps: ["Atur panjang tali pengikat bandul.", "Ubah tarikan gravitasi planet tempat eksperimen.", "Amati ritme kecepatan siklus bandul."], analysis: "Massa beban (m) sepenuhnya dicoret dalam persamaan mekanika klasik. Hanya panjang lintasan tali dan tarikan planet yang relevan.", conclusion: "Tali yang panjang dan gravitasi yang lemah membuat periode ayunan semakin besar (pergerakannya memakan waktu lambat)." },
  mekanika_archimedes: { title: "Hukum Archimedes", description: "Keajaiban di dalam fluida. Benda yang tercebur air akan terasa lebih ringan karena air menolak ke atas (gaya apung) dengan kekuatan yang persis sama dengan berat air yang digantikannya.", goal: "Mengamati interaksi dominasi antara Gaya Berat (W) melawan gaya apung (Fa).", formula: "Fa = ρ × g × V", variables: [{ symbol: "Fa", desc: "Gaya Apung", unit: "N" }, { symbol: "ρ", desc: "Kerapatan Fluida", unit: "kg/m³" }, { symbol: "V", desc: "Volume tercelup", unit: "m³" }], steps: ["Atur massa jenis fluida rendaman.", "Atur massa total dan volume benda.", "Lihat hasil adu kuat mekanika antara Gaya Berat dan Gaya Apung."], analysis: "Jika massa jenis (kerapatan padat) objek melampaui kerapatan air, gaya apung akan menyerah dan objek menembus dasar tangki.", conclusion: "Mengapung bukanlah sekadar soal seringan apa sebuah benda, melainkan seberapa banyak volume fluida yang sanggup ia pindahkan." },
  mekanika_pegas: { title: "Osilasi Pegas", description: "Pegas bagaikan otot yang menyimpan energi potensial elastis. Semakin ditarik menjauh, semakin kuat ia ingin kembali ke bentuk asalnya (Hukum Hooke), menciptakan getaran harmonik.", goal: "Mempelajari kaitan gaya tarik massa beban dan konstanta kekakuan pegas terhadap periode.", formula: "T = 2π √(m/k)", variables: [{ symbol: "T", desc: "Periode osilasi", unit: "s" }, { symbol: "m", desc: "Massa beban", unit: "kg" }, { symbol: "k", desc: "Konstanta/kekakuan pegas", unit: "N/m" }], steps: ["Atur kekakuan pegas.", "Gantungkan beban bervariabel (m).", "Amati gelombang getarannya melalui alat Perekam Gelombang."], analysis: "Massa berat membuat getaran lambat. Pegas kaku membuat getaran cepat.", conclusion: "Periode berbanding lurus akar massa, berbanding terbalik akar konstanta." },
  listrik_ohm: { title: "Hukum Ohm", description: "Aliran energi (listrik) di dalam kawat. Tegangan merupakan dorongan magisnya, arus adalah kelajuannya, dan hambatan adalah batu penyumbat sungainya.", goal: "Membuktikan hubungan proporsional saling memengaruhi antara Tegangan dan Arus.", formula: "V = I × R", variables: [{ symbol: "V", desc: "Tegangan", unit: "Volt" }, { symbol: "I", desc: "Arus Listrik", unit: "Ampere" }, { symbol: "R", desc: "Hambatan", unit: "Ohm" }], steps: ["Nyalakan dorongan inti baterai (V).", "Putar kenop resistor penghambat (R).", "Amati lonjakan kelajuan partikel elektron (I)."], analysis: "Hambatan bertindak selayaknya bendungan. Tegangan konstan yang tertahan oleh hambatan tinggi akan menyurutkan aliran arus elektron.", conclusion: "Kuat arus listrik (I) akan selalu berbanding lurus secara linier terhadap tegangan pendorong (V) selama suhu stabil." },
  kalor_asas_black: { title: "Asas Black", description: "Hukum termodinamika keadilan: Benda yang memendam panas akan rela mendonasikan energi (kalori) ke benda yang lebih dingin di dekatnya hingga keduanya mencapai satu harmoni suhu yang setara.", goal: "Mengkalkulasi titik setimbang suhu percampuran dari dua medium berbeda wujud.", formula: "Q_lepas = Q_terima", variables: [{ symbol: "m", desc: "Massa", unit: "g" }, { symbol: "c", desc: "Kalor Jenis", unit: "kal/g°C" }, { symbol: "Tc", desc: "Suhu Ekuilibrium", unit: "°C" }], steps: ["Siapkan spesifikasi kalor benda Panas.", "Siapkan spesifikasi benda Dingin.", "Tarik tuas 'Campurkan Zat' di panel kendali.", "Amati titik temu ekuilibrium termal warnanya."], analysis: "Benda dengan kapasitas kalor (Massa × Kalor Jenis) yang raksasa tidak akan mudah memudar/terpengaruh oleh suhu benda pasangannya.", conclusion: "Hukum Kekekalan Energi memaksa kalor berpindah tanpa ada sedikitpun yang musnah, menciptakan suhu rata-rata campuran yang ideal." },
  akustik_resonansi: { title: "Resonansi Pipa Organa", description: "Kolom udara senyap di dalam tabung bisa dipaksa bernyanyi gaung jika digetarkan secara selaras dengan frekuensi benda lain, menghasilkan fenomena gelombang stasioner.", goal: "Menemukan titik potong panjang kolom tabung (L) ideal untuk memicu dentuman resonansi.", formula: "L = v / 4f", variables: [{ symbol: "v", desc: "Cepat rambat", unit: "m/s" }, { symbol: "f", desc: "Frekuensi", unit: "Hz" }, { symbol: "L", desc: "Kedalaman", unit: "m" }], steps: ["Ketuk garpu tala di frekuensi f.", "Atur kecepatan peluncuran suara di dalam medium tabung.", "Kalkulasi titik kedalaman (L1) ideal tempat gema paling keras memantul."], analysis: "Nada frekuensi yang sangat tinggi memiliki ukuran panjang gelombang yang memendek, sehingga resonansinya terpancing lebih cepat di dalam tabung yang dangkal.", conclusion: "Panjang ruang kolom udara pemicu resonansi mutlak akan selalu berbanding terbalik dengan tinggi/rendahnya frekuensi sumber bunyinya." }
};

const THEMES = {
  dark: { bgBase: '#121a17', bgPanel: 'rgba(26, 38, 33, 0.85)', bgDarker: '#0d1311', borderColor: '#324a3e', textMain: '#e4eadf', textMuted: '#8d9c91', colorPrimary: '#6b9e7d', colorPrimaryDark: '#4b755a', colorAccent: '#f5c06a', shadowGlow: 'rgba(107, 158, 125, 0.3)' },
  light: { bgBase: '#f3f6f0', bgPanel: 'rgba(255, 255, 255, 0.9)', bgDarker: '#e5ecd9', borderColor: '#b4c9b9', textMain: '#2b3a30', textMuted: '#688070', colorPrimary: '#548766', colorPrimaryDark: '#386046', colorAccent: '#e38832', shadowGlow: 'rgba(84, 135, 102, 0.25)' }
};

// ==========================================
// 2. HOOKS & UTILS
// ==========================================
function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (e) { return initialValue; }
  });
  const setValue = (value) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (e) {}
  };
  return [storedValue, setValue];
}

const callGeminiAI = async (prompt) => {
  const systemPrompt = "Kamu adalah Prof. Surya, instruktur lab fisika jenius berwibawa khas Ghibli. Jawab ringkas, edukatif dengan analogi alam.";
  
  try {
    // Memanggil Puter.js secara gratis via library yang dimuat di index.html
    if (typeof window.puter === 'undefined') {
      return "Sinyal sihir Puter.js belum terdeteksi di index.html!";
    }

    const fullPrompt = `${systemPrompt}\n\nPertanyaan Siswa: ${prompt}`;

    const response = await window.puter.ai.chat(fullPrompt, {
      model: 'gemini-2.0-flash'
    });

    return response?.message?.content || String(response);

  } catch (error) {
    console.error("Puter AI Error:", error);
    return "Angin kencang memutus sinyal sihir. Coba tanyakan lagi nanti!";
  }
};

const useSound = (enabled) => {
  const audioCtxRef = useRef(null);
  const play = (type) => {
    if (!enabled) return;
    try {
      if (!audioCtxRef.current) audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      const now = ctx.currentTime;
      
      switch(type) {
        case 'click': 
          osc.type = 'sine'; osc.frequency.setValueAtTime(800, now); osc.frequency.exponentialRampToValueAtTime(300, now+0.1); gain.gain.setValueAtTime(0.08, now); gain.gain.exponentialRampToValueAtTime(0.001, now+0.1); 
          break;
        case 'success': 
          osc.type = 'triangle'; [523.25, 659.25, 783.99].forEach((f, i) => osc.frequency.setValueAtTime(f, now + i*0.1)); gain.gain.setValueAtTime(0.12, now); gain.gain.exponentialRampToValueAtTime(0.001, now+0.6); 
          break;
        case 'slide': 
          osc.type = 'triangle'; osc.frequency.setValueAtTime(400 + Math.random()*200, now); gain.gain.setValueAtTime(0.02, now); gain.gain.exponentialRampToValueAtTime(0.001, now+0.05); 
          break;
        case 'tab': 
          osc.type = 'sine'; osc.frequency.setValueAtTime(600, now); osc.frequency.exponentialRampToValueAtTime(300, now+0.1); gain.gain.setValueAtTime(0.05, now); gain.gain.exponentialRampToValueAtTime(0.001, now+0.1); 
          break;
        case 'measure': 
          osc.type = 'square'; osc.frequency.setValueAtTime(1000, now); osc.frequency.exponentialRampToValueAtTime(100, now+0.1); gain.gain.setValueAtTime(0.05, now); gain.gain.exponentialRampToValueAtTime(0.001, now+0.1); 
          break;
        case 'pop': 
          osc.type = 'sine'; osc.frequency.setValueAtTime(300, now); osc.frequency.exponentialRampToValueAtTime(600, now+0.1); gain.gain.setValueAtTime(0.1, now); gain.gain.exponentialRampToValueAtTime(0.01, now+0.1); 
          break;
        case 'error': 
          osc.type = 'sawtooth'; osc.frequency.setValueAtTime(150, now); osc.frequency.exponentialRampToValueAtTime(80, now+0.2); gain.gain.setValueAtTime(0.1, now); gain.gain.exponentialRampToValueAtTime(0.01, now+0.2); 
          break;
      }
      osc.start(now); osc.stop(now+0.6);
    } catch(e) {}
  };
  return { play };
};

// ==========================================
// 3. UI COMPONENTS
// ==========================================
const ParticlesBackground = () => (
  <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden opacity-40">
    {[...Array(20)].map((_, i) => (
      <div key={i} className="absolute rounded-full bg-[var(--color-accent)] animate-float blur-[1px]"
           style={{
              width: Math.random() * 5 + 2 + 'px',
              height: Math.random() * 5 + 2 + 'px',
              left: Math.random() * 100 + '%',
              top: Math.random() * 100 + '%',
              animationDuration: Math.random() * 10 + 15 + 's',
              animationDelay: Math.random() * 5 + 's'
           }}></div>
    ))}
  </div>
);

const FloatingControls = ({ toggleTheme, theme, soundEnabled, toggleSound, play }) => (
  <div className="fixed top-4 right-4 md:top-5 md:right-5 z-[100] flex gap-3">
    <button onClick={() => { toggleSound(); play('pop'); }} className="p-3 rounded-full bg-[var(--bg-panel)] border-2 border-[var(--border-color)] text-[var(--color-primary)] shadow-md hover:scale-110 transition-all backdrop-blur-md">
      {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5 opacity-60" />}
    </button>
    <button onClick={() => { toggleTheme(); play('pop'); }} className="p-3 rounded-full bg-[var(--bg-panel)] border-2 border-[var(--border-color)] text-[var(--color-accent)] shadow-md hover:scale-110 transition-all backdrop-blur-md">
      {theme === 'dark' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
    </button>
  </div>
);

const Button = ({ children, onClick, variant = 'primary', className = '', disabled = false }) => {
  const variants = {
    primary: "bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-dark)] shadow-[var(--shadowGlow)] border-b-[5px] border-[var(--color-primary-dark)] active:border-b-0 active:translate-y-[5px]",
    accent: "bg-[var(--color-accent)] text-amber-950 hover:brightness-110 shadow-[var(--shadowGlow)] border-b-[5px] border-amber-600 active:border-b-0 active:translate-y-[5px]",
    outline: "bg-[var(--bg-darker)] text-[var(--text-main)] border-2 border-[var(--border-color)] hover:bg-[var(--bg-panel)] hover:border-[var(--color-primary)] active:scale-95",
    danger: "bg-rose-600 text-white border-b-[5px] border-rose-800 hover:bg-rose-700 active:border-b-0 active:translate-y-[5px]",
  };
  return (
    <button onClick={onClick} disabled={disabled} className={`flex items-center justify-center gap-2 px-6 py-3 rounded-2xl font-bold transition-all transform shadow-md font-sans tracking-wide ${variants[variant]} ${disabled ? 'opacity-50 cursor-not-allowed transform-none border-b-0 translate-y-[5px]' : ''} ${className}`}>
      {children}
    </button>
  );
};

const Card = ({ children, className = '' }) => (
  <div className={`bg-[var(--bg-panel)] backdrop-blur-2xl border-2 border-[var(--border-color)] rounded-[2.5rem] shadow-xl p-6 md:p-8 transition-colors duration-500 ${className}`}>
    {children}
  </div>
);

const MathInline = ({ children }) => (
  <span className="font-serif italic text-[var(--color-accent)] font-semibold tracking-wide px-1">{children}</span>
);

const Slider = ({ label, value, min, max, step, unit, onChange }) => (
  <div className="w-full bg-[var(--bg-darker)] p-4 rounded-2xl border border-[var(--border-color)] shadow-inner">
    <div className="flex justify-between text-sm text-[var(--text-main)] font-bold mb-3">
      <span>{label}</span>
      <span className="text-[var(--color-accent)] font-mono bg-[var(--bg-base)] px-3 py-1 rounded-lg border border-[var(--border-color)] shadow-sm">{value} {unit}</span>
    </div>
    <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(e.target.value)} className="w-full h-2.5 bg-[var(--border-color)] rounded-full appearance-none cursor-pointer accent-[var(--color-primary)]" />
  </div>
);

const ResultBox = ({ children, title = "Buku Catatan Pengamatan" }) => (
  <div className="mt-8 p-6 bg-gradient-to-br from-[var(--bg-darker)] to-[var(--bg-panel)] rounded-[2rem] border-2 border-[var(--border-color)] shadow-inner text-sm space-y-4 font-mono text-[var(--text-main)] relative overflow-hidden group transition-all hover:border-[var(--color-primary)]/60">
    <div className="absolute top-0 right-0 p-3 opacity-10 pointer-events-none group-hover:scale-110 transition-transform"><Leaf className="w-20 h-20 text-[var(--color-primary)]"/></div>
    <h4 className="font-sans font-bold text-xs text-[var(--color-primary)] uppercase tracking-widest border-b-2 border-[var(--border-color)] pb-3 flex items-center gap-2">
      <Sparkles className="w-5 h-5 text-[var(--color-accent)]"/> {title}
    </h4>
    <div className="relative z-10 w-full">{children}</div>
  </div>
);

const SafetyRules = () => (
  <Card className="h-full border-l-8 border-l-amber-500 relative overflow-hidden">
    <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none"><ShieldAlert className="w-48 h-48"/></div>
    <h2 className="text-xl font-bold font-serif text-[var(--color-accent)] mb-6 border-b-2 border-[var(--border-color)] pb-3 flex items-center gap-3 relative z-10">
      <ShieldAlert className="w-7 h-7 text-amber-500" /> Aturan Keselamatan Lab
    </h2>
    <ul className="space-y-4 text-sm text-[var(--text-main)] relative z-10 font-medium">
      <li className="flex items-start gap-4 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 transition-colors hover:bg-amber-500/20">
        <span className="text-3xl drop-shadow-sm leading-none">👁️</span> 
        <p className="leading-relaxed"><strong className="text-amber-600 dark:text-amber-400">Proteksi Optik.</strong> Dilarang melihat langsung ke sumber sinar laser. Bahaya radiasi tinggi.</p>
      </li>
      <li className="flex items-start gap-4 p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 transition-colors hover:bg-blue-500/20">
        <span className="text-3xl drop-shadow-sm leading-none">⚡</span> 
        <p className="leading-relaxed"><strong className="text-blue-600 dark:text-blue-400">Awas Arus Kuat.</strong> Atur hambatan resistor (Ω) sebelum menaikkan tegangan untuk hindari korsleting.</p>
      </li>
      <li className="flex items-start gap-4 p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 transition-colors hover:bg-cyan-500/20">
        <span className="text-3xl drop-shadow-sm leading-none">💧</span> 
        <p className="leading-relaxed"><strong className="text-cyan-600 dark:text-cyan-400">Area Fluida.</strong> Pastikan eksperimen fluida/kalor berjarak aman dari perangkat panel listrik.</p>
      </li>
    </ul>
  </Card>
);

const LineChartSVG = ({ data, xLabel, yLabel, colorStr, yMaxScale, isOhm }) => {
  if (!data || data.length === 0) return null;
  const width = 300; const height = 120;
  const padding = 20;
  const xMax = data[data.length-1].x || 1;
  const yMax = yMaxScale || Math.max(...data.map(d => Math.abs(d.y)), 1);
  const getX = (val) => padding + (val / xMax) * (width - padding * 2);
  const getY = (val) => height/2 - (val / yMax) * (height/2 - padding);
  const getYBottom = (val) => height - padding - (val / yMax) * (height - padding * 2);
  const points = data.map(d => `${getX(d.x)},${isOhm ? getYBottom(d.y) : getY(d.y)}`).join(' ');

  return (
    <div className="w-full flex flex-col items-center mt-5">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto bg-[var(--bg-base)] rounded-xl border-2 border-[var(--border-color)] shadow-inner overflow-visible">
        <line x1={padding} y1={isOhm ? height-padding : height/2} x2={width-padding} y2={isOhm ? height-padding : height/2} stroke="var(--text-muted)" strokeWidth="1" strokeDasharray="4" />
        <line x1={padding} y1={padding} x2={padding} y2={height-padding} stroke="var(--text-muted)" strokeWidth="1" />
        <polyline points={points} fill="none" stroke={colorStr} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="drop-shadow-md" />
        {data.length > 0 && <circle cx={getX(data[data.length-1].x)} cy={isOhm ? getYBottom(data[data.length-1].y) : getY(data[data.length-1].y)} r="4" fill={colorStr} stroke="var(--bg-panel)" strokeWidth="1.5" />}
      </svg>
      <div className="w-full flex justify-between text-[10px] text-[var(--text-muted)] font-bold mt-2 px-2 uppercase tracking-widest">
        <span>{String(yLabel)}</span>
        <span>{String(xLabel)}</span>
      </div>
    </div>
  );
};

// ==========================================
// 4. ENGINE 2D (Pengukuran, Pegas, Kalor, Resonansi)
// ==========================================
const Measurement2DSimulation = ({ params, isMeasuring }) => {
  const measurements = params.hasil || [];
  const currentMeasurement = measurements.length > 0 ? measurements[measurements.length - 1] : 0;
  const objType = params.objType || 'balok';
  
  const OBJECTS = {
    balok: { color: 'from-yellow-500 to-orange-600', icon: '🧊', border: 'border-orange-900', size: 'w-40 h-24 rounded-md' },
    daun:  { color: 'from-green-400 to-emerald-600', icon: '🍃', border: 'border-emerald-900', size: 'w-48 h-16 rounded-full' },
    kayu:  { color: 'from-amber-700 to-yellow-900', icon: '🪵', border: 'border-amber-950', size: 'w-32 h-32 rounded-xl' },
    koin:  { color: 'from-yellow-300 to-amber-500', icon: '🪙', border: 'border-amber-800', size: 'w-24 h-24 rounded-full' },
    meja:  { color: 'from-[#8b5a2b] to-[#5c3a21]', icon: '🪑', border: 'border-[#4a2e1b]', size: 'w-56 h-12 rounded-sm' }
  };
  const activeObj = OBJECTS[objType] || OBJECTS.balok;
  const average = measurements.length > 0 ? (measurements.reduce((a,b)=>a+b,0) / measurements.length).toFixed(3) : '0.000';

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center z-0 p-6">
      
      {/* Top Indicators Display */}
      <div className="absolute top-6 left-6 right-6 flex justify-between items-start z-50">
          <div className="bg-[var(--bg-panel)] border border-[var(--border-color)] px-6 py-4 rounded-[1.5rem] shadow-lg flex flex-col items-center min-w-[140px] backdrop-blur-md">
             <span className="text-[10px] md:text-xs text-[var(--text-muted)] font-bold tracking-widest uppercase mb-1 drop-shadow-sm">Sedang Diukur</span>
             <span className="font-mono text-3xl font-black text-[var(--color-primary)]">
                {isMeasuring ? '...' : (measurements.length > 0 ? currentMeasurement.toFixed(2) : '0.00')} <span className="text-base font-bold text-[var(--text-muted)]">mm</span>
             </span>
          </div>

          {(measurements.length > 0) && (
              <div className="bg-emerald-500/10 border-2 border-emerald-500/40 px-6 py-4 rounded-[1.5rem] shadow-[0_10px_30px_rgba(16,185,129,0.15)] flex flex-col items-center min-w-[140px] animate-[fadeIn_0.5s_ease-out] backdrop-blur-md">
                 <span className="text-[10px] md:text-xs text-emerald-600 dark:text-emerald-400 font-bold tracking-widest uppercase mb-1">Rata-Rata (x̄)</span>
                 <span className="font-mono text-3xl font-black text-emerald-700 dark:text-emerald-300 drop-shadow-sm">
                    {average} <span className="text-base font-bold">mm</span>
                 </span>
              </div>
          )}
      </div>

      <div className="w-full max-w-2xl h-full max-h-[22rem] bg-black/10 rounded-[2.5rem] shadow-[inset_0_0_50px_rgba(0,0,0,0.1)] border border-white/5 relative flex flex-col items-center justify-end pb-16 mt-20 backdrop-blur-sm overflow-hidden">
         
         <div className="absolute inset-0 flex justify-center opacity-[0.05] pointer-events-none">
            <div className="w-full h-full border-x-2 border-dashed border-white max-w-sm"></div>
         </div>

         {/* Objek Benda Polos (Tanpa Kotak) */}
         <div className={`z-20 flex items-center justify-center text-[8rem] md:text-[10rem] drop-shadow-[0_20px_30px_rgba(0,0,0,0.6)] relative transition-transform duration-500 ${isMeasuring ? 'scale-110 -rotate-6' : 'scale-100'}`}>
            {activeObj.icon}
         </div>

         {/* Penggaris (Ruler) Meluncur */}
         <div className={`w-[200%] md:w-[150%] max-w-3xl h-24 bg-gradient-to-b from-yellow-100 to-yellow-200 border-t-[6px] border-yellow-600 absolute transition-all duration-[1000ms] ease-[cubic-bezier(0.34,1.56,0.64,1)] flex items-start px-10 overflow-hidden shadow-[0_-20px_50px_rgba(0,0,0,0.5)] z-30 ${isMeasuring ? 'bottom-0' : '-bottom-40'}`}>
            <div className={`flex w-[200%] transition-transform duration-[1000ms] ease-out ${isMeasuring ? '-translate-x-[25%]' : 'translate-x-0'}`}>
               {[...Array(60)].map((_, i) => (
                  <div key={i} className={`flex-shrink-0 w-5 border-l-2 ${i % 5 === 0 ? 'h-10 border-black/80' : 'h-5 border-black/30'} relative`}>
                     {i % 5 === 0 && <span className="absolute top-11 -left-2.5 text-[12px] font-mono text-black/80 font-black">{i}</span>}
                  </div>
               ))}
            </div>
         </div>
      </div>
    </div>
  );
};

const Spring2DSimulation = ({ params }) => {
  const [t, setT] = useState(0);
  useEffect(() => {
    let animId; let startTime = Date.now();
    const animate = () => { setT((Date.now() - startTime) / 1000); animId = requestAnimationFrame(animate); };
    animate(); return () => cancelAnimationFrame(animId);
  }, [params.massa, params.konstanta]);

  const T_periode = 2 * Math.PI * Math.sqrt(params.massa / params.konstanta);
  const y = 40 * Math.cos((2 * Math.PI / T_periode) * t); 
  const h = (80 + y) / 6;
  const path = `M 50 0 L 50 15 L 30 ${15+h} L 70 ${15+2*h} L 30 ${15+3*h} L 70 ${15+4*h} L 30 ${15+5*h} L 50 ${15+6*h} L 50 ${15+6*h+15}`;

  const chartData = useMemo(() => Array.from({length: 30}).map((_,i) => ({ x: i/10*T_periode, y: Math.cos((2*Math.PI/T_periode) * (i/10*T_periode)) })), [T_periode]);

  return (
    <div className="absolute inset-0 flex flex-col md:flex-row items-center justify-center gap-8 md:gap-16 p-6 z-0 overflow-hidden bg-[var(--bg-base)]">
      <div className="relative w-32 h-64 flex justify-center flex-shrink-0">
         <div className="absolute top-0 w-24 h-4 bg-[var(--border-color)] rounded-b-lg shadow-md z-10"></div>
         <svg className="absolute top-4 w-full h-full overflow-visible" viewBox="0 0 100 200">
            <path d={path} fill="none" stroke="var(--text-muted)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
         </svg>
         <div className="absolute w-14 h-14 bg-gradient-to-br from-[var(--color-accent)] to-[#b45309] border-2 border-white/20 rounded-xl shadow-[0_10px_20px_rgba(0,0,0,0.3)] flex items-center justify-center font-bold text-white z-20 transform -translate-x-1/2"
              style={{ top: `${110 + y}px`, left: '50%' }}>
            {params.massa}kg
         </div>
      </div>
      
      <div className="w-full max-w-sm bg-[var(--bg-panel)] p-6 rounded-3xl shadow-xl border border-[var(--border-color)] backdrop-blur-md">
         <h4 className="text-[var(--color-primary)] font-bold mb-2 text-sm uppercase tracking-wider text-center">Perekam Posisi (y vs t)</h4>
         <LineChartSVG data={chartData} xLabel="waktu (s)" yLabel="Simpangan (y)" colorStr="var(--color-primary)" yMaxScale={1.2} />
      </div>
    </div>
  );
};

const AsasBlack2DSimulation = ({ params, isMixed }) => {
  const { m1, c1, T1, m2, c2, T2 } = params;
  const Tc = (m1*c1*T1 + m2*c2*T2)/(m1*c1 + m2*c2);
  
  const h1 = isMixed ? 0 : Math.min(100, m1 / 5);
  const h2 = isMixed ? 0 : Math.min(100, m2 / 5);
  const hm = isMixed ? Math.min(100, (m1+m2) / 5) : 0;
  
  const getTempColor = (temp) => {
     if(temp > 70) return 'from-rose-500 to-red-600';
     if(temp > 40) return 'from-orange-400 to-amber-600';
     if(temp > 20) return 'from-emerald-400 to-teal-600';
     return 'from-cyan-400 to-blue-600';
  };

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-10 p-6 z-0 overflow-hidden bg-[var(--bg-base)]">
       <div className="flex gap-4 md:gap-12 items-end justify-center w-full max-w-2xl h-64 border-b-[8px] border-[var(--border-color)] pb-2 rounded-b-xl relative">
          
          {/* Flask 1 (Panas) */}
          <div className={`w-20 md:w-28 flex flex-col items-center justify-end h-full transition-opacity duration-1000 ${isMixed ? 'opacity-20' : 'opacity-100'}`}>
             <div className="text-rose-500 font-bold mb-3 text-sm md:text-base bg-[var(--bg-panel)] px-3 py-1 rounded-xl shadow-sm border border-[var(--border-color)]">{T1}°C</div>
             <div className="w-full h-40 border-[6px] border-white/20 border-t-0 rounded-b-3xl relative overflow-hidden bg-black/20 backdrop-blur-sm shadow-inner">
                <div className={`absolute bottom-0 w-full transition-all duration-1000 ease-in-out bg-gradient-to-b ${getTempColor(T1)} opacity-80`} style={{ height: `${h1}%` }}></div>
             </div>
          </div>

          {/* Central Calorimeter (Campuran) */}
          <div className="w-28 md:w-40 flex flex-col items-center justify-end h-full relative z-10">
             <div className={`absolute -top-14 transition-all duration-1000 z-20 ${isMixed ? 'opacity-100 transform translate-y-0' : 'opacity-0 transform translate-y-4'}`}>
                <div className="text-[var(--color-accent)] font-bold text-3xl md:text-4xl bg-[var(--bg-panel)] px-6 py-3 rounded-2xl shadow-[0_10px_30px_rgba(0,0,0,0.5)] border-2 border-[var(--color-accent)]">{Tc.toFixed(1)}°C</div>
             </div>
             <div className="w-full h-48 border-[6px] border-[var(--border-color)] border-t-0 rounded-b-[2.5rem] relative overflow-hidden bg-black/40 shadow-[0_0_30px_rgba(0,0,0,0.3)_inset] backdrop-blur-md">
                <div className={`absolute bottom-0 w-full transition-all duration-[2000ms] ease-[cubic-bezier(0.4,0,0.2,1)] bg-gradient-to-b ${getTempColor(Tc)} opacity-95`} style={{ height: `${hm}%` }}>
                   <div className="absolute top-0 w-full h-3 bg-white/30 rounded-full"></div>
                </div>
             </div>
             <div className="absolute -bottom-8 text-xs font-bold uppercase tracking-widest text-[var(--text-muted)]">Kalorimeter</div>
          </div>

          {/* Flask 2 (Dingin) */}
          <div className={`w-20 md:w-28 flex flex-col items-center justify-end h-full transition-opacity duration-1000 ${isMixed ? 'opacity-20' : 'opacity-100'}`}>
             <div className="text-cyan-500 font-bold mb-3 text-sm md:text-base bg-[var(--bg-panel)] px-3 py-1 rounded-xl shadow-sm border border-[var(--border-color)]">{T2}°C</div>
             <div className="w-full h-40 border-[6px] border-white/20 border-t-0 rounded-b-3xl relative overflow-hidden bg-black/20 backdrop-blur-sm shadow-inner">
                <div className={`absolute bottom-0 w-full transition-all duration-1000 ease-in-out bg-gradient-to-b ${getTempColor(T2)} opacity-90`} style={{ height: `${h2}%` }}></div>
             </div>
          </div>

       </div>
    </div>
  );
};

const Resonansi2DSimulation = ({ params }) => {
  const f = params.frekuensi || 440;
  const L = (params.cepatRambat || 340) / f / 4; 
  
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center p-6 z-0 bg-[var(--bg-darker)]">
      <div className="relative flex flex-col items-center h-80">
        
        {/* Garpu Tala SVG */}
        <div className="mb-4 text-[var(--color-primary)] flex flex-col items-center animate-bounce z-10" style={{animationDuration: `${1000/f * 20}s`}}>
           <svg viewBox="0 0 60 80" className="w-16 h-20 drop-shadow-xl overflow-visible">
              <path d="M 15,0 L 15,40 Q 15,60 30,60 Q 45,60 45,40 L 45,0" fill="none" stroke="var(--color-primary)" strokeWidth="8" strokeLinecap="round" />
              <line x1="30" y1="60" x2="30" y2="80" stroke="var(--color-primary)" strokeWidth="10" strokeLinecap="round" />
              <path d="M 0,10 Q -10,20 0,30 M -10,0 Q -25,20 -10,40 M 60,10 Q 70,20 60,30 M 70,0 Q 85,20 70,40" fill="none" stroke="var(--color-accent)" strokeWidth="3" strokeLinecap="round" className="animate-pulse" />
           </svg>
           <div className="bg-[var(--bg-panel)] px-4 py-1.5 rounded-full border border-[var(--border-color)] text-sm font-bold mt-2 shadow-sm text-[var(--text-main)]">{f} Hz</div>
        </div>

        {/* Tabung Kaca & Air */}
        <div className="w-36 h-64 border-[8px] border-t-0 border-[var(--border-color)] bg-black/30 rounded-b-3xl relative flex items-end shadow-inner overflow-hidden backdrop-blur-sm">
           <div className="w-full bg-gradient-to-t from-blue-500 to-cyan-300 transition-all duration-700 relative opacity-80" style={{height: `${Math.max(0, (0.5 - L)/0.5 * 100)}%`}}>
              <div className="w-full h-3 bg-white/40 top-0 absolute rounded-full"></div>
           </div>
           
           {/* Indikator L */}
           <div className="absolute left-1/2 -translate-x-1/2 top-0 border-l-[3px] border-dashed border-[var(--color-accent)] flex flex-col items-center justify-center transition-all duration-700" style={{height: `${(L/0.5)*100}%`}}>
             <span className="bg-[var(--bg-panel)] px-3 py-1 rounded-xl text-xs font-bold text-[var(--color-accent)] border border-[var(--border-color)] shadow-md whitespace-nowrap z-10">L = {(L*100).toFixed(1)} cm</span>
           </div>
        </div>
      </div>
    </div>
  );
};


// ==========================================
// 4. VANILLA THREE.JS CANVAS WRAPPER (Full Screen & Zoomed)
// ==========================================
const Vanilla3DCanvas = ({ simId, params, onToolClick, theme }) => {
  const mountRef = useRef(null);
  const stateRef = useRef({
    scene: null, camera: null, renderer: null, simGroup: null,
    glassMesh: null, laserLine: null, laserSrc: null, particle: null, 
    string: null, bob: null, pendulum: null, archimedesObj: null,
    box1: null, box2: null, centerOfMass: null, difrBeam: null,
    currentSpeed: 0, periode: 1
  });
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const is3DModule = ['optik_kaca', 'listrik_ohm', 'optik_difraksi', 'mekanika_titik_berat', 'mekanika_ayunan', 'mekanika_archimedes'].includes(simId);
    if (!mountRef.current || !is3DModule) return;
    
    if (stateRef.current.renderer) {
       stateRef.current.renderer.dispose();
       if(mountRef.current.contains(stateRef.current.renderer.domElement)) {
           mountRef.current.removeChild(stateRef.current.renderer.domElement);
       }
    }

    try {
      const width = Math.max(mountRef.current.clientWidth, 1);
      const height = Math.max(mountRef.current.clientHeight, 1);
      
      const scene = new THREE.Scene();
      stateRef.current.scene = scene;

      // CAMERA ZOOMED IN
      const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
      camera.position.set(0, 2, 7.5); 
      camera.lookAt(0, 0.5, 0);
      stateRef.current.camera = camera;

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); 
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      
      // ABSOLUTE FILL CSS
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.position = 'absolute';
      renderer.domElement.style.inset = '0';
      renderer.domElement.style.zIndex = '0';
      
      mountRef.current.appendChild(renderer.domElement);
      stateRef.current.renderer = renderer;

      const ambientLight = new THREE.AmbientLight(theme === 'dark' ? 0xffffff : 0xf0fdf4, 0.7);
      scene.add(ambientLight);
      
      const dirLight1 = new THREE.DirectionalLight(0xfff5e6, 1.2);
      dirLight1.position.set(10, 15, 10);
      dirLight1.castShadow = true;
      scene.add(dirLight1);

      const pointLight = new THREE.PointLight(THEMES[theme || 'dark'].colorAccent, 0.8, 20);
      pointLight.position.set(-2, 4, 3);
      scene.add(pointLight);
      stateRef.current.lights = { ambient: ambientLight, point: pointLight };

      const simGroup = new THREE.Group();
      scene.add(simGroup);
      stateRef.current.simGroup = simGroup;

      if (simId === 'optik_kaca') {
        const glass = new THREE.Mesh(new THREE.BoxGeometry(1, 4, 2), new THREE.MeshStandardMaterial({ color: '#cce6ff', transparent: true, opacity: 0.4, roughness: 0.1 }));
        glass.userData = { toolId: 'kaca' }; glass.castShadow = true; simGroup.add(glass); stateRef.current.glassMesh = glass;

        const laserSrc = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.8, 16), new THREE.MeshStandardMaterial({ color: '#3d2b1f', roughness: 0.8 }));
        laserSrc.position.set(-4, 0, 0); laserSrc.rotation.z = Math.PI / 2; laserSrc.userData = { toolId: 'laser' }; laserSrc.castShadow = true;
        simGroup.add(laserSrc); stateRef.current.laserSrc = laserSrc;

        const laserLine = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#ff2a5f' }));
        simGroup.add(laserLine); stateRef.current.laserLine = laserLine;
      } 
      else if (simId === 'listrik_ohm') {
        simGroup.scale.set(1.2, 1.2, 1.2);
        const base = new THREE.Mesh(new THREE.BoxGeometry(7, 0.2, 3), new THREE.MeshStandardMaterial({ color: '#594a3a', roughness: 0.9 })); base.position.y = -0.5; base.receiveShadow = true; simGroup.add(base);

        const battery = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.2, 32), new THREE.MeshStandardMaterial({ color: '#d95a53', roughness: 0.6 }));
        battery.position.set(-2.5, 0.2, 0); battery.userData = { toolId: 'battery' }; battery.castShadow = true;
        const batTip = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.2, 32), new THREE.MeshStandardMaterial({ color: '#d1d5db', metalness: 0.8 })); batTip.position.y = 0.7; battery.add(batTip); simGroup.add(battery);

        const resistor = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1.8, 16), new THREE.MeshStandardMaterial({ color: '#e0a96d', roughness: 0.7 }));
        resistor.position.set(2.5, 0.2, 0); resistor.rotation.z = Math.PI / 2; resistor.userData = { toolId: 'resistor' }; resistor.castShadow = true;
        simGroup.add(resistor);

        const wire = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-2.5, 0.8, 0), new THREE.Vector3(-2.5, 1.8, 0), new THREE.Vector3(2.5, 1.8, 0), new THREE.Vector3(2.5, 0.8, 0)]), new THREE.LineBasicMaterial({ color: '#8a6a4b' })); simGroup.add(wire);

        const particle = new THREE.Mesh(new THREE.SphereGeometry(0.25), new THREE.MeshBasicMaterial({ color: '#f2c94c' }));
        particle.position.set(0, 1.8, 0); simGroup.add(particle); stateRef.current.particle = particle;
      }
      else if (simId === 'optik_difraksi') {
        const slitGroup = new THREE.Group(); slitGroup.position.set(-2.5, 1, 0);
        const wallMat = new THREE.MeshStandardMaterial({ color: '#35403a', roughness: 0.9 });
        const wTop = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2, 3), wallMat); wTop.position.y = 1.2; wTop.castShadow = true;
        const wBot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2, 3), wallMat); wBot.position.y = -1.2; wBot.castShadow = true;
        slitGroup.add(wTop, wBot); slitGroup.userData = { toolId: 'celah' }; simGroup.add(slitGroup);

        const screen = new THREE.Mesh(new THREE.BoxGeometry(0.2, 5, 4), new THREE.MeshStandardMaterial({ color: '#f0f4f2', roughness: 1 }));
        screen.position.set(3, 1, 0); screen.userData = { toolId: 'layar' }; screen.receiveShadow = true; simGroup.add(screen);
        
        const beamGroup = new THREE.Group();
        for(let i=0; i<3; i++) {
           const plane = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 0.1 + i*1.5), new THREE.MeshBasicMaterial({ color: '#5dade2', transparent: true, opacity: 0.15 - i*0.04, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
           plane.position.set(0.25, 1, 0); plane.rotation.x = Math.PI/2;
           beamGroup.add(plane);
        }
        simGroup.add(beamGroup); stateRef.current.difrBeam = beamGroup;
      }
      else if (simId === 'mekanika_titik_berat') {
        const mat1 = new THREE.MeshStandardMaterial({ color: '#dca754', transparent: true, opacity: 0.9, roughness: 0.5 });
        const mat2 = new THREE.MeshStandardMaterial({ color: '#6da380', transparent: true, opacity: 0.9, roughness: 0.5 });
        const box1 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.4), mat1); box1.userData = { toolId: 'balok1' }; box1.castShadow = true; stateRef.current.box1 = box1;
        const box2 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.4), mat2); box2.userData = { toolId: 'balok2' }; box2.castShadow = true; stateRef.current.box2 = box2;
        const center = new THREE.Mesh(new THREE.SphereGeometry(0.25), new THREE.MeshStandardMaterial({ color: '#e55b5b' }));
        stateRef.current.centerOfMass = center; simGroup.add(box1, box2, center);
      }
      else if (simId === 'mekanika_ayunan') {
        const support = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.3, 1), new THREE.MeshStandardMaterial({ color: '#594a3a' })); support.position.set(0, 3, 0); support.castShadow = true;
        const pivot = new THREE.Mesh(new THREE.SphereGeometry(0.15), new THREE.MeshStandardMaterial({ color: '#c1d4c3' })); pivot.position.set(0, 2.9, 0);
        const pendulum = new THREE.Group(); pendulum.position.set(0, 2.9, 0);
        const string = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1), new THREE.MeshStandardMaterial({ color: '#e1e9db' })); string.userData = { toolId: 'tali' }; string.castShadow = true; stateRef.current.string = string;
        const bob = new THREE.Mesh(new THREE.SphereGeometry(0.4), new THREE.MeshStandardMaterial({ color: '#e39832', roughness: 0.3 })); bob.userData = { toolId: 'beban' }; bob.castShadow = true; stateRef.current.bob = bob;
        pendulum.add(string, bob); stateRef.current.pendulum = pendulum; simGroup.add(support, pivot, pendulum);
      }
      else if (simId === 'mekanika_archimedes') {
        const tankMat = new THREE.MeshStandardMaterial({ color: '#a8d5e2', transparent: true, opacity: 0.2, roughness: 0.1, side: THREE.DoubleSide });
        const tank = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.2, 4.2), tankMat); tank.position.y = 0.5;
        const waterMat = new THREE.MeshStandardMaterial({ color: '#5dade2', transparent: true, opacity: 0.6 });
        const water = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 4), waterMat); water.position.y = 0.5; water.userData = { toolId: 'air' };
        const obj = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.2), new THREE.MeshStandardMaterial({ color: '#e39832' })); obj.castShadow = true; stateRef.current.archimedesObj = obj;
        simGroup.add(tank, water, obj);
      }

      const raycaster = new THREE.Raycaster();
      const mouse = new THREE.Vector2();
      let isDragging = false;
      let prevMouse = { x: 0, y: 0 };

      const dom = renderer.domElement;
      const getHitObject = (e) => {
        const rect = dom.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects(simGroup.children, true);
        if(intersects.length > 0) {
          let obj = intersects[0].object;
          while(obj && !obj.userData?.toolId) obj = obj.parent;
          return obj;
        }
        return null;
      };

      const onClick = (e) => {
        if(isDragging) return;
        const obj = getHitObject(e);
        if(obj && obj.userData?.toolId) onToolClick(String(obj.userData.toolId), e);
      };

      const onMouseDown = (e) => { 
        isDragging = false; 
        prevMouse = { x: e.touches ? e.touches[0].clientX : e.clientX, y: e.touches ? e.touches[0].clientY : e.clientY }; 
      };
      const onMouseMove = (e) => {
        if (e.buttons === 1 || e.touches) {
          isDragging = true;
          const clientX = e.touches ? e.touches[0].clientX : e.clientX;
          const clientY = e.touches ? e.touches[0].clientY : e.clientY;
          simGroup.rotation.y += (clientX - prevMouse.x) * 0.01;
          simGroup.rotation.x += (clientY - prevMouse.y) * 0.01;
          simGroup.rotation.x = Math.max(-Math.PI/6, Math.min(Math.PI/6, simGroup.rotation.x));
          prevMouse = { x: clientX, y: clientY };
        }
      };
      
      dom.addEventListener('click', onClick); 
      dom.addEventListener('mousedown', onMouseDown); 
      dom.addEventListener('mousemove', onMouseMove);
      dom.addEventListener('touchstart', onMouseDown, {passive: true}); 
      dom.addEventListener('touchmove', onMouseMove, {passive: true});

      const updateSize = () => {
        if(!mountRef.current || !stateRef.current.renderer || !stateRef.current.camera) return;
        const w = Math.max(mountRef.current.clientWidth, 1);
        const h = Math.max(mountRef.current.clientHeight, 1);
        if(w === 1 && h === 1) return;
        stateRef.current.camera.aspect = w / h;
        stateRef.current.camera.updateProjectionMatrix();
        stateRef.current.renderer.setSize(w, h, false);
      };
      
      let resObs;
      if (typeof ResizeObserver !== 'undefined') {
        resObs = new ResizeObserver(updateSize);
        resObs.observe(mountRef.current);
      } else {
        window.addEventListener('resize', updateSize);
        updateSize();
      }

      const clock = new THREE.Clock();
      let animId;
      const animate = () => {
        animId = requestAnimationFrame(animate);
        const t = clock.getElapsedTime();

        if (simId === 'listrik_ohm' && stateRef.current.particle) stateRef.current.particle.position.y = 1.8 + Math.sin(t * stateRef.current.currentSpeed * 5) * 0.1;
        if (simId === 'mekanika_ayunan' && stateRef.current.pendulum) stateRef.current.pendulum.rotation.z = 0.3 * Math.sin(2 * Math.PI * t / stateRef.current.periode);
        if (simId === 'optik_difraksi' && stateRef.current.difrBeam) {
            stateRef.current.difrBeam.children.forEach(child => {
               if(child.material) child.material.opacity = 0.1 + Math.sin(t*5)*0.03;
            });
        }

        stateRef.current.renderer.render(stateRef.current.scene, stateRef.current.camera);
      };
      animate();

      return () => {
        if (resObs) resObs.disconnect();
        else window.removeEventListener('resize', updateSize);
        dom.removeEventListener('click', onClick); dom.removeEventListener('mousedown', onMouseDown); dom.removeEventListener('mousemove', onMouseMove);
        dom.removeEventListener('touchstart', onMouseDown); dom.removeEventListener('touchmove', onMouseMove);
        cancelAnimationFrame(animId);
      };
    } catch (error) {
      console.error('3D Initialization Error:', error);
      setHasError(true);
    }
  }, [simId]); 

  useEffect(() => {
     try {
         const activeTheme = THEMES[theme] || THEMES['dark'];
         const { scene, lights } = stateRef.current;
         if (!scene) return;
         scene.background = null; 
         if (scene.fog && scene.fog.color) scene.fog.color.set(activeTheme.bgBase);
         if (lights) {
            if (lights.ambient && lights.ambient.color) {
               lights.ambient.color.set(theme === 'dark' ? 0xffffff : 0xf0fdf4);
            }
            if (lights.point && lights.point.color) {
               lights.point.color.set(activeTheme.colorAccent);
            }
         }
     } catch (e) { console.warn("Theme transition suspended", e); }
  }, [theme]);

  useEffect(() => {
    try {
      if (simId === 'optik_kaca' && stateRef.current.laserLine) {
        const { angle, thickness, nGlass } = params;
        const angleRad = (angle * Math.PI) / 180;
        const angleRefRad = Math.asin((1.0 / nGlass) * Math.sin(angleRad));
        const hitX = -thickness / 2; const hitY = hitX * Math.tan(angleRad);
        const exitX = thickness / 2; const exitY = hitY - (thickness * Math.tan(angleRefRad));
        const endX = 4; const endY = exitY + ((endX - exitX) * Math.tan(angleRad));

        stateRef.current.laserLine.geometry.setFromPoints([
          new THREE.Vector3(-4, hitY + (-4 - hitX) * Math.tan(angleRad), 0),
          new THREE.Vector3(hitX, hitY, 0), new THREE.Vector3(exitX, exitY, 0), new THREE.Vector3(endX, endY, 0)
        ]);
        if(stateRef.current.laserSrc) {
           stateRef.current.laserSrc.position.y = hitY + (-4 - hitX) * Math.tan(angleRad);
           stateRef.current.laserSrc.rotation.x = angleRad; 
        }
        if(stateRef.current.glassMesh) stateRef.current.glassMesh.scale.x = thickness;
      } 
      else if (simId === 'listrik_ohm') {
        stateRef.current.currentSpeed = params.voltage / params.resistance;
      }
      else if (simId === 'optik_difraksi') {
         if (stateRef.current.difrBeam) {
            const spread = (params.lambda * 1e-9 * params.jarakLayar) / (params.slitWidth * 1e-3) * 50; 
            stateRef.current.difrBeam.children.forEach((plane, i) => {
               plane.scale.set(1, spread * (1 + i*0.2), 1);
               if(plane.material && plane.material.color) plane.material.color.setHSL((700 - params.lambda)/300 * 0.8, 1, 0.5);
            });
         }
      }
      else if (simId === 'mekanika_titik_berat') {
        const { x1, y1, w1, h1, x2, y2, w2, h2 } = params;
        const s = 0.3; 
        if(stateRef.current.box1) { stateRef.current.box1.scale.set(w1*s, h1*s, 1); stateRef.current.box1.position.set((x1 + w1/2)*s - 1.5, (y1 + h1/2)*s - 1.5, 0); }
        if(stateRef.current.box2) { stateRef.current.box2.scale.set(w2*s, h2*s, 1); stateRef.current.box2.position.set((x2 + w2/2)*s - 1.5, (y2 + h2/2)*s - 1.5, 0); }
        if(stateRef.current.centerOfMass) {
           const A1 = w1*h1; const A2 = w2*h2;
           stateRef.current.centerOfMass.position.set(((A1*(x1+w1/2) + A2*(x2+w2/2)) / (A1+A2))*s - 1.5, ((A1*(y1+h1/2) + A2*(y2+h2/2)) / (A1+A2))*s - 1.5, 0.3);
        }
      }
      else if (simId === 'mekanika_ayunan') {
        const { panjang, gravitasi } = params;
        stateRef.current.periode = 2 * Math.PI * Math.sqrt(panjang / gravitasi);
        if(stateRef.current.string) { stateRef.current.string.scale.y = panjang * 2; stateRef.current.string.position.y = -panjang; }
        if(stateRef.current.bob) { stateRef.current.bob.position.y = -panjang * 2; }
      }
      else if (simId === 'mekanika_archimedes') {
        const { massa, volume, rhoFluida } = params;
        const W = massa * 9.8;
        const Fa = rhoFluida * 9.8 * volume;
        const tenggelam = W > Fa;
        if(stateRef.current.archimedesObj) {
           stateRef.current.archimedesObj.position.y = tenggelam ? -0.4 : 1.4;
           if(stateRef.current.archimedesObj.material && stateRef.current.archimedesObj.material.color) {
              stateRef.current.archimedesObj.material.color.setHex(tenggelam ? 0x8a6a4b : 0xeab308);
           }
        }
      }
    } catch (e) {
      console.warn('Parameter sync error:', e);
    }
  }, [params, simId]);

  if (hasError) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-[var(--bg-darker)] text-[var(--text-main)] p-4 z-10">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 mx-auto mb-3 text-rose-500" />
          <p className="font-bold">Visualisasi 3D gagal dimuat.</p>
          <p className="text-sm opacity-70">Silakan periksa dukungan WebGL perangkat Anda.</p>
        </div>
      </div>
    );
  }

  return <div ref={mountRef} className="absolute inset-0 cursor-grab active:cursor-grabbing z-0" />;
};

// ==========================================
// 6. MAIN VIEWS
// ==========================================
const AuthScreen = ({ onLogin, theme }) => {
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const { play } = useSound(true);

  const handleLogin = async () => {
    if (!name.trim()) {
      setErrorMsg("Identitas penjelajah wajib diisi sebelum membuka portal.");
      play('error'); return;
    }
    setErrorMsg(''); setLoading(true); play('click');
    try {
      const cred = await signInAnonymously(auth);
      const userRef = doc(db, 'artifacts', appId, 'users', cred.user.uid, 'profile', 'data');
      await setDoc(userRef, { name: name.trim(), completedExps: [], joinedAt: serverTimestamp() }, { merge: true });
      play('success'); onLogin();
    } catch (error) { setErrorMsg("Gagal merajut mantra koneksi. Coba lagi."); } finally { setLoading(false); }
  };

  const handleGoogleLogin = async () => {
    setLoading(true); setErrorMsg(''); play('click');
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const userRef = doc(db, 'artifacts', appId, 'users', result.user.uid, 'profile', 'data');
      const docSnap = await getDoc(userRef);
      if (!docSnap.exists()) await setDoc(userRef, { name: String(result.user.displayName || 'Penjelajah'), completedExps: [], joinedAt: serverTimestamp() }, { merge: true });
      play('success'); if (onLogin) onLogin();
    } catch (error) {
      play('error');
      if (error.code === 'auth/unauthorized-domain' || error.message.includes('unauthorized-domain')) {
          try {
            const cred = await signInAnonymously(auth);
            const userRef = doc(db, 'artifacts', appId, 'users', cred.user.uid, 'profile', 'data');
            await setDoc(userRef, { name: name.trim() || 'Penjelajah (Mode Darurat)', completedExps: [], joinedAt: serverTimestamp() }, { merge: true });
            play('success'); if (onLogin) onLogin();
          } catch (fallbackError) { setErrorMsg("Gagal melakukan login darurat."); }
      } else { setErrorMsg("Gagal melakukan verifikasi akun Google."); }
    } finally { setLoading(false); }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[100dvh] w-full py-12 px-4 sm:px-6 relative z-10 scroll-smooth">
      <Card className="max-w-md w-full text-center relative overflow-hidden shadow-2xl border-2 my-auto animate-[fadeIn_0.8s_ease-out]">
        <div className="absolute -top-20 -right-20 w-48 h-48 bg-[var(--color-primary)] rounded-full blur-[4rem] opacity-20 pointer-events-none"></div>
        <div className="absolute -bottom-20 -left-20 w-48 h-48 bg-[var(--color-accent)] rounded-full blur-[4rem] opacity-20 pointer-events-none"></div>
        
        <div className="mb-8 mx-auto flex items-center justify-center w-24 h-24 bg-[var(--bg-darker)] rounded-full border-4 border-[var(--color-primary)] text-5xl shadow-[0_0_30px_var(--shadowGlow)] animate-[bounce_4s_infinite]">🦋</div>
        <h1 className="text-4xl font-bold mb-1 text-[var(--color-accent)] font-serif tracking-tight drop-shadow-md">Lab Sang Surya</h1>
        <h2 className="text-xs uppercase tracking-[0.2em] mb-12 text-[var(--color-primary)] font-bold opacity-80">Enchanted Edition</h2>
        
        <div className="mb-8 space-y-2 text-left relative z-10">
          <label className="block text-xs font-bold text-[var(--text-main)] opacity-70 uppercase tracking-wider ml-2">Ketikkan Identitasmu</label>
          <input 
            type="text" placeholder="Cth: Albert Einstein..."
            className="w-full bg-[var(--bg-darker)] border-2 border-[var(--border-color)] rounded-2xl px-5 py-4 text-sm text-[var(--text-main)] focus:outline-none focus:border-[var(--color-primary)] transition-all placeholder:opacity-40 shadow-inner"
            value={name} onChange={(e) => { setName(e.target.value); setErrorMsg(''); }}
          />
          {errorMsg && <p className="text-rose-500 text-xs font-bold mt-2 ml-2 flex items-center gap-1 animate-[fadeIn_0.3s_ease-out]"><AlertCircle className="w-3 h-3 flex-shrink-0"/> {String(errorMsg)}</p>}
        </div>

        <Button onClick={handleLogin} disabled={loading || !name.trim()} className="w-full py-4 text-base tracking-wide rounded-2xl shadow-xl z-10 relative">
          {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Wand2 className="w-5 h-5" />}
          {loading ? 'Membuka Portal...' : 'Masuk ke Hutan Ajaib'}
        </Button>

        <div className="relative my-8 z-10">
          <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-[var(--border-color)] opacity-50"></div></div>
          <div className="relative flex justify-center text-[10px] font-bold"><span className="bg-[var(--bg-panel)] px-4 text-[var(--text-main)] opacity-50 uppercase tracking-[0.2em]">Atau Alternatif</span></div>
        </div>

        <Button onClick={handleGoogleLogin} disabled={loading} variant="outline" className="w-full py-3.5 rounded-2xl text-sm border-2 z-10 relative">
          {loading ? 'Memproses Identitas...' : 'Lanjutkan dengan Google'}
        </Button>
      </Card>
    </div>
  );
};

const Dashboard = ({ user, setView, setActiveSim }) => {
  const [profile, setProfile] = useState({ name: 'Penjelajah', completedExps: [] });
  const [history, setHistory] = useState([]);
  const [selectedExp, setSelectedExp] = useState(null); 
  const { play } = useSound(true);

  useEffect(() => {
    if (!user) return;
    const profileRef = doc(db, 'artifacts', appId, 'users', user.uid, 'profile', 'data');
    const unsubProfile = onSnapshot(profileRef, (docSnap) => {
      if (docSnap.exists()) setProfile(docSnap.data());
      else setDoc(profileRef, { name: String(user.displayName || 'Penjelajah'), completedExps: [] });
    });

    const historyRef = collection(db, 'artifacts', appId, 'users', user.uid, 'experiments');
    const unsubHistory = onSnapshot(query(historyRef), (snapshot) => {
      const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.timestamp?.toMillis() || 0) - (a.timestamp?.toMillis() || 0));
      setHistory(docs); 
    });

    return () => { unsubProfile(); unsubHistory(); };
  }, [user]);

  const handleDeleteExp = async (expId) => {
    play('error');
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'experiments', expId));
      setSelectedExp(null);
    } catch (err) {
      console.error(err);
    }
  };

  const completedCount = profile.completedExps?.length || 0;
  const progress = Math.min((completedCount / 10) * 100, 100);

  return (
    <div className="flex-1 w-full bg-transparent text-[var(--text-main)] p-4 md:p-8 overflow-y-auto relative z-10 scroll-smooth">
      <div className="max-w-7xl mx-auto space-y-8 pb-10 animate-[fadeIn_0.5s_ease-out]">
        <header className="flex flex-col md:flex-row justify-between items-center gap-6 bg-[var(--bg-panel)] p-6 md:p-8 rounded-[2.5rem] border-2 border-[var(--border-color)] shadow-xl relative overflow-hidden backdrop-blur-xl">
          <div className="absolute right-0 top-0 w-64 h-full bg-gradient-to-l from-[var(--color-primary)]/10 to-transparent pointer-events-none"></div>
          <div className="flex items-center gap-5 z-10 w-full md:w-auto">
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-[1.5rem] bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-accent)] flex items-center justify-center text-3xl md:text-4xl shadow-lg transform rotate-3 flex-shrink-0 border-2 border-[var(--bg-panel)]">🧙</div>
            <div className="min-w-0">
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight truncate font-serif text-[var(--color-primary)]">Halo, {String(profile.name)}!</h1>
              <p className="text-[var(--color-accent)] font-bold text-sm flex items-center gap-1.5 mt-1 tracking-wide"><Leaf className="w-4 h-4" /> Peneliti Lab</p>
            </div>
          </div>
          
          <div className="flex-1 max-w-md w-full mx-4 z-10 bg-[var(--bg-darker)] p-4 md:p-5 rounded-3xl border border-[var(--border-color)] shadow-inner">
            <div className="flex justify-between text-[10px] md:text-xs mb-3 font-bold opacity-80 uppercase tracking-widest text-[var(--text-main)]">
              <span>Progres Penelitian</span>
              <span className="text-[var(--color-accent)]">{completedCount} / 10 Selesai</span>
            </div>
            <div className="w-full bg-[var(--bg-panel)] rounded-full h-4 border border-[var(--border-color)] overflow-hidden shadow-inner relative">
              <div className="bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-accent)] h-full rounded-full transition-all duration-1000 ease-out relative" style={{ width: `${progress}%` }}>
                <div className="absolute inset-0 bg-white/20 w-full h-full animate-[pulse_2s_ease-in-out_infinite]"></div>
              </div>
            </div>
          </div>
          
          <div className="flex z-10 w-full md:w-auto mt-4 md:mt-0">
            <Button variant="danger" onClick={() => { play('click'); signOut(auth); }} className="px-6 py-3 rounded-2xl w-full md:w-auto shadow-lg"><LogOut className="w-4 h-4" /> Keluar</Button>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          <div className="lg:col-span-2 space-y-6">
            <h2 className="text-2xl font-bold font-serif text-[var(--color-accent)] border-b-2 border-[var(--border-color)] pb-3 flex items-center gap-3">
              <BookOpen className="w-7 h-7" /> Peta Eksperimen
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {SIMULATIONS.map(sim => {
                const Icon = sim.icon;
                const isCompleted = profile.completedExps?.includes(sim.id);
                return (
                  <div key={sim.id} className={`group bg-[var(--bg-panel)] rounded-[2rem] border-2 border-[var(--border-color)] transition-all duration-500 p-6 flex flex-col justify-between shadow-lg relative overflow-hidden backdrop-blur-md ${sim.isReady ? 'cursor-pointer hover:border-[var(--color-primary)] hover:shadow-2xl hover:-translate-y-2' : 'opacity-70 grayscale'}`} onClick={() => { if(sim.isReady) { play('click'); setActiveSim(sim); setView('simulation'); }}}>
                    {isCompleted && <div className="absolute top-4 right-4 text-emerald-500"><CheckCircle2 className="w-6 h-6"/></div>}
                    <div className={`absolute -right-8 -top-8 w-32 h-32 rounded-full opacity-20 transition-transform duration-700 group-hover:scale-[2] ${String(sim.color).split(' ')[0]}`}></div>
                    <div className="relative z-10">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-5 border-2 shadow-md transition-transform duration-500 group-hover:rotate-12 ${String(sim.color)}`}><Icon className="w-7 h-7" /></div>
                      <h3 className="font-bold text-xl mb-1.5 leading-tight text-[var(--text-main)] group-hover:text-[var(--color-primary)] transition-colors font-serif">{String(sim.title)}</h3>
                      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--text-main)] opacity-50 mb-6">{String(sim.category)}</p>
                    </div>
                    <div className="relative z-10">
                      {sim.isReady ? (
                         <div className="flex items-center text-sm font-bold text-[var(--color-primary)] opacity-0 group-hover:opacity-100 transition-all transform translate-x-[-15px] group-hover:translate-x-0 bg-[var(--bg-darker)] py-2 px-4 rounded-xl border border-[var(--border-color)] w-max">Buka Gulungan →</div>
                      ) : (
                        <div className="text-xs inline-block px-4 py-2 rounded-xl bg-[var(--bg-darker)] text-[var(--text-main)] opacity-60 border border-[var(--border-color)] font-bold">Tersegel...</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-8 flex flex-col sticky top-8">
            <SafetyRules />
            
            <Card className="border-t-8 border-t-[var(--color-primary)] flex-1 flex flex-col min-h-[400px]">
              <h2 className="text-xl font-bold font-serif text-[var(--color-accent)] mb-5 flex items-center gap-2 border-b-2 border-[var(--border-color)] pb-3">
                 <PenTool className="w-5 h-5" /> Catatan Perjalanan
              </h2>
              {history.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center opacity-40 space-y-3">
                   <BookOpen className="w-12 h-12" />
                   <p className="text-sm font-bold tracking-wide text-center">Buku ini masih kosong.<br/>Catat eksperimen pertamamu!</p>
                </div>
              ) : (
                <div className="space-y-3 flex-1 overflow-y-auto max-h-[500px] pr-2 scroll-smooth">
                  {history.map(exp => {
                    const simInfo = SIMULATIONS.find(s=>s.id === exp.simId);
                    const ExpIcon = simInfo?.icon || Target;
                    
                    let dateStr = 'Baru saja';
                    if (exp.timestamp?.toDate) { 
                       dateStr = new Date(exp.timestamp.toDate()).toLocaleString('id-ID', {day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute:'2-digit'}); 
                    } 
                    
                    return (
                      <div key={String(exp.id)} onClick={() => { play('tab'); setSelectedExp(exp); }} className={`bg-[var(--bg-darker)] p-4 rounded-2xl border border-[var(--border-color)] text-sm flex flex-col cursor-pointer group hover:bg-[var(--bg-panel)] transition-colors shadow-sm hover:shadow-md`}>
                        <div className="flex gap-4 items-center w-full">
                           <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border-2 shadow-inner ${simInfo?.color ? String(simInfo.color) : 'bg-gray-100 text-gray-500'}`}>
                              <ExpIcon className="w-6 h-6" />
                           </div>
                           <div className="flex-1 min-w-0">
                             <div className="font-bold text-[var(--text-main)] truncate text-base group-hover:text-[var(--color-primary)] transition-colors">{String(simInfo?.title || exp.simId)}</div>
                             <div className="text-[10px] uppercase tracking-wider font-bold opacity-50 text-[var(--text-main)] mt-1">{dateStr}</div>
                           </div>
                           <div className={`text-[var(--color-accent)]`}><Play className="w-5 h-5 opacity-50 group-hover:opacity-100 transition-opacity"/></div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </Card>
          </div>
        </div>

        {/* Modal Riwayat Ekperimen */}
        {selectedExp && (
            <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setSelectedExp(null)}>
              <div className="bg-[var(--bg-panel)] p-6 md:p-8 rounded-[2.5rem] border-2 border-[var(--color-primary)] shadow-[0_20px_50px_rgba(0,0,0,0.5)] max-w-md w-full animate-[fadeIn_0.2s_ease-out]" onClick={e => e.stopPropagation()}>
                 <div className="flex justify-between items-center mb-5 border-b border-[var(--border-color)] pb-4">
                    <h3 className="text-xl font-bold text-[var(--color-primary)] font-serif flex items-center gap-2"><BookOpen className="w-5 h-5"/> Detail Eksperimen</h3>
                    <button onClick={() => setSelectedExp(null)} className="p-1.5 rounded-full bg-[var(--bg-darker)] text-rose-500 hover:scale-110 transition-transform"><X className="w-5 h-5"/></button>
                 </div>
                 
                 <div className="space-y-4 mb-8 text-[var(--text-main)]">
                    <div className="bg-[var(--bg-darker)] p-5 rounded-2xl border border-[var(--border-color)] shadow-inner">
                       <p className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest mb-3 border-b border-[var(--border-color)] pb-2">Parameter Data Tersimpan:</p>
                       <div className="grid grid-cols-2 gap-2 text-xs">
                          {Object.entries(selectedExp.params || {}).map(([key, val]) => (
                             <div key={key} className={`bg-[var(--bg-panel)] px-3 py-2 rounded-lg shadow-sm border border-[var(--border-color)] ${Array.isArray(val) ? 'col-span-2' : 'truncate'}`}>
                                <span className="opacity-70 capitalize block text-[10px] mb-1">{key.replace(/([A-Z])/g, ' $1').trim()}:</span> 
                                <strong className="text-[var(--color-accent)] whitespace-normal break-words text-sm">{Array.isArray(val) ? val.join(', ') : String(val)}</strong>
                             </div>
                          ))}
                       </div>
                    </div>
                 </div>

                 <div className="flex gap-3 w-full">
                    <Button 
                       onClick={() => { 
                          play('success'); 
                          const simInfo = SIMULATIONS.find(s=>s.id === selectedExp.simId);
                          setActiveSim({ ...simInfo, savedParams: selectedExp.params }); 
                          setView('simulation'); 
                       }} 
                       className="flex-1 py-4 text-sm"
                    >
                       <RefreshCw className="w-5 h-5"/> Buka Kembali di Lab
                    </Button>
                    <Button 
                       variant="danger"
                       onClick={() => handleDeleteExp(selectedExp.id)}
                       className="py-4 px-5"
                       title="Hapus Catatan"
                    >
                       <Trash2 className="w-5 h-5"/>
                    </Button>
                 </div>
              </div>
            </div>
        )}

      </div>
    </div>
  );
};

const SimulationView = ({ user, sim, setView, theme, soundEnabled }) => {
  const defaultParams = {
    optik_kaca: { angle: 30, thickness: 2, nGlass: 1.5 },
    optik_difraksi: { lambda: 550, slitWidth: 0.5, jarakLayar: 1 },
    mekanika_titik_berat: { x1: 2, y1: 0, w1: 4, h1: 6, x2: 2, y2: 6, w2: 6, h2: 2 },
    mekanika_pengukuran: { hasil: [], objType: 'balok' },
    mekanika_ayunan: { panjang: 1, gravitasi: 9.8 },
    mekanika_archimedes: { massa: 5, volume: 0.002, rhoFluida: 1000 },
    mekanika_pegas: { massa: 2, konstanta: 50 },
    listrik_ohm: { voltage: 12, resistance: 10 },
    kalor_asas_black: { m1: 200, T1: 80, c1: 1, m2: 200, T2: 20, c2: 1 },
    akustik_resonansi: { frekuensi: 440, cepatRambat: 340 }
  };

  const [params, setParams] = useState(sim.savedParams || defaultParams[sim.id] || {});
  const [isSaving, setIsSaving] = useState(false);
  const [tooltip, setTooltip] = useState({ visible: false, text: '', x: 0, y: 0 });
  const [aiQuestion, setAiQuestion] = useState("");
  const [aiResponse, setAiResponse] = useState("");
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isMixed, setIsMixed] = useState(false); 
  const [isMeasuring, setIsMeasuring] = useState(false);
  const [profile, setProfile] = useState({ completedExps: [] });
  
  const [suryaState, setSuryaState] = useState('idle');
  const [suryaDialog, setSuryaDialog] = useState("Selamat datang! Anda dapat memutar area simulasi dengan sentuhan/mouse. Atur parameter fisikanya di panel kiri.");
  const { play } = useSound(soundEnabled);
  const [lastInteractionTime, setLastInteractionTime] = useState(Date.now());

  useEffect(() => {
    if (!user) return;
    const profileRef = doc(db, 'artifacts', appId, 'users', user.uid, 'profile', 'data');
    const unsub = onSnapshot(profileRef, (docSnap) => {
      if (docSnap.exists()) setProfile(docSnap.data());
    });
    return () => unsub();
  }, [user]);

  useEffect(() => {
    if (!suryaDialog) return;
    let t = setTimeout(() => setSuryaDialog(""), 7000);
    return () => clearTimeout(t);
  }, [suryaDialog]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (Date.now() - lastInteractionTime > 25000 && suryaState === 'idle') {
        setSuryaDialog("Hmm.. Apakah kamu butuh bantuan? Coba baca teori atau tanyakan padaku di panel AI.");
        setSuryaState('talking');
        setTimeout(() => setSuryaState('idle'), 4000);
        setLastInteractionTime(Date.now());
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [suryaState, lastInteractionTime]);

  const handleParamChange = (key, value) => { 
    setParams(prev => ({ ...prev, [key]: value })); 
    setIsMixed(false); 
    play('slide'); 
    setLastInteractionTime(Date.now());
  };
  
  const handleToolClick = (toolId, e) => {
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    setTooltip({ visible: true, text: TOOL_DESCRIPTIONS[toolId], x: clientX, y: clientY });
    setTimeout(() => setTooltip(prev => ({ ...prev, visible: false })), 4000);
    play('pop');
  };

  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true); setSuryaState('talking'); setSuryaDialog("Mencatat hasil observasi... Data disalurkan ke perpustakaan sihir!");
    play('click');
    try {
      await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'experiments'), { simId: sim.id, params, timestamp: serverTimestamp(), pointsEarned: 10 });
      const profileRef = doc(db, 'artifacts', appId, 'users', user.uid, 'profile', 'data');
      const profileSnap = await getDoc(profileRef);
      if (profileSnap.exists()) {
          let exps = profileSnap.data().completedExps || [];
          if(!exps.includes(sim.id)) exps.push(sim.id);
          await updateDoc(profileRef, { completedExps: exps });
      }
      setSuryaDialog("Catatan berhasil diamankan! Penelitianmu semakin lengkap.");
      play('success');
    } catch (error) {
      setSuryaDialog("Waduh, ada gangguan koneksi. Catatan gagal disimpan.");
    } finally {
      setTimeout(() => setSuryaState('idle'), 4000); setIsSaving(false);
    }
  };

  const handleAskSurya = async () => {
    if(!aiQuestion.trim() || isAiLoading) return;
    setIsAiLoading(true); setSuryaState('talking'); setSuryaDialog("Tunggu sebentar, saya buka kitab fisikanya...");
    play('click');
    const response = await callGeminiAI(`Konteks Eksperimen: ${sim.title}. Pertanyaan Siswa: "${aiQuestion}"`);
    setAiResponse(response); setIsAiLoading(false); setSuryaDialog("Aha! Saya menemukan jawabannya. Silakan cek panel obrolan kita.");
    setTimeout(() => setSuryaState('idle'), 3000);
  };

  const ohmChartData = useMemo(() => {
    if(sim.id !== 'listrik_ohm') return [];
    const data = [];
    for(let v=0; v<=24; v+=2) {
      data.push({ x: v, y: v / params.resistance });
    }
    return data;
  }, [params.resistance, sim.id]);

  const renderControls = () => {
    switch (sim.id) {
      case 'optik_kaca':
        return (
          <>
            <Slider label="Sudut Datang (θ₁)" value={params.angle} min={0} max={80} step={1} unit="°" onChange={(v) => handleParamChange('angle', parseFloat(v))} />
            <Slider label="Tebal Kaca (d)" value={params.thickness} min={1} max={5} step={0.1} unit="cm" onChange={(v) => handleParamChange('thickness', parseFloat(v))} />
            <Slider label="Indeks Bias (n₂)" value={params.nGlass} min={1.1} max={2.5} step={0.1} unit="" onChange={(v) => handleParamChange('nGlass', parseFloat(v))} />
            <ResultBox title="Kalkulasi Otomatis">
              <div className="flex justify-between border-b border-[var(--border-color)] pb-3 mb-3">
                <span>Sudut Bias <MathInline>θ₂</MathInline></span>
                <span className="font-bold text-[var(--color-primary)] text-right">{(Math.asin(1/params.nGlass * Math.sin(params.angle*Math.PI/180))*180/Math.PI).toFixed(2)}°</span>
              </div>
              <div className="flex justify-between items-center">
                 <span>Pergeseran <MathInline>t</MathInline></span>
                 <span className="font-bold text-[var(--color-accent)] text-right text-xl bg-[var(--bg-panel)] px-3 py-1 rounded-lg border border-[var(--border-color)] shadow-sm">{(((params.thickness * Math.sin((params.angle * Math.PI / 180) - Math.asin((1 / params.nGlass) * Math.sin(params.angle * Math.PI / 180)))) / Math.cos(Math.asin((1 / params.nGlass) * Math.sin(params.angle * Math.PI / 180))))).toFixed(2)} cm</span>
              </div>
            </ResultBox>
          </>
        );
      case 'listrik_ohm':
        return (
          <>
            <Slider label="Tegangan Baterai (V)" value={params.voltage} min={1} max={24} step={1} unit="V" onChange={(v) => handleParamChange('voltage', parseFloat(v))} />
            <Slider label="Hambatan Resistor (R)" value={params.resistance} min={1} max={50} step={1} unit="Ω" onChange={(v) => handleParamChange('resistance', parseFloat(v))} />
            <ResultBox title="Kalkulasi Arus (I)">
              <div className="text-3xl text-center py-2 font-bold text-[var(--color-accent)]">I = {(params.voltage/params.resistance).toFixed(2)} A</div>
              <LineChartSVG data={ohmChartData} xLabel="Volt (V)" yLabel="Ampere (I)" colorStr="var(--color-accent)" yMaxScale={24} isOhm={true} />
            </ResultBox>
          </>
        );
      case 'optik_difraksi':
        return (
          <>
            <Slider label="P. Gelombang (λ)" value={params.lambda} min={400} max={700} step={10} unit="nm" onChange={(v) => handleParamChange('lambda', parseFloat(v))} />
            <Slider label="Lebar Celah (d)" value={params.slitWidth} min={0.1} max={1.0} step={0.1} unit="mm" onChange={(v) => handleParamChange('slitWidth', parseFloat(v))} />
            <Slider label="Jarak Layar (L)" value={params.jarakLayar} min={0.5} max={3} step={0.1} unit="m" onChange={(v) => handleParamChange('jarakLayar', parseFloat(v))} />
            <ResultBox title="Kalkulasi Jarak Pita">
              <div className="flex justify-between items-center py-2">
                 <span>Jarak Pita Orde 1 (y)</span>
                 <span className="font-bold text-[var(--color-primary)] text-xl bg-[var(--bg-panel)] px-3 py-1 rounded-lg border border-[var(--border-color)] shadow-sm">{(params.lambda * 1e-9 * params.jarakLayar / (params.slitWidth * 1e-3) * 1000).toFixed(2)} mm</span>
              </div>
            </ResultBox>
          </>
        );
      case 'mekanika_titik_berat':
        return (
          <>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="bg-amber-500/5 p-3 rounded-2xl border border-amber-500/20 space-y-2"><Slider label="x1" value={params.x1} min={0} max={10} step={1} unit="" onChange={(v) => handleParamChange('x1', parseFloat(v))} /><Slider label="y1" value={params.y1} min={0} max={10} step={1} unit="" onChange={(v) => handleParamChange('y1', parseFloat(v))} /><Slider label="w1" value={params.w1} min={1} max={10} step={1} unit="" onChange={(v) => handleParamChange('w1', parseFloat(v))} /><Slider label="h1" value={params.h1} min={1} max={10} step={1} unit="" onChange={(v) => handleParamChange('h1', parseFloat(v))} /></div>
              <div className="bg-emerald-500/5 p-3 rounded-2xl border border-emerald-500/20 space-y-2"><Slider label="x2" value={params.x2} min={0} max={10} step={1} unit="" onChange={(v) => handleParamChange('x2', parseFloat(v))} /><Slider label="y2" value={params.y2} min={0} max={10} step={1} unit="" onChange={(v) => handleParamChange('y2', parseFloat(v))} /><Slider label="w2" value={params.w2} min={1} max={10} step={1} unit="" onChange={(v) => handleParamChange('w2', parseFloat(v))} /><Slider label="h2" value={params.h2} min={1} max={10} step={1} unit="" onChange={(v) => handleParamChange('h2', parseFloat(v))} /></div>
            </div>
            <ResultBox title="Titik Pusat (Center of Mass)">
              <div className="flex justify-between border-b border-[var(--border-color)] pb-3 mb-3 items-center"><span>Absis Pusat (X₀)</span><span className="font-bold text-white bg-[var(--color-primary)] px-3 py-1 rounded-lg shadow-md">{((params.w1*params.h1*(params.x1+params.w1/2) + params.w2*params.h2*(params.x2+params.w2/2))/(params.w1*params.h1+params.w2*params.h2)).toFixed(2)}</span></div>
              <div className="flex justify-between items-center"><span>Ordinat Pusat (Y₀)</span><span className="font-bold text-amber-900 bg-[var(--color-accent)] px-3 py-1 rounded-lg shadow-md">{((params.w1*params.h1*(params.y1+params.h1/2) + params.w2*params.h2*(params.y2+params.h2/2))/(params.w1*params.h1+params.w2*params.h2)).toFixed(2)}</span></div>
            </ResultBox>
          </>
        );
      case 'mekanika_ayunan':
        return (
          <>
            <Slider label="Panjang Tali (L)" value={params.panjang} min={0.2} max={2} step={0.1} unit="m" onChange={(v) => handleParamChange('panjang', parseFloat(v))} />
            <Slider label="Gravitasi (g)" value={params.gravitasi} min={1.6} max={24.8} step={0.1} unit="m/s²" onChange={(v) => handleParamChange('gravitasi', parseFloat(v))} />
            <ResultBox title="Kalkulasi Harmonik">
               <div className="flex justify-between items-center py-2"><span>Periode Getar (T)</span><span className="font-bold text-[var(--color-primary)] text-2xl bg-[var(--bg-panel)] px-4 py-1.5 rounded-xl border border-[var(--border-color)] shadow-sm">{(2 * Math.PI * Math.sqrt(params.panjang/params.gravitasi)).toFixed(3)} s</span></div>
            </ResultBox>
          </>
        );
      case 'mekanika_archimedes':
        return (
          <>
            <Slider label="Massa Benda (m)" value={params.massa} min={1} max={10} step={0.5} unit="kg" onChange={(v) => handleParamChange('massa', parseFloat(v))} />
            <Slider label="Volume Benda (V)" value={params.volume} min={0.001} max={0.01} step={0.001} unit="m³" onChange={(v) => handleParamChange('volume', parseFloat(v))} />
            <Slider label="Kerapatan Fluida (ρ)" value={params.rhoFluida} min={500} max={1500} step={50} unit="kg/m³" onChange={(v) => handleParamChange('rhoFluida', parseFloat(v))} />
            <ResultBox title="Analisis Gaya">
              <div className="flex justify-between border-b border-[var(--border-color)] pb-3 mb-3"><span>Gaya Apung (Fa)</span><span className="font-bold text-[var(--color-primary)] text-lg">{(params.rhoFluida * 9.8 * params.volume).toFixed(2)} N</span></div>
              <div className="flex justify-between border-b border-[var(--border-color)] pb-3 mb-3"><span>Gaya Berat (W)</span><span className="font-bold text-[var(--color-accent)] text-lg">{(params.massa * 9.8).toFixed(2)} N</span></div>
              <div className={`text-center font-bold text-xl mt-4 py-3 rounded-xl border-2 transition-colors ${params.massa * 9.8 > params.rhoFluida * 9.8 * params.volume ? 'bg-rose-500/10 text-rose-600 border-rose-500/30 shadow-[0_0_15px_rgba(225,29,72,0.2)]' : 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.2)]'}`}>
                 {params.massa * 9.8 > params.rhoFluida * 9.8 * params.volume ? '↓ OBJEK TENGGELAM' : '↑ OBJEK MENGAPUNG'}
              </div>
            </ResultBox>
          </>
        );
      case 'mekanika_pegas':
        return (
          <>
            <Slider label="Massa Beban (m)" value={params.massa} min={0.5} max={10} step={0.5} unit="kg" onChange={(v) => handleParamChange('massa', parseFloat(v))} />
            <Slider label="Konstanta Pegas (k)" value={params.konstanta} min={10} max={200} step={10} unit="N/m" onChange={(v) => handleParamChange('konstanta', parseFloat(v))} />
          </>
        );
      case 'kalor_asas_black':
         return (
          <>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="bg-red-500/5 p-3 rounded-2xl border border-red-500/20 space-y-2">
                <Slider label="m₁" value={params.m1} min={50} max={500} step={10} unit="g" onChange={(v) => handleParamChange('m1', parseFloat(v))} />
                <Slider label="T₁ (Panas)" value={params.T1} min={50} max={100} step={5} unit="°C" onChange={(v) => handleParamChange('T1', parseFloat(v))} />
                <Slider label="c₁" value={params.c1} min={0.1} max={2} step={0.1} unit="kal" onChange={(v) => handleParamChange('c1', parseFloat(v))} />
              </div>
              <div className="bg-blue-500/5 p-3 rounded-2xl border border-blue-500/20 space-y-2">
                <Slider label="m₂" value={params.m2} min={50} max={500} step={10} unit="g" onChange={(v) => handleParamChange('m2', parseFloat(v))} />
                <Slider label="T₂ (Dingin)" value={params.T2} min={0} max={45} step={5} unit="°C" onChange={(v) => handleParamChange('T2', parseFloat(v))} />
                <Slider label="c₂" value={params.c2} min={0.1} max={2} step={0.1} unit="kal" onChange={(v) => handleParamChange('c2', parseFloat(v))} />
              </div>
            </div>
          </>
         );
      case 'akustik_resonansi':
        return (
          <>
            <Slider label="Frekuensi (f)" value={params.frekuensi} min={100} max={1000} step={10} unit="Hz" onChange={(v) => handleParamChange('frekuensi', parseFloat(v))} />
            <Slider label="Cepat Rambat (v)" value={params.cepatRambat} min={300} max={400} step={5} unit="m/s" onChange={(v) => handleParamChange('cepatRambat', parseFloat(v))} />
            <ResultBox title="Analisis Gelombang Stasioner">
              <div className="flex justify-between border-b border-[var(--border-color)] pb-3 mb-3 items-center"><span>Panjang Gelombang (λ)</span><span className="font-bold text-[var(--color-primary)] text-lg">{(params.cepatRambat/params.frekuensi).toFixed(3)} m</span></div>
              <div className="flex justify-between items-center"><span>Resonansi Pertama (L₁)</span><span className="font-bold text-white bg-[var(--color-accent)] px-3 py-1 rounded-lg text-xl shadow-md border-b-2 border-amber-600">{((params.cepatRambat/(4*params.frekuensi))*100).toFixed(1)} cm</span></div>
            </ResultBox>
          </>
        );
      case 'mekanika_pengukuran':
         return (
             <div className="flex flex-col gap-2 mb-2">
                <label className="font-bold text-[var(--color-primary)] text-sm ml-1">Pilih Objek Uji</label>
                <select value={params.objType || 'balok'} onChange={(e) => handleParamChange('objType', e.target.value)} className="w-full p-4 rounded-2xl bg-[var(--bg-darker)] border border-[var(--border-color)] outline-none font-bold text-[var(--text-main)] cursor-pointer shadow-inner focus:border-[var(--color-primary)] transition-all">
                   <option value="balok">🧊 Balok Kuningan</option>
                   <option value="daun">🍃 Helai Daun</option>
                   <option value="kayu">🪵 Ranting Kayu</option>
                   <option value="koin">🪙 Koin Emas</option>
                   <option value="meja">🪑 Meja Praktikum</option>
                </select>
             </div>
         );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col flex-1 w-full bg-transparent text-[var(--text-main)] transition-colors duration-700 min-h-screen relative z-10" style={{ backgroundColor: 'var(--bg-base)' }}>
      
      {/* HEADER STICKY */}
      <header className="h-[4.5rem] border-b border-[var(--border-color)] flex items-center justify-between px-4 md:px-8 bg-[var(--bg-panel)] shadow-md z-40 sticky top-0 backdrop-blur-xl">
        <div className="flex items-center gap-3 md:gap-5 w-full md:w-auto">
          <button onClick={() => { play('click'); setView('dashboard'); }} className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--bg-darker)] text-[var(--color-primary)] border border-[var(--border-color)] hover:bg-[var(--color-primary)] hover:text-white font-bold transition-all focus:outline-none flex-shrink-0 shadow-sm">
            <Home className="w-5 h-5" /> <span className="hidden sm:inline tracking-wide">Peta Area</span>
          </button>
          <div className="h-8 w-px bg-[var(--border-color)] hidden md:block opacity-50"></div>
          <h1 className="text-base md:text-2xl font-bold font-serif text-[var(--color-accent)] flex items-center gap-3 flex-1 justify-center md:justify-start pr-8 md:pr-0">
             <BookOpen className="w-5 h-5 md:w-6 md:h-6 text-[var(--color-primary)]"/> {String(sim.title)}
          </h1>
        </div>
      </header>

      {/* CSS GRID LAYOUT */}
      <div className="flex flex-col lg:flex-row w-full flex-1 relative items-stretch max-w-[1600px] mx-auto p-4 md:p-6 lg:p-8 gap-6 lg:gap-8">
        
        {/* PANEL KIRI (SCROLLABLE) */}
        <aside className="w-full lg:w-[360px] xl:w-[420px] flex flex-col flex-shrink-0 relative z-20 h-auto">
          <div className="bg-[var(--bg-panel)] border-2 border-[var(--border-color)] shadow-[0_15px_40px_rgba(0,0,0,0.08)] rounded-[2.5rem] overflow-hidden flex flex-col lg:sticky lg:top-[6.5rem] lg:h-[calc(100vh-9rem)]">
             
             <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-12 scroll-smooth">
                <div>
                   <div className="flex items-center gap-3 mb-6 border-b border-[var(--border-color)] pb-4">
                     <Wrench className="w-6 h-6 text-[var(--color-primary)]" />
                     <h2 className="text-xl font-bold font-serif text-[var(--color-accent)]">Panel Kendali</h2>
                   </div>
                   <div className="space-y-6">
                     {renderControls()}
                   </div>
                </div>

                <div id="ai-chat-section" className="bg-gradient-to-br from-[var(--bg-darker)] to-[var(--bg-panel)] p-6 rounded-[2rem] border-2 border-[var(--color-accent)] shadow-[0_0_20px_rgba(244,197,66,0.08)] relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-5 text-7xl pointer-events-none transform -rotate-12">🦋</div>
                  <h3 className="text-[var(--color-accent)] font-bold mb-4 text-base flex items-center gap-2 z-10 relative"><span>✨</span> Diskusi Prof. Surya</h3>
                  <textarea className="w-full bg-[var(--bg-base)] border border-[var(--border-color)] rounded-2xl p-4 text-sm mb-4 focus:outline-none focus:border-[var(--color-accent)] focus:ring-2 focus:ring-[var(--color-accent)]/20 transition-all resize-none z-10 relative placeholder:opacity-50 shadow-inner" rows="3" placeholder="Tanyakan keajaiban fisika di sini..." value={aiQuestion} onChange={(e) => setAiQuestion(e.target.value)} />
                  <Button variant="accent" className="w-full py-3.5 text-sm rounded-2xl z-10 relative shadow-md" onClick={handleAskSurya} disabled={isAiLoading || !aiQuestion.trim()}>
                    {isAiLoading ? <RefreshCw className="w-5 h-5 animate-spin"/> : <MessageCircle className="w-5 h-5"/>}
                    {isAiLoading ? 'Menerjemahkan...' : 'Kirim Pesan'}
                  </Button>
                  {aiResponse && (
                    <div className="mt-5 p-5 bg-[var(--bg-base)] rounded-2xl border-l-4 border-l-[var(--color-primary)] text-sm whitespace-pre-line text-[var(--text-main)] shadow-inner leading-relaxed relative z-10 animate-[fadeIn_0.5s_ease-out]">
                      <div className="font-bold text-[var(--color-primary)] mb-2 flex items-center gap-2 font-serif"><Leaf className="w-4 h-4"/> Prof. Surya:</div>
                      {String(aiResponse)}
                    </div>
                  )}
                </div>
             </div>

             <div className="p-6 bg-gradient-to-t from-[var(--bg-panel)] via-[var(--bg-panel)] to-[var(--bg-panel)] lg:to-transparent lg:backdrop-blur-xl border-t border-[var(--border-color)] z-30 shadow-[0_-15px_30px_rgba(0,0,0,0.05)] mt-auto">
                {sim.id === 'kalor_asas_black' && (
                  !isMixed ? (
                    <Button onClick={() => { play('success'); setIsMixed(true); }} className="w-full mb-3 py-4 text-base bg-gradient-to-r from-amber-500 to-orange-500 border-amber-700 shadow-xl text-white">
                      <FlaskConical className="w-5 h-5"/> 🌟 Campurkan Zat
                    </Button>
                  ) : (
                    <Button onClick={() => { play('pop'); setIsMixed(false); }} variant="outline" className="w-full mb-3 py-4 text-base border-2">
                      <RefreshCw className="w-5 h-5"/> Ulangi Pencampuran
                    </Button>
                  )
                )}

                {sim.id === 'mekanika_pengukuran' && (
                  <div className="w-full mb-4">
                     <div className="flex gap-3 w-full">
                        <Button onClick={() => {
                           if((params.hasil || []).length >= 10) return;
                           setIsMeasuring(true);
                           play('measure');
                           setTimeout(() => {
                              const bases = { balok: 25.4, daun: 0.15, kayu: 12.5, koin: 2.2, meja: 1200.5 };
                              const base = bases[params.objType || 'balok'];
                              const val = base + (Math.random() - 0.5) * 0.1; 
                              handleParamChange('hasil', [...(params.hasil || []), Number(val.toFixed(2))]);
                              setIsMeasuring(false);
                              play('success');
                           }, 1000);
                        }} disabled={isMeasuring || (params.hasil && params.hasil.length >= 10)} className="flex-1 py-4 text-sm bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary-dark)] shadow-lg text-white border-b-[5px] border-[var(--color-primary-dark)]">
                           {isMeasuring ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Target className="w-5 h-5" />}
                           {isMeasuring ? 'Mengukur...' : 'Ambil Ukuran'}
                        </Button>
                        <Button onClick={() => {
                           handleParamChange('hasil', []);
                           play('pop');
                        }} variant="outline" className="py-4 px-5 border-2" disabled={isMeasuring}>
                           <RefreshCw className="w-5 h-5" />
                        </Button>
                     </div>
                  </div>
                )}

                <Button variant="primary" onClick={handleSave} disabled={isSaving || profile?.completedExps?.includes(sim.id)} className="w-full py-4 text-sm border-b-[6px]">
                  {isSaving ? <RefreshCw className="w-5 h-5 animate-spin"/> : <CheckCircle2 className="w-5 h-5" />}
                  {profile?.completedExps?.includes(sim.id) ? 'Penelitian Telah Dicatat' : 'Catat Hasil Penelitian'}
                </Button>
             </div>
          </div>
        </aside>

        {/* PANEL KANAN: SIMULASI & TEORI */}
        <main className="w-full flex-1 flex flex-col gap-8 lg:min-w-0 order-1 lg:order-2 pb-16">
             
             {/* 1. SIMULASI BOX */}
             <div className="w-full h-[55vh] min-h-[450px] lg:h-[65vh] relative bg-[#060907] rounded-[2.5rem] overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.4)] border-[8px] border-[var(--color-primary-dark)] z-10 flex-shrink-0">
                 <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:40px_40px] z-20 mix-blend-overlay"></div>

                 {sim.id === 'mekanika_pengukuran' ? (
                    <Measurement2DSimulation params={params} isMeasuring={isMeasuring} />
                 ) : sim.id === 'mekanika_pegas' ? (
                    <Spring2DSimulation params={params} />
                 ) : sim.id === 'kalor_asas_black' ? (
                    <AsasBlack2DSimulation params={params} isMixed={isMixed} />
                 ) : sim.id === 'akustik_resonansi' ? (
                    <Resonansi2DSimulation params={params} />
                 ) : (
                    <Vanilla3DCanvas simId={sim.id} params={params} onToolClick={handleToolClick} theme={theme} />
                 )}

                 {sim.is3D && (
                   <div className="absolute top-6 left-6 pointer-events-none opacity-90 text-[10px] md:text-xs text-white z-30 font-mono bg-black/40 px-4 py-2 rounded-xl border border-white/10 shadow-xl flex flex-col gap-1.5 backdrop-blur-md">
                     <span className="flex items-center gap-2"><span className="text-lg">🖱️</span> Putar Kamera Lensa</span>
                     <span className="flex items-center gap-2"><span className="text-lg">🔍</span> Klik objek Info</span>
                   </div>
                 )}
                 
                 {/* PROF. SURYA NOTIFIKASI */}
                 {suryaDialog && (
                   <div 
                      className="absolute bottom-6 right-6 z-40 bg-[var(--bg-panel)] text-[var(--text-main)] p-5 rounded-2xl md:rounded-[2rem] rounded-br-sm shadow-[0_15px_40px_rgba(0,0,0,0.6)] max-w-[260px] md:max-w-[320px] text-sm font-medium border-2 border-[var(--color-primary)] animate-[bounce_3s_infinite] backdrop-blur-xl cursor-pointer hover:scale-105 transition-transform"
                      onClick={() => {
                         play('tab');
                         document.getElementById('ai-chat-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                         setSuryaDialog("");
                      }}
                    >
                     <button onClick={(e) => { e.stopPropagation(); play('pop'); setSuryaDialog(""); }} className="absolute top-3 right-3 text-[var(--color-primary)] hover:text-red-500 bg-[var(--bg-darker)] p-1.5 rounded-full transition-colors z-50 shadow-sm cursor-pointer pointer-events-auto">
                        <X className="w-4 h-4" />
                     </button>
                     <div className="font-bold text-[var(--color-primary)] mb-2 border-b border-[var(--border-color)] pb-2 flex items-center gap-2 font-serif pr-6 pointer-events-none">
                       <span className="text-2xl drop-shadow-md">🦋</span> Prof. Surya
                     </div>
                     <div className="leading-relaxed opacity-90 font-sans tracking-wide pointer-events-none">
                        {String(suryaDialog)}
                        <span className="block mt-2 text-[10px] text-[var(--color-accent)] opacity-80 uppercase tracking-widest font-bold">Klik untuk berdiskusi!</span>
                     </div>
                   </div>
                 )}

                 {tooltip.visible && (
                   <div className="absolute z-[60] bg-[var(--bg-darker)] text-[var(--text-main)] p-4 md:p-5 rounded-2xl border-2 border-[var(--color-accent)] text-xs w-64 md:w-72 shadow-[0_20px_50px_rgba(0,0,0,0.5)] pointer-events-none transform -translate-x-1/2 -translate-y-full backdrop-blur-2xl transition-all duration-300 ease-out max-w-[80vw]" style={{ left: tooltip.x, top: tooltip.y - 25 }}>
                     <div className="text-[var(--color-accent)] font-bold mb-2 border-b border-[var(--border-color)] pb-1.5 text-xs md:text-sm flex items-center gap-1.5"><Target className="w-4 h-4"/> Detail Objek</div>
                     <p className="leading-relaxed opacity-90 text-xs md:text-sm font-medium">{String(tooltip.text)}</p>
                     <div className="absolute -bottom-2.5 left-1/2 transform -translate-x-1/2 w-4 h-4 md:w-5 md:h-5 bg-[var(--bg-darker)] border-r-2 border-b-2 border-[var(--color-accent)] rotate-45 rounded-sm"></div>
                   </div>
                 )}
             </div>

             {/* 2. TEORI BOX */}
             <div className="w-full bg-[var(--bg-panel)] border-2 border-[var(--border-color)] shadow-xl rounded-[2.5rem] p-6 md:p-10 z-10 backdrop-blur-md">
                <div className="space-y-10 animate-[fadeIn_0.5s_ease-out]">
                  <div>
                    <h2 className="text-3xl md:text-4xl font-bold text-[var(--color-accent)] mb-4 font-serif drop-shadow-sm">{String(THEORY_CONTENT[sim.id]?.title)}</h2>
                    <p className="text-lg opacity-80 leading-relaxed text-[var(--text-main)] text-justify font-serif">{String(THEORY_CONTENT[sim.id]?.description)}</p>
                  </div>
                  
                  <div className="bg-[var(--bg-darker)] p-8 rounded-[2rem] border border-[var(--border-color)] shadow-sm relative overflow-hidden group hover:border-[var(--color-primary)] transition-colors">
                     <div className="absolute top-0 right-0 w-24 h-24 bg-[var(--color-primary)] opacity-10 rounded-bl-[4rem] group-hover:scale-110 transition-transform"></div>
                     <h4 className="font-bold text-[var(--color-primary)] mb-3 text-lg flex items-center gap-2"><Target className="w-6 h-6"/> Tujuan Eksperimen</h4>
                     <p className="text-base text-[var(--text-main)] leading-relaxed opacity-90">{String(THEORY_CONTENT[sim.id]?.goal)}</p>
                  </div>

                  <div className="bg-[var(--bg-darker)] p-8 rounded-[2rem] border border-[var(--border-color)] shadow-sm hover:border-[var(--color-accent)] transition-colors">
                    <h3 className="text-[var(--color-primary)] font-bold mb-5 text-lg border-b border-[var(--border-color)] pb-3 flex items-center gap-2"><Activity className="w-6 h-6"/> Rumus Matematis</h3>
                    <div className="text-center text-[var(--color-accent)] text-2xl md:text-3xl mb-8 font-bold font-serif bg-[var(--bg-panel)] py-6 rounded-2xl shadow-inner border border-[var(--border-color)] overflow-x-auto whitespace-nowrap px-4 tracking-widest">{String(THEORY_CONTENT[sim.id]?.formula)}</div>
                    <div className="text-base space-y-4">
                      {THEORY_CONTENT[sim.id]?.variables.map(v => (
                        <div key={v.symbol} className="flex justify-between items-center border-b border-[var(--border-color)] pb-3 border-opacity-50">
                          <span><MathInline>{String(v.symbol)}</MathInline> <span className="opacity-60 ml-3 text-sm">({String(v.desc)})</span></span>
                          <span className="text-[var(--color-primary)] font-bold bg-[var(--bg-panel)] px-4 py-1.5 rounded-lg shadow-sm border border-[var(--border-color)]">{String(v.unit)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                     <h4 className="font-bold text-[var(--color-accent)] mb-5 text-lg flex items-center gap-2"><BookOpen className="w-6 h-6"/> Instruksi Kerja</h4>
                     <ol className="list-decimal pl-8 text-base text-[var(--text-main)] space-y-4 opacity-90 leading-relaxed marker:text-[var(--color-primary)] marker:font-bold marker:text-xl">
                        {THEORY_CONTENT[sim.id]?.steps.map((step, idx) => <li key={idx} className="pl-2">{String(step)}</li>)}
                     </ol>
                  </div>

                  <div className="bg-[var(--bg-darker)] p-8 rounded-[2rem] border border-[var(--border-color)] space-y-6">
                    <div>
                      <h3 className="text-[var(--color-primary)] font-bold mb-3 text-lg">Analisis Observasi</h3>
                      <p className="text-base whitespace-pre-line text-[var(--text-main)] opacity-80 leading-relaxed">{String(THEORY_CONTENT[sim.id]?.analysis)}</p>
                    </div>
                    <div className="pt-6 border-t border-[var(--border-color)]">
                      <h3 className="text-[var(--color-accent)] font-bold mb-3 text-lg">Kesimpulan</h3>
                      <p className="text-base whitespace-pre-line text-[var(--text-main)] opacity-90 leading-relaxed italic border-l-4 border-[var(--color-accent)] pl-5 bg-[var(--bg-panel)] p-5 rounded-r-2xl font-serif">"{String(THEORY_CONTENT[sim.id]?.conclusion)}"</p>
                    </div>
                  </div>
                </div>
             </div>

        </main>
      </div>
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState('auth');
  const [activeSim, setActiveSim] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);
  
  const [theme, setTheme] = useLocalStorage('app_theme', 'dark');
  const [soundEnabled, setSoundEnabled] = useLocalStorage('sound_enabled', true);
  const { play } = useSound(soundEnabled);

  const toggleTheme = () => setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  const toggleSound = () => setSoundEnabled(prev => !prev);

  useEffect(() => {
    const style = document.createElement('style');
    const safeTheme = theme === 'light' || theme === 'dark' ? theme : 'dark';
    
    style.innerHTML = `
      :root {
        --bg-base: ${THEMES[safeTheme].bgBase};
        --bg-panel: ${THEMES[safeTheme].bgPanel};
        --bg-darker: ${THEMES[safeTheme].bgDarker};
        --border-color: ${THEMES[safeTheme].borderColor};
        --text-main: ${THEMES[safeTheme].textMain};
        --text-muted: ${THEMES[safeTheme].textMuted};
        --color-primary: ${THEMES[safeTheme].colorPrimary};
        --color-primary-dark: ${THEMES[safeTheme].colorPrimaryDark};
        --color-accent: ${THEMES[safeTheme].colorAccent};
        --shadowGlow: ${THEMES[safeTheme].shadowGlow};
      }
      body { 
        background-color: var(--bg-base); 
        background-image: url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M20 20.5V18H0v-2h20v-2H0v-2h20v-2H0V8h20V6H0V4h20V2H0V0h22v20h2v-2.5h2v-2.5h2v-2.5h2v-2.5h2v-2.5h2v-2.5h2V20h-2v2.5h-2v-2.5h-2v-2.5h-2v-2.5h-2v-2.5h-2v-2.5h-2V20.5h-2z' fill='rgba(0,0,0,0.03)' fill-rule='evenodd'/%3E%3C/svg%3E");
        color: var(--text-main); 
        font-family: 'Nunito', ui-sans-serif, system-ui, sans-serif; 
        overflow-x: hidden; 
      }
      ::-webkit-scrollbar { width: 14px; height: 14px; }
      ::-webkit-scrollbar-track { background: transparent; }
      ::-webkit-scrollbar-thumb { background: var(--border-color); border-radius: 7px; border: 4px solid var(--bg-base); }
      ::-webkit-scrollbar-thumb:hover { background: var(--color-primary); border-width: 2px; }
      
      @keyframes fadeIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
      @keyframes float { 0% { transform: translateY(0px) rotate(0deg); } 50% { transform: translateY(-20px) rotate(10deg); } 100% { transform: translateY(0px) rotate(0deg); } }
      @keyframes dash { to { stroke-dashoffset: 0; } }
    `;
    const oldStyle = document.getElementById('theme-styles');
    if (oldStyle) oldStyle.remove();
    style.id = 'theme-styles';
    document.head.appendChild(style);

    return () => { if (document.getElementById('theme-styles')) document.getElementById('theme-styles').remove(); };
  }, [theme]);

  useEffect(() => {
    const initAuth = async () => {
      if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
        try { await signInWithCustomToken(auth, __initial_auth_token); } 
        catch (e) { console.warn("Custom token bypass failed."); }
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser && view === 'auth') setView('dashboard');
      else if (!currentUser) setView('auth');
      setIsInitializing(false);
    });

    return () => unsubscribe();
  }, []);

  if (isInitializing) return (
    <div className="min-h-screen bg-[var(--bg-base)] flex flex-col items-center justify-center text-[var(--color-primary)] transition-colors duration-700">
       <RefreshCw className="w-16 h-16 animate-spin mb-8 text-[var(--color-accent)] drop-shadow-lg" />
       <div className="text-3xl font-serif animate-pulse font-bold tracking-widest drop-shadow-md">Menyiapkan Keajaiban...</div>
    </div>
  );

  return (
    <div className="w-full flex flex-col transition-colors duration-700 font-sans selection:bg-[var(--color-primary)] selection:text-white min-h-[100dvh] relative bg-[var(--bg-base)]">
      <ParticlesBackground />
      <FloatingControls toggleTheme={toggleTheme} theme={theme} soundEnabled={soundEnabled} toggleSound={toggleSound} play={play} />
      
      {view === 'auth' && <AuthScreen onLogin={() => setView('dashboard')} theme={theme} />}
      {view === 'dashboard' && <Dashboard user={user} setView={setView} setActiveSim={setActiveSim} />}
      {view === 'simulation' && activeSim && <SimulationView user={user} sim={activeSim} setView={setView} theme={theme} soundEnabled={soundEnabled} />}
    </div>
  );
}