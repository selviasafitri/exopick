// ===== DATA =====
// Jadwal rutin (nomor hari: 0 = Minggu ... 6 = Sabtu)
const SCHEDULE = [
  { day: 1, name: "Senin", type: "organik", label: "Sampah organik", start: 7, end: 9, desc: "Sisa makanan, daun, ranting, dan kulit buah." },
  { day: 4, name: "Kamis", type: "anorganik", label: "Sampah anorganik", start: 7, end: 9, desc: "Plastik, kertas, kaleng, kaca, dan kardus." }
];
// Tips pemilahan per jenis: [judul, penjelasan]
const TIPS = {
  organik: [["Sisa makanan", "Nasi, sayur, tulang, dan kulit telur."], ["Daun dan ranting", "Potong kecil agar mudah diangkut."], ["Tiriskan dulu", "Buang air dari sampah basah sebelum dibungkus."], ["Jangan dicampur", "Pisahkan dari plastik dan kertas."]],
  anorganik: [["Plastik dan botol", "Kosongkan dan bilas sebentar."], ["Kertas dan kardus", "Lipat dan ikat supaya rapi."], ["Kaleng dan kaca", "Bungkus pecahan kaca dengan kertas tebal."], ["Jaga tetap kering", "Kertas basah sulit didaur ulang."]],
  b3: [["Baterai dan aki", "Kumpulkan di wadah tertutup, jangan dibuang ke tempat sampah biasa."], ["Lampu dan elektronik", "Jangan dipecahkan; simpan terpisah."], ["Obat kedaluwarsa dan cat", "Simpan di kemasan aslinya, jangan dibuang ke saluran air."], ["Tanya pengurus", "Cara penyerahan sampah B3 berbeda tiap wilayah."]]
};
// Daftar periksa sebelum petugas datang
const CHECKS = ["Sampah sudah dipilah sesuai hari", "Kantong sudah diikat rapi", "Sampah sudah ditaruh di depan rumah No. 22"];
// Data wilayah (ubah teks "Isi ..." sesuai kondisi sebenarnya)
const WILAYAH = [
  ["Alamat", "Rumah No. 22, RT 007 / RW 004"],
  ["Kelurahan / Kecamatan", "Isi nama kelurahan dan kecamatan"],
  ["Jam pengambilan", "07.00-09.00 (Senin dan Kamis)"],
  ["Titik pengumpulan (TPS)", "Isi lokasi TPS terdekat"]
];
// Kata kunci untuk fitur "Cek jenis sampah"
const ITEMS = {
  organik: ["kulit pisang", "sisa nasi", "sayur", "tulang", "kulit telur", "daun kering", "ranting", "ampas kopi", "kulit buah", "sisa makanan"],
  anorganik: ["botol plastik", "kantong plastik", "plastik", "kardus", "kertas", "koran", "kaleng", "botol kaca", "kaca", "styrofoam", "kemasan"],
  b3: ["baterai", "lampu", "obat kedaluwarsa", "cat", "elektronik", "aki"]
};

// ===== FUNGSI BANTU =====
const $ = (id) => document.getElementById(id); // ambil elemen berdasarkan id
const pad = (n) => String(n).padStart(2, "0"); // angka jadi 2 digit
const icon = (type) => ({ organik: "🌿", anorganik: "♻", b3: "☠" }[type]); // ikon per jenis
const longDate = (d) => d.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }); // tanggal lengkap
function escapeHtml(t) { // amankan teks agar tidak terbaca sebagai kode HTML
  return String(t).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
}
function safeGet(key, fallback) { // baca data dari browser
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function safeSet(key, val) { // simpan data ke browser
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}
function fmtDate(iso) { // "2026-12-01" jadi tanggal Indonesia
  return new Date(iso + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}
function todayISO() { // tanggal hari ini (zona waktu setempat) format YYYY-MM-DD
  return new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
}

// ===== JADWAL TERDEKAT =====
function nextOccurrence(s, now = new Date()) { // tanggal pengambilan berikutnya untuk satu jadwal
  const d = new Date(now); // salin waktu sekarang
  d.setHours(s.start, 0, 0, 0); // set jam mulai petugas
  d.setDate(d.getDate() + ((s.day - now.getDay() + 7) % 7)); // geser ke hari jadwal
  if (d <= now) d.setDate(d.getDate() + 7); // bila sudah lewat, pakai minggu depan
  return d;
}
function getNext(now = new Date()) { // jadwal paling dekat dari semua jadwal
  let best = null;
  for (const s of SCHEDULE) { const date = nextOccurrence(s, now); if (!best || date < best.date) best = { s, date }; }
  return best;
}
function renderNext() { // kartu hero + panel "Pengambilan berikutnya"
  const now = new Date(), { s, date } = getNext(now), ms = date - now; // sisa waktu dalam milidetik
  $("nextDay").textContent = s.name; // nama hari
  $("nextType").textContent = `${s.label}, ${pad(s.start)}.00-${pad(s.end)}.00`; // jenis dan jam
  $("countdown").textContent = `${Math.floor(ms / 864e5)} hari ${Math.floor((ms % 864e5) / 36e5)} jam ${Math.floor((ms % 36e5) / 6e4)} menit lagi`; // hitung mundur
  document.querySelector(".next-card").classList.toggle("anorganik", s.type === "anorganik"); // warna kartu
  const today = SCHEDULE.find((x) => x.day === now.getDay()); // jadwal hari ini (jika ada)
  $("todayNote").textContent = today ? `Hari ini jadwal ${today.label.toLowerCase()}. Taruh sampah sebelum ${pad(today.start)}.00.` : "Hari ini tidak ada pengambilan sampah.";
  $("nextDate").textContent = longDate(date); // tanggal lengkap di panel jadwal
  $("nextTypes").innerHTML = `<li><span class="ico ${s.type}">${icon(s.type)}</span>${s.label}<small>${pad(s.start)}.00-${pad(s.end)}.00</small></li>`; // baris jenis sampah
}
function renderSchedule() { // kartu jadwal mingguan
  const today = new Date().getDay();
  $("scheduleGrid").innerHTML = SCHEDULE.map((s) => `
    <article class="day-card ${s.type} ${s.day === today ? "active" : ""}"><h3>${s.name}</h3><span class="badge">${s.label}</span><p><strong>${pad(s.start)}.00-${pad(s.end)}.00</strong></p><p>${s.desc}</p></article>`).join("");
}
function renderUpcoming() { // 6 tanggal pengambilan berikutnya
  const now = new Date(), items = [];
  for (let i = 0; i < 28 && items.length < 6; i++) { // telusuri 28 hari ke depan
    const d = new Date(now); d.setDate(now.getDate() + i);
    const sch = SCHEDULE.find((x) => x.day === d.getDay());
    if (!sch) continue; // lewati hari tanpa jadwal
    d.setHours(sch.start, 0, 0, 0);
    if (d > now) items.push({ sch, d }); // simpan bila belum lewat
  }
  $("upcomingList").innerHTML = items.map(({ sch, d }) => `<li class="${sch.type}"><strong>${longDate(d)}</strong> &middot; ${sch.label}</li>`).join("");
}

// ===== UNDUH KALENDER (.ics, berulang tiap minggu + alarm 1 jam sebelumnya) =====
function downloadIcs() {
  const ymd = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`; // format tanggal YYYYMMDD
  const codes = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"], stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ExoPick//ID"];
  SCHEDULE.forEach((s) => {
    const day = ymd(nextOccurrence(s)); // tanggal pertama pengambilan
    lines.push("BEGIN:VEVENT", `UID:exopick-${s.type}@exopick`, `DTSTAMP:${stamp}`, `DTSTART:${day}T${pad(s.start)}0000`, `DTEND:${day}T${pad(s.end)}0000`, `RRULE:FREQ=WEEKLY;BYDAY=${codes[s.day]}`, `SUMMARY:ExoPick - ${s.label}`, "BEGIN:VALARM", "TRIGGER:-PT60M", "ACTION:DISPLAY", `DESCRIPTION:Siapkan ${s.label}`, "END:VALARM", "END:VEVENT");
  });
  lines.push("END:VCALENDAR");
  const a = document.createElement("a"); // tautan unduhan sementara
  a.href = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar" }));
  a.download = "jadwal-exopick.ics"; a.click(); URL.revokeObjectURL(a.href);
}

// ===== EDUKASI =====
function renderTips(type) { // tampilkan tips sesuai tab
  $("tipList").innerHTML = TIPS[type].map(([t, d]) => `<li><strong>${t}</strong>${d}</li>`).join("");
  document.querySelectorAll("#pilah .tab").forEach((b) => b.classList.toggle("active", b.dataset.type === type));
}
function handleFind(e) { // cek jenis sampah dari kata yang diketik
  e.preventDefault();
  const q = $("findInput").value.trim().toLowerCase();
  const type = Object.keys(ITEMS).find((t) => ITEMS[t].some((k) => q.includes(k) || k.includes(q)));
  const sch = SCHEDULE.find((x) => x.type === type);
  $("findResult").textContent = !type ? `"${q}" belum ada di daftar. Coba kata lain, mis. "botol plastik".`
    : type === "b3" ? `"${q}" termasuk sampah B3 (berbahaya). Jangan dicampur; tanyakan pengurus RT cara penyerahannya.`
    : `"${q}" termasuk sampah ${type}, diambil hari ${sch.name}.`; // textContent aman dari kode HTML
}
function renderArea() { // kartu informasi wilayah
  $("areaGrid").innerHTML = WILAYAH.map(([t, v]) => `<article class="day-card info"><h3>${t}</h3><p>${v}</p></article>`).join("");
}

// ===== LOGIN / LOGOUT (Supabase Authentication: email + kata sandi) =====
const SUPABASE_URL = "https://tefkytudsoyanuyfddnc.supabase.co"; // URL proyek (tanpa /rest/v1/)
const SUPABASE_KEY = "sb_publishable_FKsQa0YifgKcizVe_freLQ_LFFo7xxi"; // publishable key (aman dipakai di browser)
const sb = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null; // klien Supabase
let currentUser = null, authMode = "login"; // currentUser diisi otomatis oleh Supabase
function toUser(u) { // ubah data pengguna Supabase jadi objek sederhana
  if (!u) return null;
  const meta = u.user_metadata || {};
  return { id: u.id, email: u.email, name: meta.name || (u.email || "").split("@")[0] };
}
function userKey(base) { return base + ":" + (currentUser ? currentUser.id : "tamu"); } // kunci data unik per akun
function setAuthMsg(t, ok = false) { $("authMsg").textContent = t; $("authMsg").style.color = ok ? "var(--organik)" : ""; }
function authError(err) { // terjemahkan pesan galat Supabase
  const m = (err && err.message || "").toLowerCase();
  if (m.includes("invalid login")) return "Email atau kata sandi salah.";
  if (m.includes("already registered")) return "Email sudah terdaftar. Silakan masuk.";
  if (m.includes("not confirmed")) return "Email belum dikonfirmasi. Cek kotak masuk email Anda.";
  if (m.includes("password")) return "Kata sandi minimal 6 karakter.";
  if (m.includes("rate limit") || m.includes("too many")) return "Terlalu banyak percobaan. Coba lagi beberapa saat.";
  if (m.includes("invalid") && m.includes("email")) return "Format email tidak valid.";
  if (m.includes("fetch") || m.includes("network")) return "Gagal terhubung ke server. Periksa koneksi internet.";
  return "Terjadi kesalahan: " + (err && err.message ? err.message : "coba lagi.");
}
function setAuthMode(mode) { // ganti tab Masuk/Daftar
  authMode = mode; const reg = mode === "register";
  $("tabLogin").classList.toggle("active", !reg); $("tabRegister").classList.toggle("active", reg);
  $("fName").hidden = !reg; $("nameLabel").hidden = !reg; $("fName").required = reg;
  $("fPass").autocomplete = reg ? "new-password" : "current-password";
  $("authSubmit").textContent = reg ? "Daftar" : "Masuk"; setAuthMsg("");
}
function openAuth(mode = "login") { setAuthMode(mode); $("authForm").reset(); $("authDialog").showModal(); $("fUser").focus(); }
async function logout() { // keluar dari akun
  if (sb) await sb.auth.signOut(); // tampilan diperbarui oleh onAuthStateChange
}
async function handleAuth(e) { // proses formulir login/daftar lewat Supabase
  e.preventDefault();
  if (!sb) return setAuthMsg("Pustaka Supabase gagal dimuat. Periksa koneksi internet lalu muat ulang halaman.");
  const email = $("fUser").value.trim().toLowerCase(), password = $("fPass").value, btn = $("authSubmit");
  btn.disabled = true; setAuthMsg("Memproses...", true);
  try {
    if (authMode === "register") {
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { name: $("fName").value.trim() } } });
      if (error) return setAuthMsg(authError(error));
      if (data.user && data.user.identities && data.user.identities.length === 0) return setAuthMsg("Email sudah terdaftar. Silakan masuk."); // email sudah ada
      if (data.session) { $("authDialog").close(); return; } // konfirmasi email nonaktif: langsung masuk
      $("authForm").reset(); setAuthMsg("Pendaftaran berhasil. Cek email Anda untuk konfirmasi, lalu masuk.", true); return;
    }
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) return setAuthMsg(authError(error));
    $("authDialog").close();
  } catch (err) {
    setAuthMsg(authError(err));
  } finally {
    btn.disabled = false;
  }
}
function renderAuth() { // perbarui tampilan sesuai status login
  const on = !!currentUser;
  $("authArea").innerHTML = on ? `<span class="hello">Halo, ${escapeHtml(currentUser.name)}</span><button type="button" class="btn-out" id="btnLogout">Keluar</button>` : `<button type="button" class="btn" id="btnLogin">Masuk</button>`;
  if (on) $("btnLogout").onclick = logout; else $("btnLogin").onclick = () => openAuth("login");
  document.querySelectorAll(".login-needed").forEach((el) => (el.hidden = on)); // ajakan login
  document.querySelectorAll(".gate-body").forEach((el) => (el.hidden = !on)); // isi yang butuh login
  $("hName").value = on ? currentUser.name : ""; // isi otomatis nama di formulir hero
  $("reqMsg").textContent = ""; $("repMsg").textContent = "";
  if (on) { $("greet").textContent = `Halo, ${currentUser.name}`; renderChecklist(); setupReminder(); renderDash(); }
}

// ===== DASBOR: PERMINTAAN, LAPORAN, RINGKASAN =====
let reqView = "up"; // tab tabel: "up" = Mendatang, "hist" = Riwayat
const loadList = (base) => safeGet(userKey(base), []); // ambil daftar milik pengguna
function addRequest(type, date, note) { // simpan permintaan baru
  const list = loadList("exopick-requests");
  list.unshift({ id: Date.now(), type, date, note, status: "Menunggu" });
  safeSet(userKey("exopick-requests"), list); renderDash();
}
function renderStats() { // empat kartu ringkasan
  const reqs = loadList("exopick-requests"), cards = [
    ["Menunggu", reqs.filter((r) => r.status === "Menunggu").length, "Permintaan belum diproses", "g"],
    ["Dibatalkan", reqs.filter((r) => r.status === "Dibatalkan").length, "Permintaan dibatalkan", "r"],
    ["Laporan", loadList("exopick-reports").length, "Laporan terkirim", "b"],
    ["Berikutnya", getNext().s.name, "Pengambilan rutin terdekat", "y"]
  ];
  $("stats").innerHTML = cards.map(([l, v, d, c]) => `<article class="stat ${c}"><p>${l}</p><strong>${v}</strong><small>${d}</small></article>`).join("");
}
function renderRequests() { // tabel permintaan sesuai tab
  $("reqDate").min = todayISO(); $("hDate").min = todayISO(); // tanggal tidak boleh lampau
  const rows = loadList("exopick-requests").filter((r) => (reqView === "up") === (r.status === "Menunggu"));
  $("reqBody").innerHTML = rows.length ? rows.map((r) => `<tr><td>${r.type}</td><td><span class="pill ${r.status === "Dibatalkan" ? "cancel" : ""}">${r.status}</span></td><td>${fmtDate(r.date)}</td><td>${escapeHtml(r.note || "-")}</td><td>${r.status === "Menunggu" ? `<button type="button" class="link-btn" data-cancel="${r.id}">Batalkan</button>` : ""}</td></tr>`).join("") : `<tr><td colspan="5" class="muted">Belum ada data.</td></tr>`;
}
function renderReports() { // riwayat laporan
  const list = loadList("exopick-reports");
  $("repList").innerHTML = list.length ? list.map((r) => `<li><div><strong>${r.cat}</strong> &middot; ${fmtDate(r.date)}<br><small>${escapeHtml(r.desc)}</small></div><div class="rec-side"><span class="pill ok">${r.status}</span><small>No. ${String(r.id).slice(-6)}</small></div></li>`).join("") : `<li class="empty">Belum ada laporan.</li>`;
}
function renderActivity() { // aktivitas terbaru (gabungan permintaan dan laporan)
  const all = [...loadList("exopick-requests").map((r) => ({ id: r.id, t: `Anda mengajukan ${r.type.toLowerCase()} untuk ${fmtDate(r.date)}.` })), ...loadList("exopick-reports").map((r) => ({ id: r.id, t: `Anda mengirim laporan: ${r.cat}.` }))].sort((a, b) => b.id - a.id).slice(0, 4);
  $("activity").innerHTML = all.length ? all.map((a) => `<li>${escapeHtml(a.t)}<small>${new Date(a.id).toLocaleDateString("id-ID", { day: "numeric", month: "long" })}</small></li>`).join("") : `<li class="muted">Belum ada aktivitas.</li>`;
}
function renderDash() { renderStats(); renderRequests(); renderReports(); renderActivity(); } // perbarui seluruh dasbor
function showPanel(name) { // buka satu panel dasbor
  document.querySelectorAll(".dpanel").forEach((p) => (p.hidden = p.id !== "panel-" + name));
  document.querySelectorAll(".side-btn").forEach((b) => b.classList.toggle("active", b.dataset.panel === name));
}
function goPanel(name) { // pintasan: butuh login, lalu gulir ke dasbor
  if (!currentUser) return openAuth("login");
  showPanel(name); $("dasbor").scrollIntoView();
}
function handleHero(e) { // formulir cepat di hero
  e.preventDefault();
  if (!currentUser) return openAuth("login"); // belum login: minta masuk dulu
  addRequest($("hType").value, $("hDate").value, `Atas nama ${$("hName").value.trim()}`);
  $("heroForm").reset(); $("hName").value = currentUser.name; goPanel("ringkasan");
}
function handleRequest(e) { // formulir permintaan di dasbor
  e.preventDefault();
  addRequest($("reqType").value, $("reqDate").value, $("reqNote").value.trim());
  $("reqForm").reset(); $("reqMsg").textContent = "Permintaan tersimpan dengan status Menunggu."; showPanel("ringkasan");
}
function handleReport(e) { // formulir laporan
  e.preventDefault();
  const list = loadList("exopick-reports");
  list.unshift({ id: Date.now(), cat: $("repCat").value, desc: $("repDesc").value.trim(), date: todayISO(), status: "Diterima" });
  safeSet(userKey("exopick-reports"), list); $("repForm").reset(); $("repMsg").textContent = "Laporan tersimpan dengan status Diterima."; renderDash();
}
function cancelRequest(e) { // tombol "Batalkan" pada tabel
  const id = e.target.dataset.cancel; if (!id) return;
  safeSet(userKey("exopick-requests"), loadList("exopick-requests").map((r) => (String(r.id) === id ? { ...r, status: "Dibatalkan" } : r))); renderDash();
}

// ===== PENGINGAT DAN DAFTAR PERIKSA =====
function renderChecklist() {
  const saved = safeGet(userKey("exopick-checks"), {});
  $("checklist").innerHTML = CHECKS.map((c, i) => `<li><input type="checkbox" id="c${i}" ${saved[i] ? "checked" : ""}><span>${c}</span></li>`).join("");
  $("checklist").onchange = () => { const st = {}; CHECKS.forEach((_, i) => (st[i] = $("c" + i).checked)); safeSet(userKey("exopick-checks"), st); };
}
function showStatus({ hari, jam }) { // pesan "Pengingat tersimpan"
  const s = SCHEDULE.find((x) => String(x.day) === String(hari));
  $("reminderStatus").textContent = `Pengingat tersimpan: ${s.name}, ${jam === "60" ? "1 jam sebelum petugas datang" : "malam sebelumnya pukul 19.00"}.`;
}
function setupReminder() {
  const saved = safeGet(userKey("exopick-reminder"), null);
  $("reminderStatus").textContent = "";
  if (saved) { $("hari").value = saved.hari; $("jam").value = saved.jam; showStatus(saved); }
  $("reminderForm").onsubmit = (e) => { e.preventDefault(); const d = { hari: $("hari").value, jam: $("jam").value }; safeSet(userKey("exopick-reminder"), d); showStatus(d); };
}

// ===== MENYAMBUNGKAN TOMBOL DAN MEMULAI HALAMAN =====
document.querySelectorAll(".open-login").forEach((b) => (b.onclick = () => openAuth("login"))); // tombol Masuk di ajakan login
$("tabLogin").onclick = () => setAuthMode("login");
$("tabRegister").onclick = () => setAuthMode("register");
$("closeAuth").onclick = () => $("authDialog").close();
$("authForm").onsubmit = handleAuth;
$("heroForm").onsubmit = handleHero;
$("reqForm").onsubmit = handleRequest;
$("repForm").onsubmit = handleReport;
$("findForm").onsubmit = handleFind;
$("reqBody").onclick = cancelRequest;
$("btnRemind").onclick = () => goPanel("pengingat");
$("btnIcs").onclick = downloadIcs;
document.querySelectorAll("[data-panel]").forEach((b) => (b.onclick = () => showPanel(b.dataset.panel))); // menu samping dan pintasan
document.querySelectorAll("#panel-ringkasan .tab").forEach((b) => (b.onclick = () => { // tab Mendatang/Riwayat
  reqView = b.dataset.v;
  document.querySelectorAll("#panel-ringkasan .tab").forEach((x) => x.classList.toggle("active", x === b));
  renderRequests();
}));
document.querySelectorAll("#pilah .tab").forEach((b) => b.addEventListener("click", () => renderTips(b.dataset.type))); // tab edukasi

$("year").textContent = new Date().getFullYear();
renderNext(); renderSchedule(); renderUpcoming(); renderArea(); renderTips("organik"); renderAuth();
if (sb) { // pantau status login (juga memulihkan sesi saat halaman dimuat ulang)
  sb.auth.onAuthStateChange((_event, session) => { currentUser = toUser(session && session.user); renderAuth(); });
}
setInterval(renderNext, 60000); // perbarui hitung mundur tiap menit