import axios from "axios";
import { load } from "cheerio";
import { config } from "../config.mjs";

const URL = "https://bromotenggersemeru.id/website/home/get_view";

const headers = {
  Accept: "*/*",
  "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
  Origin: "https://bromotenggersemeru.id",
  Referer: "https://bromotenggersemeru.id/",
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36",
  "X-Requested-With": "XMLHttpRequest",
};

function extractAvailableDates(html) {
  const available = [];
  if (html.includes("Quota belum tersedia")) return available;

  const $ = load(html);
  $("tbody tr").each((_, el) => {
    const tanggal = $(el).find("td").eq(0).text().trim();
    const kuotaText = $(el).find(".text-green").text().trim();

    if (kuotaText) {
      available.push({ tanggal, kuota: kuotaText });
    }
  });
  return available;
}

export async function checkQuota() {
  console.log(`[Pengecekan] Site ID: ${config.currentIdSite} | Bulan: ${config.currentYearMonth}`);

  const payload = `action=kapasitas&id_site=${config.currentIdSite}&year_month=${config.currentYearMonth}`;

  const response = await axios.post(URL, payload, { headers, timeout: 5000 });
  return extractAvailableDates(response.data);
}