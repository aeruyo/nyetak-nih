const PRODUCTS = [
  { id: 1, name: "Kartu Nama Premium", desc: "Art Carton 260gr, laminasi doff/glossy (isi 100 pcs)", price: 45000 },
  { id: 2, name: "Banner / Spanduk Flexi", desc: "Bahan Flexi 340gr outdoor, fin. mata ayam per m²", price: 35000 },
  { id: 3, name: "Stiker Vinyl A3+", desc: "Tahan air, cocok untuk label kemasan & produk", price: 22000 },
  { id: 4, name: "Brosur A5 Full Color", desc: "Art Paper 150gr bolak-balik (1 rim / 500 lbr)", price: 185000 }
];

const DEFAULT_REVIEWS = [
  { name: "Udin Yang Pertama", rating: 5, comment: "Pembayaran QRIS super cepat dan hasil cetak kartu namanya tajam banget!", date: "17 Des 2026" },
  { name: "Ujang Snapdragon", rating: 5, comment: "Pakai kode promo CETAKHEMAT lumayan banget buat cetak brosur toko.", date: "17 Des 2026" }
];

let cart = [];
let promoApplied = false;
let currentMethod = "qris";
let lastOrder = null;

const SERVICE_FEE = 2500;
const formatRp = (n) => "Rp" + Number(n).toLocaleString("id-ID");

function loadReviews() {
  try {
    const saved = JSON.parse(localStorage.getItem("cetakkita_reviews"));
    return Array.isArray(saved) && saved.length ? saved : DEFAULT_REVIEWS;
  } catch {
    return DEFAULT_REVIEWS;
  }
}

function saveReview(review) {
  const list = loadReviews();
  list.unshift(review);
  localStorage.setItem("cetakkita_reviews", JSON.stringify(list));
  renderReviews();
}

function renderProducts() {
  const grid = document.getElementById("productGrid");
  grid.innerHTML = PRODUCTS.map(p => `
    <div class="card">
      <div>
        <h3>${p.name}</h3>
        <p class="desc">${p.desc}</p>
        <div class="price">${formatRp(p.price)}</div>
      </div>
      <div class="card-controls">
        <input type="number" min="1" value="1" id="qty-${p.id}" />
        <button class="btn-primary full-width" onclick="addToCart(${p.id})">+ Keranjang</button>
      </div>
    </div>
  `).join("");
}

function renderReviews() {
  const list = loadReviews();
  const container = document.getElementById("reviewsList");
  container.innerHTML = list.map(r => `
    <div class="review-card">
      <div class="review-head">
        <strong>${r.name}</strong>
        <span>${"⭐".repeat(Number(r.rating))}</span>
      </div>
      <p style="margin:0 0 8px;">${r.comment}</p>
      <small class="muted">${r.date}</small>
    </div>
  `).join("");
}

function addToCart(id) {
  const qty = Math.max(1, parseInt(document.getElementById(`qty-${id}`).value || "1", 10));
  const product = PRODUCTS.find(p => p.id === id);
  const existing = cart.find(i => i.id === id);
  if (existing) existing.qty += qty;
  else cart.push({ ...product, qty });
  updateCartUI();
}

function removeFromCart(id) {
  cart = cart.filter(i => i.id !== id);
  updateCartUI();
}

function calcTotals() {
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const discount = promoApplied ? Math.round(subtotal * 0.15) : 0;
  const fee = cart.length ? SERVICE_FEE : 0;
  const total = Math.max(0, subtotal - discount + fee);
  return { subtotal, discount, fee, total };
}

function updateCartUI() {
  document.getElementById("cartCount").textContent = cart.reduce((s, i) => s + i.qty, 0);
  const itemsEl = document.getElementById("cartItems");
  if (!cart.length) {
    itemsEl.innerHTML = `<p class="muted">Keranjang masih kosong. Silakan pilih produk di katalog.</p>`;
  } else {
    itemsEl.innerHTML = cart.map(i => `
      <div class="cart-item">
        <div>
          <strong>${i.name}</strong><br />
          <small class="muted">${i.qty} x ${formatRp(i.price)}</small>
        </div>
        <div style="display:flex;align-items:center;gap:10px;">
          <strong>${formatRp(i.price * i.qty)}</strong>
          <button class="icon-btn" onclick="removeFromCart(${i.id})">&times;</button>
        </div>
      </div>
    `).join("");
  }

  const { subtotal, discount, fee, total } = calcTotals();
  document.getElementById("subtotalText").textContent = formatRp(subtotal);
  document.getElementById("discountText").textContent = "-" + formatRp(discount);
  document.getElementById("feeText").textContent = formatRp(fee);
  document.getElementById("totalText").textContent = formatRp(total);
}

function openModal(id) {
  document.getElementById(id).classList.remove("hidden");
}
function closeModal(id) {
  document.getElementById(id).classList.add("hidden");
}

function renderPaymentMethod(method) {
  currentMethod = method;
  document.querySelectorAll(".pay-tab").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.method === method);
  });

  const detail = document.getElementById("paymentDetail");
  if (method === "qris") {
    detail.innerHTML = `
      <div style="text-align:center;">
        <p style="margin:0;">Scan QRIS menggunakan BCA Mobile, GoPay, OVO, DANA, atau ShopeePay</p>
        <div class="qr-placeholder">QRIS DEMO<br/>CETAKKITA PAY</div>
        <button class="btn-primary full-width" onclick="completePayment('QRIS Instan')">Saya Sudah Bayar (Simulasi)</button>
      </div>
    `;
  } else if (method === "ewallet") {
    detail.innerHTML = `
      <div class="form-grid">
        <label>Pilih E-Wallet</label>
        <select id="ewalletProvider">
          <option value="GoPay">GoPay</option>
          <option value="OVO">OVO</option>
          <option value="DANA">DANA</option>
          <option value="ShopeePay">ShopeePay</option>
        </select>
        <input type="tel" id="ewalletPhone" placeholder="Nomor HP (contoh: 081234567890)" value="081234567890" />
        <button class="btn-primary full-width" onclick="completePayment('E-Wallet - ' + document.getElementById('ewalletProvider').value)">Bayar Sekarang</button>
      </div>
    `;
  } else if (method === "va") {
    detail.innerHTML = `
      <div class="form-grid">
        <label>Pilih Bank Virtual Account</label>
        <select id="vaBank" onchange="document.getElementById('vaNum').textContent = '8801' + (this.value === 'BCA' ? '01' : this.value === 'Mandiri' ? '02' : '03') + '20269988'">
          <option value="BCA">BCA Virtual Account</option>
          <option value="Mandiri">Mandiri Virtual Account</option>
          <option value="BRI">BRI Virtual Account</option>
        </select>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;padding:12px;border-radius:10px;text-align:center;">
          <small class="muted">Nomor Virtual Account (Demo)</small>
          <div id="vaNum" style="font-size:1.3rem;font-weight:800;letter-spacing:1px;">88010120269988</div>
        </div>
        <button class="btn-primary full-width" onclick="completePayment('Virtual Account ' + document.getElementById('vaBank').value)">Konfirmasi Pembayaran</button>
      </div>
    `;
  } else if (method === "card") {
    detail.innerHTML = `
      <div class="form-grid">
        <input type="text" placeholder="Nomor Kartu (Demo: 4242 4242 4242 4242)" value="4242 4242 4242 4242" />
        <div class="form-row">
          <input type="text" placeholder="MM/YY" value="12/29" />
          <input type="text" placeholder="CVV" value="123" />
        </div>
        <div id="otpBox" style="display:none;background:#eff6ff;padding:12px;border-radius:10px;">
          <small><strong>Verifikasi 3D Secure:</strong> Masukkan OTP demo <code>123456</code></small>
          <input type="text" id="otpInput" placeholder="Masukkan OTP" style="margin-top:6px;" value="123456" />
        </div>
        <button id="cardPayBtn" class="btn-primary full-width" onclick="handleCardPay()">Lanjut Verifikasi 3D Secure</button>
      </div>
    `;
  }
}

function handleCardPay() {
  const otpBox = document.getElementById("otpBox");
  const btn = document.getElementById("cardPayBtn");
  if (otpBox.style.display === "none") {
    otpBox.style.display = "block";
    btn.textContent = "Verifikasi OTP & Bayar";
  } else {
    completePayment("Kartu Debit/Kredit (3DS Verified)");
  }
}

function completePayment(methodLabel) {
  const totals = calcTotals();
  const orderId = document.getElementById("payOrderId").textContent;
  const now = new Date().toLocaleString("id-ID");

  lastOrder = { orderId, methodLabel, totals, items: [...cart], date: now };

  const invoiceHtml = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
      <div>
        <h4 style="margin:0;">E-Invoice CetakKita</h4>
        <small class="muted">${orderId} • ${now}</small>
      </div>
      <span class="badge" style="margin:0;background:#dcfce7;color:#166534;">LUNAS</span>
    </div>
    <p style="margin:6px 0;"><strong>Metode Pembayaran:</strong> ${methodLabel}</p>
    <hr class="divider" />
    ${lastOrder.items.map(i => `<div class="summary-row"><span>${i.name} (${i.qty}x)</span><span>${formatRp(i.price * i.qty)}</span></div>`).join("")}
    <hr class="divider" />
    <div class="summary-row total"><span>Total Dibayar</span><strong>${formatRp(lastOrder.totals.total)}</strong></div>
  `;

  document.getElementById("invoiceContent").innerHTML = invoiceHtml;
  cart = [];
  promoApplied = false;
  document.getElementById("promoInput").value = "";
  document.getElementById("promoMsg").textContent = "";
  updateCartUI();

  closeModal("paymentModal");
  openModal("invoiceModal");
}

document.addEventListener("DOMContentLoaded", () => {
  renderProducts();
  renderReviews();
  updateCartUI();

  document.getElementById("openCartBtn").addEventListener("click", () => openModal("cartModal"));

  document.querySelectorAll("[data-close]").forEach(el => {
    el.addEventListener("click", () => closeModal(el.dataset.close));
  });

  document.getElementById("applyPromoBtn").addEventListener("click", () => {
    const code = document.getElementById("promoInput").value.trim().toUpperCase();
    const msg = document.getElementById("promoMsg");
    if (code === "CETAKHEMAT") {
      promoApplied = true;
      msg.textContent = "Kode CETAKHEMAT berhasil diterapkan! Diskon 15%.";
    } else {
      promoApplied = false;
      msg.textContent = "Kode promo tidak valid. Coba: CETAKHEMAT";
    }
    updateCartUI();
  });

  document.getElementById("goToPaymentBtn").addEventListener("click", () => {
    if (!cart.length) return alert("Keranjang masih kosong!");
    const { total } = calcTotals();
    document.getElementById("payOrderId").textContent = "INV-" + Math.floor(100000 + Math.random() * 900000);
    document.getElementById("payTotalAmount").textContent = formatRp(total);
    closeModal("cartModal");
    renderPaymentMethod("qris");
    openModal("paymentModal");
  });

  document.querySelectorAll(".pay-tab").forEach(btn => {
    btn.addEventListener("click", () => renderPaymentMethod(btn.dataset.method));
  });

  document.getElementById("feedbackForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("fbName").value.trim();
    const rating = parseInt(document.getElementById("fbRating").value, 10);
    const comment = document.getElementById("fbComment").value.trim();
    if (!name || !comment) return;
    saveReview({
      name,
      rating,
      comment,
      date: new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })
    });
    e.target.reset();
    closeModal("invoiceModal");
    document.getElementById("ulasan").scrollIntoView({ behavior: "smooth" });
  });
});
