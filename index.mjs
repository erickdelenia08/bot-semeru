import { config, notifiedDates, saveCache } from "./config.mjs";
import { checkQuota } from "./utils/scrapper.mjs";
import { sendTelegramMessage, bot} from "./utils/telegram.mjs";


function randomInterval() {
  return Math.floor(Math.random() * 5000) + 5000; // Jeda 5-10 detik
}

async function startApp() {
  try {
    if (!config.isMonitoring) {
      console.log("Monitoring is PAUSED...");
      return;
    }

    const availableDates = await checkQuota();

    if (availableDates.length === 0) {
      console.log("Belum ada kuota tersedia");
      return;
    }

    for (const item of availableDates) {
      const uniqueKey = `${config.currentIdSite}-${config.currentYearMonth}-${item.tanggal}-${item.kuota}`;

      if (notifiedDates.has(uniqueKey)) continue;

      const destName = config.currentIdSite === "8" ? "SEMERU" : `SITE ID ${config.currentIdSite}`;
      const message = `
🔥 KUOTA ${destName} TERSEDIA 🔥

📅 ${item.tanggal}
🎫 Sisa Kuota: <b>${item.kuota}</b>

🌐 https://bromotenggersemeru.id/
`;

      await sendTelegramMessage(message);
      notifiedDates.add(uniqueKey);
      saveCache(); // Simpan cache ke file JSON lokal agar tidak hilang saat mati/restart VPS
    }

  } catch (error) {
    console.error(`[EROR] Terjadi kesalahan: ${error.message}`);
  } finally {
    const next = randomInterval();
    console.log(`Next check: ${next / 1000}s\n`);
    setTimeout(startApp, next);
  }
}

// 1. Jalankan polling Telegram Bot (Telegraf)
bot.launch().then(() => {
  console.log("Telegraf Bot is successfully running...");
});

// 2. Jalankan aplikasi scraper utama pertama kali
startApp();

// Handle shutdown agar bot Telegraf mati dengan bersih saat PM2 di-restart
process.once("SIGINT", () => bot.stop("SIGINT"));