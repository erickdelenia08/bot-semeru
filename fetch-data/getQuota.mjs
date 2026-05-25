import { post } from "axios";

async function checkQuota({
  idSite = 8,
  yearMonth = "2026-05",
  sessionCookie,
}) {
  try {
    const payload = new URLSearchParams({
      action: "kapasitas",
      id_site: String(idSite),
      year_month: yearMonth,
    });

    const response = await post(
      "https://bromotenggersemeru.id/website/home/get_view",
      payload.toString(),
      {
        headers: {
          Accept: "*/*",
          "Accept-Language": "en-US,en;q=0.9",
          "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",

          Origin: "https://bromotenggersemeru.id",
          Referer: "https://bromotenggersemeru.id/",

          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36",

          "X-Requested-With": "XMLHttpRequest",

          "sec-ch-ua":
            '"Chromium";v="148", "Google Chrome";v="148", "Not/A)Brand";v="99"',
          "sec-ch-ua-mobile": "?0",
          "sec-ch-ua-platform": '"Windows"',

          "Sec-Fetch-Dest": "empty",
          "Sec-Fetch-Mode": "cors",
          "Sec-Fetch-Site": "same-origin",

          // isi cookie session terbaru
          Cookie: sessionCookie,
        },

        timeout: 15000,
      },
    );

    return response.data;
  } catch (err) {
    console.error("Request error:");

    if (err.response) {
      console.error("Status:", err.response.status);
      console.error("Data:", err.response.data);
    } else {
      console.error(err.message);
    }

    return null;
  }
}

// contoh penggunaan
(async () => {
  const result = await checkQuota({
    idSite: 8,
    yearMonth: "2026-05",

    sessionCookie: "_ga=GA1.1.xxxxx; ci_session=xxxxx; _ga_TMVP85FKW9=xxxxx",
  });

  console.log(result);
})();
