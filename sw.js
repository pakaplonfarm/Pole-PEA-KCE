// Service Worker — คลังเสา PEA คำชะอี
// เก็บหน้าแอปและไอคอนไว้ในเครื่อง เปิดได้เร็วและเปิดได้แม้สัญญาณหลุด
// ข้อมูลจริงยังมาจาก Firebase แบบสดทุกครั้งที่ออนไลน์

const CACHE = "pea-kce-v3";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./apple-touch-icon.png",
  "./favicon-32.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(ASSETS.map((a) => c.add(a).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Firebase, Google, CDN และฟอนต์: ปล่อยให้เบราว์เซอร์จัดการตามปกติ (ข้อมูลสดเสมอ)
  if (url.origin !== self.location.origin) return;

  // หน้าแอป: ลองเน็ตก่อน (ได้เวอร์ชันล่าสุด) ถ้าเน็ตหลุดค่อยใช้ที่เก็บไว้
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => { const cp = res.clone(); caches.open(CACHE).then((c) => c.put("./index.html", cp)); return res; })
        .catch(() => caches.match("./index.html").then((r) => r || caches.match("./")))
    );
    return;
  }

  // ไอคอน/ไฟล์อื่นในเว็บเรา: ใช้ที่เก็บไว้ก่อน แล้วอัปเดตเบื้องหลัง
  e.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req).then((res) => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); } return res; }).catch(() => hit);
      return hit || net;
    })
  );
});
