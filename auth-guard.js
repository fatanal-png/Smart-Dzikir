// auth-guard.js — dipakai semua halaman selain login.html
// Pasang di tiap halaman: <script type="module" src="auth-guard.js"></script>
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut }
  from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore, doc, getDoc }
  from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// ⚠️ Config HARUS sama persis dengan di login.html dan index.html
const firebaseConfig = {
  apiKey: "AIzaSyCczcbE9pbSfvSpxTMUBZGEkFLB0vVAv1E",
  authDomain: "smart-dzikir.firebaseapp.com",
  projectId: "smart-dzikir",
  storageBucket: "smart-dzikir.firebasestorage.app",
  messagingSenderId: "463467078210",
  appId: "1:463467078210:web:9fe2f021426475db4cc3db",
  measurementId: "G-Y40W6ZCP7K"
};
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

const $ = (id) => document.getElementById(id);
// Sebagian halaman memakai id "user-name", sebagian "userName": isi keduanya
const KEMBARAN = { userName: "user-name", userTag: "user-tag", userAvatar: "user-avatar" };
const isi = (id, teks) => {
  [id, KEMBARAN[id]].forEach((x) => { const el = x && $(x); if (el) el.textContent = teks; });
};

// Tampilkan foto di avatar sidebar (kalau url kosong -> kembali ke huruf)
export function terapkanFoto(url) {
  const el = $("userAvatar");
  if (!el) return;
  if (url) {
    el.style.backgroundImage = `url("${url}")`;
    el.style.backgroundSize = "cover";
    el.style.backgroundPosition = "center";
    el.style.fontSize = "0";
  } else {
    el.style.backgroundImage = "";
    el.style.fontSize = "";
  }
}

// Halaman yang butuh data user (mis. profil.html) bisa menunggu ini:
//   const { user, data, guest } = await ready;
let selesai;
export const ready = new Promise((r) => (selesai = r));

// Cukup status akun saja (tidak menunggu Firestore), dipakai untuk menampilkan nama
let akunSiap;
export const akun = new Promise((r) => (akunSiap = r));

// Sembunyikan halaman sampai status login jelas (anti-flash)
document.documentElement.style.visibility = "hidden";

onAuthStateChanged(auth, async (user) => {
  let nama, tag;
  if (user) {
    localStorage.removeItem("sd_guest");
    nama = user.displayName || user.email.split("@")[0];
    tag = "Mahasiswa";
    try { localStorage.setItem("sd_nama", nama); } catch (e) {}
  } else if (localStorage.getItem("sd_guest")) {
    nama = "Tamu";
    tag = "Mode tamu";
  } else {
    location.replace("login.html");
    return;
  }
  isi("userName", nama);
  isi("userTag", tag);
  isi("userAvatar", nama.charAt(0).toUpperCase());
  document.documentElement.style.visibility = "";
  akunSiap({ user, guest: !user });

  if (!user) { selesai({ user: null, data: null, guest: true }); return; }

  // Ambil data profil tambahan (foto, institusi, target, dll.) dari Firestore
  let data = null;
  try {
    const snap = await getDoc(doc(db, "users", user.uid));
    data = snap.exists() ? snap.data() : null;
  } catch (e) {
    console.warn("Data profil belum bisa dibaca (Firestore belum disetel?):", e.code || e);
  }
  if (data && data.role) isi("userTag", data.role);
  if (data && data.foto) terapkanFoto(data.foto);
  selesai({ user, data, guest: false });
});

const btnKeluar = $("btnLogout");
if (btnKeluar) btnKeluar.onclick = (e) => {
  e.preventDefault();
  localStorage.removeItem("sd_guest");
  signOut(auth).finally(() => location.replace("login.html"));
};

// Tombol Keluar di dzikir.html dan mood.html
window.logoutSmartDzikir = () => {
  localStorage.removeItem("sd_guest");
  localStorage.removeItem("sd_nama");
  signOut(auth).finally(() => location.replace("login.html"));
};
