// Daftar harga disimpan di server supaya tidak bisa diubah pembeli
const PRODUCTS = {
  "contoh-1": { name: "Contoh Layanan", price: 10000 },
};

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const product = PRODUCTS[req.body?.productId];
  if (!product) {
    return res.status(400).json({ error: "Produk tidak ditemukan" });
  }

  const key = process.env.MIDTRANS_SERVER_KEY;
  if (!key) {
    return res.status(500).json({ error: "Server key belum diatur" });
  }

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
        transaction_details: {
          order_id: "PRZ-" + Date.now(),
          gross_amount: product.price,
        },
        item_details: [
          { id: req.body.productId, name: product.name, price: product.price, quantity: 1 },
        ],
      }),
    });
    const data = await response.json();
    return res.status(response.status).json(data);
  } catch (err) {
    return res.status(500).json({ error: "Gagal menghubungi Midtrans" });
  }
};
