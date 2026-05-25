import dotenv from "dotenv";
dotenv.config();
import fs from "fs";

export const config = {
  BOT_TOKEN: process.env.BOT_TOKEN,
  CHAT_IDS: process.env.CHAT_IDS.split(",").map(id => parseInt(id.trim())),
  
  // State Dinamis
  isMonitoring: true,
  currentIdSite: "8",
  currentYearMonth: "2026-07"
};


// Fungsi untuk memuat data cache dari file json jika ada
const loadCache = () => {
  try {
    if (fs.existsSync("notified_cache.json")) {
      const data = fs.readFileSync("notified_cache.json", "utf-8");
      return new Set(JSON.parse(data));
    }
  } catch (e) {
    console.error("Gagal membaca file cache, membuat cache baru.");
  }
  return new Set();
};

export const notifiedDates = loadCache();

// Fungsi tambahan untuk menyimpan data ke file json
export const saveCache = () => {
  fs.writeFileSync("notified_cache.json", JSON.stringify(Array.from(notifiedDates)), "utf-8");
};