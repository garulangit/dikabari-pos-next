// Run against the local build. Route every request in memory, including images.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { me } from "@pos/shared";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../dist/", import.meta.url));
const output = process.env.POS_SCREENSHOT_DIR;
if (output) mkdirSync(output, { recursive: true });
const sizes = [
  [390, 844],
  [844, 390],
  [768, 1024],
  [1024, 768],
  [1440, 900],
];
const menu = [
  ["Seblak Komplit Spesial", "Seblak", "🍲", 15000],
  ["Es Kopi Susu", "Minuman", "🥤", 18000],
  ["Nasi Goreng Kampung", "Nasi", "🍛", 22000],
  ["Mie Ayam Bakso", "Mie", "🍜", 17000],
  ["Es Jeruk", "Minuman", "🍊", 8000],
  ["Teh Manis", "Minuman", "🍵", 5000],
  ["Ayam Geprek", "Nasi", "🍗", 20000],
  ["Roti Bakar", "Camilan", "🥪", 12000],
  ["Kopi Hitam", "Minuman", "☕", 9000],
  ["Pangsit Goreng", "Camilan", "🥟", 10000],
  ["Kentang Goreng", "Camilan", "🍟", 14000],
  ["Donat Gula", "Camilan", "🍩", 7000],
  ["Nasi Putih", "Nasi", "🍚", 6000],
  ["Es Krim", "Camilan", "🍨", 9000],
  ["Sate Ayam", "Lauk", "🍢", 24000],
  ["Telur Ceplok", "Lauk", "🍳", 5000],
  ["Bakso Kuah", "Bakso", "🍲", 18000],
  ["Croissant", "Camilan", "🥐", 12000],
];
const levels = Array.from({ length: 11 }, (_, i) => ({ name: "Level " + i, price: i * 1000 }));
const toppings = ["Ayam", "Pangsit", "Telur", "Bakso"].map((name, i) => ({
  name,
  price: 2000 + i * 500,
  image_product_id: [7, 10, 16, 17][i],
}));
const modifiers = [
  { name: "Level pedas", required: true, multiple: false, options: levels },
  { name: "Topping", required: false, multiple: true, options: toppings },
];
const products = menu.map(([name, category, , price], i) => ({
  id: i + 1,
  name,
  category,
  price,
  kind: "product",
  usage: "sale",
  cost: 3500,
  track_stock: true,
  stock: i === 0 ? 5 : 35 - i,
  held: i === 0 ? 2 : 0,
  low_stock_threshold: 5,
  sku: "KD-" + (i + 101),
  image: "demo.png",
  archived_at: null,
  available: true,
  active: true,
  barcode: null,
  description: null,
  variants: [],
  flexible_price: false,
  catalog_key: String(i).padStart(64, "0"),
  choose_on_click: i === 0,
  modifiers: i === 0 ? modifiers : i === 17 ? [{ ...modifiers[1], required: true }] : [],
}));
const rows = Array.from({ length: 20 }, (_, i) => ({
  id: i + 1,
  number: "DK-000" + (i + 1),
  queue_number: i + 1,
  cashier_name: "Dewi",
  payment_method: i % 2 ? "cash" : "qris",
  order_type: "dine_in",
  subtotal: 18000 + i * 3000,
  discount: 0,
  total: 18000 + i * 3000,
  deposit: 0,
  deposit_method: null,
  paid: 18000 + i * 3000,
  change: 0,
  cost: 7000,
  status: "completed",
  created_at: new Date(Date.UTC(2026, 10, i + 1, 4)).toISOString(),
  refunded_at: null,
  refund_reason: null,
  repair_reference: null,
}));
const data = {
  me: {
    permissions: {
      dashboard: true,
      katalog: true,
      stok: true,
      laporan: true,
      servis: true,
      diskon: true,
      refund: true,
    },
    prevent_negative: true,
    logo: null,
    id: 1,
    name: "Dewi",
    username: "dewi",
    google_email: null,
    role: "owner",
    merchant_id: 1,
    session_version: 1,
    business: "Kedai Sore",
    enabled: true,
    repairs_enabled: true,
    until: "2028-12-31T00:00:00Z",
    paper_width: 58,
    receipt_footer: null,
    phone: null,
    address: null,
    qris_image: null,
    cashier_discount: 10,
  },
  heartbeat: { ok: true },
  health: { ok: true, env: "test", monthly_price: 35000, trial_days: 14 },
  terminal: { shift: 1, scope: crypto.randomUUID(), products, frequent: [1, 2, 3], next_queue: 8 },
  repairs: { tickets: [], customers: [], techs: [] },
  "repairs/config": {
    repairs_enabled: true,
    repair_slug: null,
    repair_prefix: "KD",
    repair_phone: null,
    repair_show_logo: false,
    repair_terms: null,
    repair_message: null,
    repair_warranty_days: 0,
    repair_labels: ["Perangkat", "Merek", "Model", "Seri"],
    repair_fields: [],
    repair_categories: [],
  },
  products,
  shifts: [],
  "option-groups": [],
  "pay/reviews": [],
  sales: rows,
  reports: {
    rows,
    low: products.slice(0, 1),
    top: products.slice(0, 6).map((x, i) => ({ name: x.name, units: 35 - i * 4 })),
    flows: ["cash", "qris"].map((payment_method) => ({
      payment_method,
      deposits: 0,
      returns: 0,
      refunds: 0,
    })),
  },
};
function image(id) {
  const color = [
    "f8eadd",
    "eee8e0",
    "fdf2cb",
    "ffe5dc",
    "ffefd8",
    "e5efd9",
    "ffe6cd",
    "f3e3ce",
    "e8d9cc",
    "f4ebdf",
  ][id % 10];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 120">
    <rect width="180" height="120" fill="#${color}"/>
    <text x="90" y="84" font-family="Noto Color Emoji" font-size="68" text-anchor="middle">${menu[id - 1][2]}</text></svg>`;
}
// Fail on fixture drift before waiting for a screen that cannot load.
me.output.parse(data.me);
const browser = await chromium.launch({ executablePath: process.env.POS_TEST_BROWSER });
async function openProfile(width, height) {
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: width < 1200,
    locale: "id-ID",
    timezoneId: "Asia/Jakarta",
    serviceWorkers: "block",
  });
  page.setDefaultTimeout(4500);
  await page.clock.setFixedTime(new Date("2026-11-20T06:00:00Z"));
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const mock = { ...data };
  const failures = new Set();
  const notifications = [
    [
      "sys-low",
      "stock",
      "1 produk stok menipis",
      "Stok sudah di batas menipis. Periksa menu Produk.",
    ],
    ["sys-repair", "repair", "2 servis siap diambil", "Hubungi pelanggan untuk pengambilan."],
    ["1", "admin", "Informasi langganan", "Langganan sudah diperpanjang."],
  ].map(([id, kind, title, body], i) => ({
    id,
    kind,
    title,
    body,
    created_at: "2026-11-20T04:15:00Z",
    read: i > 1,
  }));
  await page.route("**/*", async (route) => {
    const { pathname, origin } = new URL(route.request().url());
    if (origin !== "http://localhost:5173") return route.abort();
    if (pathname.startsWith("/api/file/products/"))
      return route.fulfill({
        body: image(Number(pathname.split("/").at(-1))),
        contentType: "image/svg+xml",
      });
    if (pathname.startsWith("/api/")) {
      const key = pathname.slice(5);
      if (failures.has(key))
        return route.fulfill({
          status: 503,
          json: { error: { code: "internal", message: "Layanan tidak tersedia" } },
        });
      if (key === "notifications/read") {
        const { keys, ids } = route.request().postDataJSON();
        for (const n of notifications)
          if (keys.includes(n.id) || ids.includes(+n.id)) n.read = true;
        return route.fulfill({ json: { ok: true } });
      }
      if (key === "notifications")
        return route.fulfill({
          json: { items: notifications, unread: notifications.filter((n) => !n.read).length },
        });
      if (key === "sales")
        return route.fulfill({
          json: rows.filter((x) => x.number.includes(route.request().postDataJSON().q)),
        });
      if (!(key in mock)) errors.push("Missing mock: " + key);
      return route.fulfill({ json: mock[key] ?? [] });
    }
    return route.fulfill({ path: root + (pathname === "/" ? "index.html" : pathname.slice(1)) });
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const save = async () => {
    await button("Simpan tampilan").click();
    await page.getByText("Tampilan tersimpan.", { exact: true }).waitFor();
  };
  return { page, mock, errors, failures, button, save };
}

async function checkFreshProfile() {
  const { page, errors, button, save } = await openProfile(360, 800);
  try {
    await page.goto("http://localhost:5173/#/kasir");
    await page.locator('html[data-layout="modern"] .modern-nav').waitFor();
    assert.equal(await page.evaluate(() => localStorage.getItem("pos-shell-theme")), null);
    await page.emulateMedia({ colorScheme: "dark" });
    await page.locator('html[data-theme="dark"]').waitFor();
    await page.emulateMedia({ colorScheme: "light" });
    await page.locator('html[data-theme="light"]').waitFor();
    await button("Profil").click();
    await button("Tampilan").click();
    for (const name of ["Modern", "Kotak", "Terang"])
      assert.equal(await button(name).getAttribute("aria-pressed"), "true");
    await button("Klasik").click();
    await button("Baris").click();
    await button("Gelap").click();
    await page.getByText("Perubahan belum disimpan.", { exact: true }).waitFor();
    assert.equal(await page.locator("html").getAttribute("data-layout"), "modern");
    await save();
    await page.reload();
    await page.locator('html[data-layout="side"][data-theme="dark"] .sidebar').waitFor();
    await page.locator('[data-menu="Kasir"]').click();
    await page.locator(".shelf.list").waitFor();
    assert.deepEqual(errors, []);
    console.log("360x800 fresh Modern -> saved Klasik/Baris/Gelap after reload OK");
  } finally {
    await page.close();
  }
}

async function check(width, height) {
  const { page, mock, errors, failures, button, save } = await openProfile(width, height);
  const find = (q) => page.locator(q).first();
  const click = async (q) => find(q).click();
  const go = async (route, q) => {
    await page.evaluate((r) => {
      location.hash = "#/" + r;
    }, route);
    await find(q).waitFor();
  };
  const size = async (q) => find(q).boundingBox();
  const capture = async (name) => {
    if (name.startsWith("tampilan") && height < 550) {
      await find(".display-settings").evaluate((el) => el.scrollIntoView({ block: "center" }));
    }
    await page.evaluate(() => document.fonts.ready);
    await page.mouse.move(1, 1);
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    await page.evaluate(() =>
      Promise.all(
        Array.from(document.images, (img) =>
          img.complete && img.getBoundingClientRect().width > 0
            ? img.decode().catch(() => {})
            : undefined,
        ),
      ),
    );
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      name + " overflow at " + width,
    );
    if (output)
      await page.screenshot({
        path: output + "/" + name + "-" + width + "x" + height + ".png",
        animations: "disabled",
      });
  };
  try {
    await page.goto("http://localhost:5173/#/akun");
    await button("Tampilan").click();
    await button("Klasik").click();
    await save();
    const grid = ".shelf article>button:first-child";
    await go("kasir", grid);
    const bottom = width < 640 || width <= height;
    assert.equal(
      await find(".terminal").getAttribute("data-layout-mode"),
      bottom ? "bottom" : "columns",
    );
    await click(grid);
    assert.match(await find(".options-main").innerText(), /Stok tersedia 3 unit/);
    await page.locator("input[name=g0]").nth(3).check();
    await click(".option-tile");
    assert.match(await find(".options-add").innerText(), /Rp20.000/);
    await click(".options-add");
    await page.locator(grid).nth(1).click();
    await page.locator(grid).nth(2).click();
    await find(".order-lines > :nth-child(3)").waitFor();
    assert.equal(await find("html").getAttribute("data-layout"), "side");
    await capture("kasir-klasik");
    const panel = await size(".basket");
    const shelf = await size(".catalog-col");
    assert.ok(bottom ? shelf.y + shelf.height <= panel.y : shelf.x + shelf.width <= panel.x);
    assert.ok(panel.y + panel.height <= height);
    assert.ok(await find(".basket").evaluate((el) => el.scrollWidth <= el.clientWidth));
    assert.ok(
      await find(".shelf .star").evaluate((el) => el.offsetWidth >= 44 && el.offsetHeight >= 44),
    );
    if (bottom) await click(".jump");
    await capture("pesanan-klasik");
    assert.ok(await find(".basket").evaluate((el) => el.scrollWidth <= el.clientWidth));
    if (bottom) await click(".return-menu");
    await go("akun", ".subnav");
    await button("Tampilan").click();
    assert.equal(await button("Klasik").getAttribute("aria-pressed"), "true");
    assert.equal(
      await page.getByRole("group", { name: "Tema", exact: true }).getByRole("button").count(),
      2,
    );
    await capture("tampilan-klasik");
    await button("Modern").click();
    await save();
    await find(".modern-nav").waitFor();
    const navLabels = () => page.locator(".modern-nav button").allInnerTexts();
    assert.deepEqual(await navLabels(), ["Home", "Transaksi", "Kasir", "Katalog", "Profil"]);
    assert.equal(await page.locator(".sidebar").count(), 0);
    assert.equal(await page.locator("[data-section=Servis]").count(), 0);
    assert.equal(await button("Modern").getAttribute("aria-pressed"), "true");
    await capture("tampilan-modern");
    const navY = (await size(".modern-nav")).y;
    const checkCenter = async () => {
      const center = await size(".modern-nav [data-menu=Kasir]");
      const cart = await size(".modern-nav [data-menu=Kasir] .nav-symbol");
      const side = await size(".modern-nav [data-menu=Riwayat] .nav-symbol");
      assert.ok(Math.abs(center.x + center.width / 2 - width / 2) <= 1);
      assert.ok(cart.y < side.y && cart.height > side.height);
    };
    await checkCenter();
    assert.ok(
      await page
        .locator(".modern-nav button")
        .evaluateAll((els) =>
          els.every((el) => el.clientHeight >= 48 && el.scrollWidth <= el.clientWidth),
        ),
    );
    await click(".modern-nav [data-menu=Kasir]");
    await find(grid).waitFor();
    assert.deepEqual(await page.locator(".register-tabs button").allInnerTexts(), [
      "Kasir",
      "Servis",
    ]);
    assert.equal(await find(".register-tabs [aria-current]").innerText(), "Kasir");
    const tabs = await size(".register-tabs");
    const chips = await size(".chips");
    assert.ok(tabs.y + tabs.height <= chips.y && chips.y + chips.height <= (await size(grid)).y);
    assert.equal(
      await find(".terminal").getAttribute("data-layout-mode"),
      bottom ? "bottom" : "columns",
    );
    assert.match(await find(bottom ? ".jump" : ".checkout").innerText(), /Rp60.000/);
    const modernPanel = await size(".basket");
    assert.ok(modernPanel.y + modernPanel.height <= navY);
    await capture("kasir-modern");
    // Saving appearance pins the color, so system changes no longer toggle it.
    await button("Mode gelap").click();
    await find('html[data-theme="dark"]').waitFor();
    await capture("kasir-modern-gelap");
    await button("Mode terang").click();
    await click("[data-section=Servis]");
    await button("Terima servis").waitFor();
    assert.equal(await find(".modern-nav [aria-current]").innerText(), "Kasir");
    assert.equal(await find(".register-tabs [aria-current]").innerText(), "Servis");
    await capture("servis-modern");
    await click("[data-section=Kasir]");
    await find(grid).waitFor();
    assert.match(await find(bottom ? ".jump" : ".checkout").innerText(), /Rp60.000/);
    assert.equal(await page.locator(".order-bar").count(), bottom ? 1 : 0);
    await find(".catalog-scroll").evaluate((el) => (el.scrollTop = el.scrollHeight));
    assert.equal((await size(".chips")).y, chips.y);
    assert.equal((await size(".basket")).y, modernPanel.y);
    await find(".catalog-scroll").evaluate((el) => (el.scrollTop = 0));
    if (bottom) {
      assert.match(await find(".jump").innerText(), /3 item/);
      await button("Bayar").click();
      assert.match(await find(".pay-dialog[open]").innerText(), /3 item\s*Rp60.000/);
      await button("Tutup pembayaran").click();
      await click(".jump");
    }
    assert.equal(await page.locator(".basket-tabs [role=tab]").count(), 2);
    await capture("pesanan-modern");
    await click(".discount-toggle");
    const discount = page.getByLabel("Diskon rupiah");
    await discount.selectText();
    await discount.pressSequentially("1000");
    assert.equal(await discount.inputValue(),"1.000");
    await discount.selectText();
    await discount.evaluate(el=>{
      const clipboardData=new DataTransfer();
      clipboardData.setData("text/plain","Rp12.000");
      el.dispatchEvent(new ClipboardEvent("paste",{clipboardData,bubbles:true,cancelable:true}));
    });
    assert.equal(await discount.inputValue(),"12.000");
    assert.match(await find(".checkout").innerText(), /Rp48.000/);
    await discount.fill("1000");
    assert.match(await find(".checkout").innerText(), /Rp59.000/);
    const discounted = await size(".checkout");
    assert.ok(discounted.y + discounted.height <= navY, "Bar bayar tertutup ketika mengisi diskon");
    if (bottom) {
      await click(".return-menu");
      assert.match(await find(".jump").innerText(), /Rp59.000/);
      await click(".jump");
    }
    await discount.fill("0");
    await click(".discount-toggle");
    await button("Mode gelap").click();
    await find('html[data-theme="dark"]').waitFor();
    await click(".edit-line");
    await page.locator("input[name=g0]").nth(5).check();
    if (bottom) await click(".recap-toggle");
    await capture("submenu-gelap");
    assert.ok(
      await find(".options-add").evaluate((el) => {
        const r = el.getBoundingClientRect();
        return (
          r.bottom <= innerHeight &&
          el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        );
      }),
    );
    await click(".options-add");
    assert.match(await find(".checkout").innerText(), /Rp62.000/);
    await button("Mode terang").click();
    if (bottom) await click(".return-menu");
    for (let n = 3; n < 13; n++) await page.locator(grid).nth(n).click();
    if (bottom) await click(".jump");
    await find(".order-line:nth-child(13)").waitFor();
    const pay = await size(".checkout");
    const items = await size(".order-lines");
    console.log(
      width,
      height,
      "items",
      Math.round(items.height),
      "pay",
      Math.round(pay.y + pay.height),
    );
    assert.ok(items.height >= 48 && pay.y + pay.height <= navY);
    await find(".order-lines").evaluate((el) => (el.scrollTop = el.scrollHeight));
    assert.equal((await size(".checkout")).y, pay.y);
    if (bottom) await click(".return-menu");
    await click(".notif-wrap>button");
    await click(".notif-history-toggle");
    await capture("notifikasi");
    const notif = await size(".notif-panel");
    assert.ok(notif.y + notif.height <= navY);
    await click(".notif-close");
    await page.getByText(/Riwayat notifikasi .2./).waitFor();
    failures.add("notifications/read");
    await click(".notif-close");
    await find(".notif-panel [role=alert]").waitFor();
    await page.keyboard.press("Escape");
    await find(".notif-panel").waitFor({ state: "hidden" });
    await click(".modern-nav [data-menu=Katalog]");
    await find(".catalog-list article").waitFor();
    await capture("produk");
    assert.ok((await size(".catalog-list h3")).width > 75);
    if (width === 390) {
      await page.locator(".catalog-list article").first().getByText("Edit",{exact:true}).click();
      const price = page.getByLabel("Harga jual", {exact:true});
      assert.equal(await price.inputValue(), "15.000");
      assert.equal(await page.getByLabel("Modal", {exact:true}).inputValue(),"3.500");
      await price.fill("12000");
      assert.equal(await price.inputValue(),"12.000");
      assert.equal(await price.evaluate(el=>new FormData(el.form).get("price")), "12000");
      await click(".product-editor .link");
      await find(".catalog-list article").waitFor();
    }
    await click("[data-section=Stok]");
    await find(".inventory-list button").waitFor();
    await capture("stok");
    assert.ok((await size(".inventory-list button span")).width > 80);
    async function both(name) {
      await page.evaluate(() => window.scrollTo(0,0));
      await capture(name);
      await button("Mode gelap").click();
      await find('html[data-theme="dark"]').waitFor();
      await capture(name+"-gelap");
      await button("Mode terang").click();
      await find('html[data-theme="light"]').waitFor();
    }
    const summary = {
      id:1, opened_by:1, closed_by:1,state:"closed",revision:1,matched:1,delta:-1,value:-3500,
      opened_at:"2026-11-20T04:15:00Z",closed_at:"2026-11-20T05:00:00Z"
    };
    const countItems = [
      {id:1,name:menu[0][0],expected:10,actual:9,cost:3500,reason:"rusak"},
      {id:2,name:menu[1][0],expected:5,actual:5,cost:4500}
    ];
    mock.counts=[summary];
    mock["counts/read"]={...summary,items:countItems};
    mock["counts/open"]={...summary, id:2, state:"open",closed_at:null,closed_by:null,
      revision:0,matched:null,delta:null,value:null,
      items:countItems.map(x=>({...x,actual:null,reason:undefined}))};
    mock.reports={...data.reports,count:summary};
    await button("Stock Opname").click();
    await button("Lihat sesi #1").waitFor();
    await both("opname");
    await button("Lihat sesi #1").click();
    await find(".count-row").waitFor();
    assert.ok(await find(".count-row input").isDisabled());
    await both("opname-laporan");
    await button("← Semua sesi").click();
    await button("Buka sesi opname").click();
    const units=page.locator(".count-row input");
    await units.nth(0).fill("9");
    await units.nth(1).fill("5");
    assert.ok(await button("Tutup sesi").isDisabled());
    await find(".count-row select").selectOption("rusak");
    assert.ok(await button("Tutup sesi").isEnabled());
    await both("opname-hitung");
    await click(".modern-nav [data-menu=Dashboard]");
    await find(".trend").waitFor();
    assert.match(await find(".count-summary").innerText(),/3.500/);
    await both("dashboard");
    for (const [label,start] of [["Kemarin","19"],["7 hari","14"],["Bulan ini","01"],["Hari ini","20"]]) {
      await button(label).click();
      await page.getByText(new RegExp(start+"/11/2026")).first().waitFor();
      await find(".trend").waitFor();
    }
    await button("Pilih tanggal").click();
    await find("input[type=date]").fill("2026-11-02");
    await find(".trend").waitFor();
    await both("dashboard-tanggal");
    assert.ok(
      await find(".trend").evaluate(
        (el) =>
          [...el.querySelectorAll("div div span")].some((s) => s.textContent) &&
          getComputedStyle(el).overflowY !== "hidden",
      ),
    );
    await click("[data-section=Laporan]");
    await find(".metrics").waitFor();
    await capture("laporan");
    failures.add("reports");
    await button("Hari ini").click();
    await find(".load-error").waitFor();
    assert.ok(await button("Unduh CSV").isDisabled());
    failures.delete("reports");
    await button("Coba lagi").click();
    await find(".metrics").waitFor();
    assert.ok(await button("Unduh CSV").isEnabled());
    await click(".modern-nav [data-menu=Riwayat]");
    await find('input[aria-label="Nomor struk"]').waitFor();
    await click("[data-section=Sif]");
    await find("[data-page=Sif]").waitFor();
    await click(".modern-nav [data-menu=Akun]");
    await find(".business-profile input[type=file]").waitFor();
    assert.equal(await page.locator(".palette button").count(),6);
    await click(".palette [data-palette=laut]");
    assert.equal(await find(".palette [aria-pressed=true]").getAttribute("data-palette"),"laut");
    await both("profil");
    await button("Tampilan").click();
    await button("Baris").click();
    await button("Gelap").click();
    await save();
    assert.equal(await find("html").getAttribute("data-theme"), "dark");
    await button("Mode terang").click();
    await page.getByRole("button", { name: "Terang", exact: true, pressed: true }).waitFor();
    assert.equal(await button("Terang").getAttribute("aria-pressed"), "true");
    failures.add("notifications");
    await page.reload();
    await go("kasir", ".shelf.list");
    assert.equal(
      await find(".terminal").getAttribute("data-layout-mode"),
      bottom ? "bottom" : "columns",
    );
    await capture("baris");
    assert.equal(await page.evaluate(() => localStorage.getItem("pos-shell-theme")), "modern");
    assert.equal(await page.evaluate(() => localStorage.getItem("pos-view")), "Baris");
    assert.equal(await page.evaluate(() => localStorage.theme), "light");
    await click(".notif-wrap>button");
    await find(".notif-panel [role=alert]").waitFor();
    assert.doesNotMatch(await find(".notif-panel").innerText(), /Tidak ada notifikasi baru/);
    failures.delete("notifications");
    await button("Muat ulang").click();
    await find(".notif-close").waitFor();
    const search = page.getByRole("searchbox");
    await search.click();
    await find(".notif-panel").waitFor({ state: "hidden" });
    failures.add("sales");
    await search.fill("Seblak");
    await find(".search-results [role=alert]").waitFor();
    assert.match(await find(".search-results").innerText(), /stok 3/);
    failures.delete("sales");
    await search.fill("DK-0001");
    await page.getByText("Transaksi DK-0001", { exact: false }).first().waitFor();
    const dropdown = await size(".global-search .search-results");
    assert.ok(
      dropdown.x >= 0 &&
        dropdown.x + dropdown.width <= width &&
        dropdown.y + dropdown.height <= height,
    );
    await click(".global-search .search-results button");
    assert.equal(await find('input[aria-label="Nomor struk"]').inputValue(), "DK-0001");
    await go("kasir", ".shelf.list");
    assert.equal(await search.inputValue(), "");
    assert.equal(await page.locator(grid).count(), products.length);
    await page.locator(grid).last().click();
    await find(".options-add").waitFor();
    assert.ok(await find(".options-add").isDisabled());
    assert.match(await find(".options-recap").innerText(), /Pilih dulu: Topping/);
    await click(".option-tile");
    assert.ok(await find(".options-add").isEnabled());
    await page.keyboard.press("Escape");
    await find(".product-options").waitFor({ state: "hidden" });
    if (bottom) await click(".jump");
    await page.locator(".edit-line").nth(1).click();
    await find(".product-options").waitFor();
    assert.ok((await size(".product-options")).height < Math.min(500, height));
    await find("input[name=qty]").fill("1000");
    assert.ok(await find(".options-add").isDisabled());
    await find("input[name=qty]").fill("999");
    await click(".options-add");
    if (bottom) await click(".return-menu");
    await page.locator(grid).nth(1).click();
    await page.getByText(/Batas 999 item/).waitFor();
    if (width === 390) {
      mock.me = { ...data.me, role: "cashier", permissions: {} };
      await page.reload();
      await find(grid).waitFor();
      assert.deepEqual(await navLabels(), ["Transaksi", "Kasir", "Profil"]);
      await checkCenter();
      assert.equal(await page.locator(".register-tabs").count(), 0);
      mock.me = { ...mock.me, permissions: { stok: true, servis: true } };
      await page.reload();
      await find(grid).waitFor();
      assert.deepEqual(await navLabels(), ["Transaksi", "Kasir", "Katalog", "Profil"]);
      await checkCenter();
      assert.equal(await page.locator("[data-section=Servis]").count(), 1);
      mock.me = {
        ...mock.me,
        permissions: { stok: true, laporan: true, servis: true },
        repairs_enabled: false,
      };
      await page.reload();
      await find(grid).waitFor();
      assert.equal(await page.locator(".register-tabs").count(), 0);
      assert.equal(await page.locator(".modern-nav [data-menu=Stok]").innerText(), "Katalog");
      assert.equal(await page.locator(".modern-nav [data-menu=Laporan]").innerText(), "Home");
      await click(".modern-nav [data-menu=Akun]");
      await find(".subnav").waitFor();
      mock.me = { ...data.me, role: "superadmin", merchant_id: null };
      await page.reload();
      await find(".modern-nav").waitFor();
      assert.deepEqual(await navLabels(), ["Platform", "Profil"]);
    }
    assert.deepEqual(errors, []);
    console.log(width + "x" + height, "OK");
  } catch (e) {
    console.error(width, height, (await page.locator("body").innerText()).slice(-540));
    throw e;
  } finally {
    await page.close();
  }
}
try {
  await checkFreshProfile();
  for (const [w, h] of sizes) await check(w, h);
} finally {
  await browser.close();
}
