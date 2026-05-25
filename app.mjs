import axios from "axios";
import { load } from "cheerio";
import dotenv from "dotenv";

dotenv.config();

const BOT_TOKEN = process.env.BOT_TOKEN;
const CHAT_IDS = process.env.CHAT_IDS.split(",");
const CHECK_INTERVAL = Number(process.env.CHECK_INTERVAL || 20000);

const URL = "https://bromotenggersemeru.id/website/home/get_view";

const headers = {
  Accept: "*/*",
  "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
  Origin: "https://bromotenggersemeru.id",
  Referer: "https://bromotenggersemeru.id/",
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36",
  "X-Requested-With": "XMLHttpRequest",
};

// bulan yang ingin dicek
const payload = "action=kapasitas&id_site=8&year_month=2026-07";
const payload = "action=kapasitas&id_site=7&year_month=2026-05&jenis_kegiatan=Berkunjung";

// supaya tidak spam notif
const notifiedDates = new Set();

function randomInterval() {
  return Math.floor(Math.random() * 10000) + 2000;
}

async function sendTelegramMessage(message) {
  for (const chatId of CHAT_IDS) {
    try {
      await axios.post(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
        chat_id: chatId,
        text: message,
        parse_mode: "HTML",
      });

      console.log(`Notif terkirim ke ${chatId}`);
    } catch (err) {
      console.error("Telegram error:", err.message);
    }
  }
}

function extractAvailableDates(html) {
  const available = [];

  // jika belum buka kuota
  if (html.includes("Quota belum tersedia")) {
    return available;
  }

  const $ = load(html);

  $("tbody tr").each((_, el) => {
    const tanggal = $(el).find("td").eq(0).text().trim();

    const kuotaText = $(el).find(".text-green").text().trim();

    // hanya ambil yang ada angka kuota
    if (kuotaText) {
      available.push({
        tanggal,
        kuota: kuotaText,
      });
    }
  });

  return available;
}

async function checkQuota() {
  try {
    console.log("Checking quota...");

    const response = await axios.post(URL, payload, {
      headers,
      timeout: 5000,
    });

    const html = response.data;
    console.log(typeof html);
    console.log(html);

    const availableDates = extractAvailableDates(html);

    if (availableDates.length === 0) {
      console.log("Belum ada kuota tersedia");
      return;
    }

    for (const item of availableDates) {
      const uniqueKey = `${item.tanggal}-${item.kuota}`;

      // hindari notif berulang
      if (notifiedDates.has(uniqueKey)) {
        continue;
      }

      const message = `
🔥 KUOTA SEMERU TERSEDIA 🔥

📅 ${item.tanggal}
🎫 Sisa Kuota: ${item.kuota}

🌐 https://bromotenggersemeru.id/
`;

      await sendTelegramMessage(message);

      notifiedDates.add(uniqueKey);

      console.log("Notif sent:", uniqueKey);
    }
  } catch (err) {
    console.error("Check error:", err.message);
  }
}

// async function loop() {
//   await checkQuota();

//   const next = randomInterval();

//   console.log(`Next check: ${next / 1000}s`);

//   setTimeout(loop, next);
// }

async function loop() {
  try {
    await checkQuota();
  } catch (error) {
    console.error(`[EROR] Gagal cek kuota: ${error.message}`);
  } finally {
    const next = randomInterval();
    console.log(`Next check: ${next / 1000}s\n`);
    setTimeout(loop, next);
  }
}

loop();
