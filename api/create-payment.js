// [per area, per region]
const REGIONS = {
  Mondstadt: [30000, 250000], Liyue: [40000, 550000],
  Inazuma: [45000, 450000], Sumeru: [65000, 900000],
  Fontaine: [60000, 750000], Natlan: [65000, 800000],
  "Nod-Krai": [55000, 650000], Snezhnaya: [55000, 450000],
};
const PRICES = {
  "Daily & Resin Harian": 5000,
  "Daily & Resin Mingguan": 30000,
  "Daily & Resin Bulanan": 100000,
};
for (const [name, [area, region]] of Object.entries(REGIONS)) {
  PRICES[`Eksplorasi ${name} - Per Area`] = area;
  PRICES[`Eksplorasi ${name} - Per Region`] = region;
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { item, ifQty, ifType, nama, wa } = req.body || {};
  let name, price;
  if (ifQty !== undefined) {
    const qty = Number(ifQty);
    const rate = ifType === "Low" ? 3000 : ifType === "High" ? 5000 : 0;
    if (Number.isInteger(qty) && qty >= 1 && qty <= 150 && rate) {
      name = `Farming ${qty} IF ${ifType}`;
      price = qty * rate;
    }
  } else if (Object.prototype.hasOwnProperty.call(PRICES, item)) {
    name = item;
    price = PRICES[item];
  }
  if (!price) return res.status(400).json({ error: "Layanan tidak valid" });
  if (!nama || !wa) return res.status(400).json({ error: "Nama dan nomor WA wajib diisi" });

  const key = process.env.MIDTRANS_SERVER_KEY;
  if (!key) return res.status(500).json({ error: "Server key belum diatur" });

  const url = process.env.MIDTRANS_IS_PRODUCTION === "true"
    ? "https://app.midtrans.com/snap/v1/transactions"
    : "https://app.sandbox.midtrans.com/snap/v1/transactions";

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: "Basic " + Buffer.from(key + ":").toString("base64"),
      },
      body: JSON.stringify({
        transaction_details: { order_id: "PRZ-" + Date.now(), gross_amount: price },
        item_details: [{ id: "PRZ", name: name.slice(0, 50), price, quantity: 1 }],
        customer_details: { first_name: String(nama).slice(0, 50), phone: String(wa).slice(0, 19) },
      }),
    });
    const data = await response.json();
    return res.status(response.status).json(data);
  } catch (err) {
    return res.status(500).json({ error: "Gagal menghubungi Midtrans" });
  }
};
