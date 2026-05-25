import { Telegraf } from "telegraf";
import { checkQuota } from "./scrapper.mjs";
import { config, notifiedDates, saveCache } from "../config.mjs";


// Inisialisasi Bot dengan Telegraf
export const bot = new Telegraf(config.BOT_TOKEN);

// Helper cek member
const isTeamMember = (chatId) => config.CHAT_IDS.includes(chatId);

// Fungsi broadcast notifikasi ke seluruh tim
export async function sendTelegramMessage(message) {
  for (const chatId of config.CHAT_IDS) {
    try {
      await bot.telegram.sendMessage(chatId, message, { parse_mode: "HTML" });
      console.log(`Notif terkirim ke ${chatId}`);
    } catch (err) {
      console.error(`Gagal kirim ke Telegram ${chatId}:`, err.message);
    }
  }
}


// AUTOMATIC REGISTER BUTTON MENU KE TELEGRAM
// Menampilkan tombol menu biru di pojok kiri bawah aplikasi Telegram user
bot.telegram.setMyCommands([
  { command: "menu", description: "Menampilkan semua daftar perintah bot" },
  { command: "status", description: "Cek kuota real-time saat ini" },
  { command: "run", description: "Menjalankan otomatisasi monitoring" },
  { command: "stop", description: "Menghentikan otomatisasi monitoring" },
  { command: "listmember", description: "Melihat daftar member aktif" },
  { command: "restart_cache", description: "Reset ingatan notifikasi bot" },
  { command: "cekid", description: "Cek ID Telegram kamu" },
]).then(() => console.log("Tombol menu Telegram berhasil didaftarkan!"));


// ==========================================
// TELEGRAM COMMAND HANDLERS
// ==========================================

// --- FITUR BARU: MENU / HELP ---
bot.command(["menu", "help"], async (ctx) => {
  if (!isTeamMember(ctx.chat.id)) {
    return ctx.reply(`👋 Halo <b>${ctx.from.first_name}</b>, bot ini bersifat privat untuk tim pantau kuota.\n🆔 ID kamu: <code>${ctx.chat.id}</code>`, { parse_mode: "HTML" });
  }

  const menuMessage = `
📖 <b>MENU UTAMA BOT PANTAU KUOTA</b>

📊 <b>Monitoring & Kuota:</b>
• /status - Cek sisa kuota secara real-time detik ini juga.
• /run - Jalankan otomatisasi pengecekan (setiap 5-10s).
• /stop - Pause/Hentikan otomatisasi pengecekan kuota.
• /restart_cache - Reset ingatan notif (paksa bot kirim ulang semua kuota yang ada).

⚙️ <b>Konfigurasi Target:</b>
• /setbulan <code>[YYYY-MM]</code> - Ubah target bulan pencarian.
  <i>Contoh: /setbulan 2026-07</i>
• /setdestinasi <code>[ID_SITE]</code> - Ubah ID Site lokasi target.
  <i>Contoh: /setdestinasi 8</i>

👥 <b>Manajemen Anggota Tim:</b>
• /listmember - Tampilkan semua daftar member aktif & namanya.
• /addmember <code>[ID_USER]</code> - Daftarkan orang baru ke tim.
  <i>Contoh: /addmember 12345678</i>
• /deletemember <code>[ID_USER]</code> - Hapus orang dari daftar tim.
  <i>Contoh: /deletemember 12345678</i>

ℹ️ <b>Lainnya:</b>
• /cekid - Melihat nomor ID Telegram pribadi kamu.
`;

  await ctx.reply(menuMessage, { parse_mode: "HTML" });
});


// --- 1. FITUR STATUS REAL-TIME ---
bot.command("status", async (ctx) => {
  const chatId = ctx.chat.id;
  if (!isTeamMember(chatId)) return;

  await ctx.reply("⏳ <i>Sedang mengecek kuota real-time, tunggu sebentar...</i>", { parse_mode: "HTML" });

  try {
    const availableDates = await checkQuota();
    const infoNama = config.currentIdSite === "8" ? "Semeru" : `ID Site ${config.currentIdSite}`;
    
    let replyMessage = `📊 <b>STATUS KUOTA ${infoNama.toUpperCase()}</b>\n`;
    replyMessage += `📅 Bulan: <b>${config.currentYearMonth}</b>\n`;
    replyMessage += `🤖 Status Bot: <b>${config.isMonitoring ? "RUNNING ▶️" : "STOPPED 🛑"}</b>\n\n`;

    if (availableDates.length === 0) {
      replyMessage += "❌ Belum ada kuota yang tersedia untuk bulan ini.";
    } else {
      replyMessage += "🔥 <b>Kuota Tersedia:</b>\n";
      availableDates.forEach(item => {
        replyMessage += `• 📅 ${item.tanggal} -> 🎫 Sisa: <b>${item.kuota}</b>\n`;
      });
    }

    await ctx.reply(replyMessage, { parse_mode: "HTML" });
  } catch (error) {
    await ctx.reply(`❌ Gagal mengambil status kuota: ${error.message}`);
  }
});

// --- 2. RESTART CACHE NOTIFIKASI ---
bot.command("restart_cache", async (ctx) => {
  if (!isTeamMember(ctx.chat.id)) return;

  notifiedDates.clear();
  saveCache();

  await ctx.reply("🔄 <b>Cache Notifikasi Berhasil Direset!</b>\nBot akan mengirimkan notifikasi ulang untuk semua kuota yang aktif pada jadwal hit berikutnya.", { parse_mode: "HTML" });
});

// --- 3. MONITORING CONTROL (STOP / RUN) ---
bot.command("stop", async (ctx) => {
  if (!isTeamMember(ctx.chat.id)) return;
  config.isMonitoring = false;
  await ctx.reply("🛑 <b>Monitoring DIMATIKAN.</b>", { parse_mode: "HTML" });
});

bot.command("run", async (ctx) => {
  if (!isTeamMember(ctx.chat.id)) return;
  config.isMonitoring = true;
  await ctx.reply("▶️ <b>Monitoring DIJALANKAN KEMBALI.</b>", { parse_mode: "HTML" });
});

// --- 4. MANAJEMEN MEMBER VIA COMMAND ARGS ---
bot.command("addmember", async (ctx) => {
  if (!isTeamMember(ctx.chat.id)) return;

  // Mengambil teks setelah command /addmember
  const args = ctx.message.text.split(" ");
  const newId = parseInt(args[1]?.trim());

  if (!newId || isNaN(newId)) {
    return ctx.reply("❌ Format salah. Contoh: <code>/addmember 12345</code>", { parse_mode: "HTML" });
  }
  if (config.CHAT_IDS.includes(newId)) {
    return ctx.reply("ℹ️ ID sudah terdaftar.");
  }

  config.CHAT_IDS.push(newId);
  await ctx.reply(`✅ Sukses menambahkan member: <code>${newId}</code>`, { parse_mode: "HTML" });
});

bot.command("deletemember", async (ctx) => {
  if (!isTeamMember(ctx.chat.id)) return;

  // Mengambil teks setelah command /deletemember
  const args = ctx.message.text.split(" ");
  const targetId = parseInt(args[1]?.trim());

  if (!targetId || isNaN(targetId)) {
    return ctx.reply("❌ Format salah. Contoh: <code>/deletemember 12345</code>", { parse_mode: "HTML" });
  }

  // Cek apakah ID tersebut memang ada di dalam daftar
  if (!config.CHAT_IDS.includes(targetId)) {
    return ctx.reply("ℹ️ ID tersebut tidak ditemukan di dalam daftar member tim.");
  }

  // Proteksi agar admin utama tidak sengaja menghapus ID-nya sendiri
  if (targetId === ctx.chat.id) {
    return ctx.reply("❌ Kamu tidak bisa menghapus ID kamu sendiri.");
  }

  // Proses hapus dari array CHAT_IDS
  config.CHAT_IDS = config.CHAT_IDS.filter(id => id !== targetId);

  await ctx.reply(`🗑️ Sukses menghapus member: <code>${targetId}</code>`, { parse_mode: "HTML" });
});

bot.command("listmember", async (ctx) => {
  if (!isTeamMember(ctx.chat.id)) return;

  await ctx.reply("⏳ <i>Sedang mengambil daftar member...</i>", { parse_mode: "HTML" });

  let textList = "👥 <b>DAFTAR MEMBER TIM ACTIVE</b>\n\n";

  for (let i = 0; i < config.CHAT_IDS.length; i++) {
    const targetId = config.CHAT_IDS[i];
    let nameInfo = "Tidak diketahui";

    try {
      // Mencari info nama user berdasarkan ID melalui API Telegram
      const memberInfo = await ctx.telegram.getChat(targetId);
      
      // Menggabungkan nama depan dan nama belakang jika ada
      const firstName = memberInfo.first_name || "";
      const lastName = memberInfo.last_name || "";
      const username = memberInfo.username ? ` (@${memberInfo.username})` : "";
      
      nameInfo = `${firstName} ${lastName}`.trim() + username;
    } catch (err) {
      // Eror biasanya terjadi jika ID tersebut belum pernah chat/start ke bot ini
      nameInfo = "<i>Belum aktivasi (Pernahkah dia chat bot ini?)</i>";
    }

    textList += `${i + 1}. 🆔 <code>${targetId}</code>\n   👤 Nama: ${nameInfo}\n\n`;
  }

  await ctx.reply(textList, { parse_mode: "HTML" });
});


// --- 5. UPDATE BULAN PENCARIAN ---
bot.command("setbulan", async (ctx) => {
  if (!isTeamMember(ctx.chat.id)) return;

  const args = ctx.message.text.split(" ");
  const inputBulan = args[1]?.trim();

  if (!inputBulan || !/^\d{4}-\d{2}$/.test(inputBulan)) {
    return ctx.reply("❌ Format salah! Gunakan format <b>YYYY-MM</b>\nContoh: <code>/setbulan 2026-07</code>", { parse_mode: "HTML" });
  }

  config.currentYearMonth = inputBulan;
  notifiedDates.clear();
  saveCache();
  await ctx.reply(`📅 Bulan diubah ke: <b>${config.currentYearMonth}</b>`, { parse_mode: "HTML" });
});

// --- 6. UPDATE DESTINASI SITE ---
bot.command("setdestinasi", async (ctx) => {
  if (!isTeamMember(ctx.chat.id)) return;

  const args = ctx.message.text.split(" ");
  const inputSite = args[1]?.trim();

  if (!inputSite) {
    return ctx.reply("❌ Masukkan ID Site. Contoh: <code>/setdestinasi 8</code>", { parse_mode: "HTML" });
  }

  config.currentIdSite = inputSite;
  notifiedDates.clear();
  saveCache();

  const infoNama = config.currentIdSite === "8" ? "Semeru" : `ID Site ${config.currentIdSite}`;
  await ctx.reply(`⛰️ Destinasi diubah ke: <b>${infoNama}</b>`, { parse_mode: "HTML" });
});

// --- 7. CEK ID PENGIRIM ---
bot.command("cekid", async (ctx) => {
  await ctx.reply(`ID Telegram kamu: <code>${ctx.chat.id}</code>`, { parse_mode: "HTML" });
});