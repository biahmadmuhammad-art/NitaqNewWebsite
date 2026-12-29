// PLACEHOLDER project screenshots for the Selected work section, until real case studies exist.
// Four invented brands (the same names as the placeholder logos), each drawn as a full-length
// website in HTML and rendered in headless Chromium to public/work/<id>-site.webp (1280 wide,
// ~2,700 tall): the cards scroll through it on hover. Delete this script once the real
// full-page screenshots are in.
//   node scripts/make-work-mockups.mjs
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const W = 1280, H = 800;
// Saved at 960 wide: the card is ~430 px, so that's 2× at most. At 1280 each page was ~14 MB
// decoded, and decoding/resampling it mid-scroll made the Work section stutter.
const OUT_W = 960;
const base = (css, body) => `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0} html,body{width:${W}px;overflow-x:hidden}
${css}</style></head><body>${body}</body></html>`;

// The rest of each site below its hero: features, a showcase band, numbers, a closing call and a
// footer, in the brand's own palette and type.
const BRAND = {
  nilewave: { bg: "#f3ece2", fg: "#10302f", accent: "#1f7a74", soft: "#8fd3c9", warm: "#f7c98b", font: '"Segoe UI Variable Display","Segoe UI",sans-serif', head: "Rituals for every skin", feats: [["Gentle", "pH-balanced formulas, tested on sensitive skin."], ["Local", "Botanicals grown along the Nile, pressed in Aswan."], ["Honest", "Every ingredient listed, nothing hidden."]], quote: "The only cleanser that never dries me out.", stats: [["12k+", "five-star reviews"], ["48h", "delivery in Egypt"], ["100%", "recyclable bottles"]], cta: "Find your routine" },
  qasr: { bg: "#0e2a22", fg: "#efe6d2", accent: "#d6b56d", soft: "#1d4a3d", warm: "#e9dcc0", font: "Georgia,serif", head: "Life around the garden court", feats: [["Residences", "Two to four bedrooms, finished to order."], ["Gardens", "8,000 m² of courtyards and shaded walks."], ["Service", "A concierge and security, day and night."]], quote: "It feels like coming home to a palace.", stats: [["42", "residences"], ["2027", "handover"], ["10%", "down payment"]], cta: "Book a private visit" },
  orbita: { bg: "#070b1f", fg: "#eef2ff", accent: "#4d7cff", soft: "#141d45", warm: "#7dffb2", font: 'Bahnschrift,"Segoe UI",sans-serif', head: "Everything your money needs", feats: [["Save", "Goals that grow with round-ups on every purchase."], ["Split", "Share a bill in two taps, settle instantly."], ["Invest", "Start with EGP 100, licensed and insured."]], quote: "Finally, an app that makes saving feel easy.", stats: [["1.2M", "downloads"], ["4.8", "store rating"], ["0", "hidden fees"]], cta: "Get the app" },
  sandline: { bg: "#f4e7d7", fg: "#3b1d12", accent: "#c4532c", soft: "#e9c9a6", warm: "#6b8f3a", font: '"Segoe UI Variable Display","Segoe UI",sans-serif', head: "Three kitchens, one fire", feats: [["Zamalek", "Wood-fired plates by the river, open late."], ["El Gouna", "Seafood from the morning's catch."], ["Sahel", "Summer tables on the sand."]], quote: "The best evening we've had all year.", stats: [["3", "kitchens"], ["14", "years cooking"], ["200k", "guests a year"]], cta: "Book a table" },
};
// (font names go inside style="…" attributes: their double quotes become single ones)
const extras = (brand) => {
  const b = { ...brand, font: brand.font.replaceAll('"', "'") };
  return `
<section style="padding:110px 64px 90px;font-family:${b.font};color:${b.fg}">
  <h2 style="font-size:52px;letter-spacing:-.03em;margin-bottom:48px;font-weight:700">${b.head}</h2>
  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:28px">
    ${b.feats.map(([t, d], i) => `<div style="padding:34px;border-radius:26px;background:${i === 1 ? b.accent : b.soft};color:${i === 1 ? b.bg : b.fg}">
      <div style="width:56px;height:56px;border-radius:50%;background:${i === 1 ? b.bg : b.accent};margin-bottom:26px;opacity:.9"></div>
      <h3 style="font-size:26px;margin-bottom:10px">${t}</h3><p style="font-size:17px;line-height:1.5;opacity:.8">${d}</p></div>`).join("")}
  </div>
</section>
<section style="margin:0 64px;height:520px;border-radius:36px;position:relative;overflow:hidden;background:linear-gradient(135deg,${b.accent},${b.soft})">
  <div style="position:absolute;width:420px;height:420px;border-radius:50%;background:${b.warm};right:-60px;top:-80px;opacity:.85"></div>
  <div style="position:absolute;width:300px;height:300px;border-radius:40px;background:${b.bg};left:90px;bottom:-60px;transform:rotate(-12deg);opacity:.9"></div>
  <p style="position:absolute;left:64px;right:420px;top:120px;font:italic 600 46px/1.15 ${b.font};color:${b.bg}">“${b.quote}”</p>
</section>
<section style="padding:100px 64px;display:grid;grid-template-columns:repeat(3,1fr);gap:28px;font-family:${b.font};color:${b.fg}">
  ${b.stats.map(([n, l]) => `<div style="border-top:2px solid ${b.accent};padding-top:24px"><div style="font-size:72px;font-weight:700;letter-spacing:-.04em;color:${b.accent}">${n}</div><div style="font-size:18px;opacity:.75;margin-top:6px">${l}</div></div>`).join("")}
</section>
<section style="margin:0 64px 90px;padding:70px;border-radius:32px;background:${b.fg};color:${b.bg};display:flex;justify-content:space-between;align-items:center;font-family:${b.font}">
  <h2 style="font-size:46px;letter-spacing:-.03em;max-width:14ch">Ready when you are.</h2>
  <span style="background:${b.accent};color:${b.bg};padding:20px 36px;border-radius:99px;font-weight:700;font-size:18px">${b.cta}</span>
</section>
<footer style="padding:40px 64px 60px;display:flex;justify-content:space-between;font:15px ${b.font};color:${b.fg};opacity:.7;border-top:1px solid ${b.fg}22">
  <span>© 2025</span><span>Instagram · TikTok · WhatsApp</span>
</footer>`;
};

const AFTER = {
  // E-commerce skincare: sand + deep teal, a big product still life.
  nilewave: base(
    `body{background:#f3ece2;font-family:"Segoe UI Variable Display","Segoe UI",sans-serif;color:#10302f}
    nav{display:flex;justify-content:space-between;align-items:center;padding:30px 64px;font-size:15px}
    .logo{font-weight:800;font-size:24px;letter-spacing:-.02em}.links{display:flex;gap:34px;opacity:.75}
    .cart{border:1.5px solid #10302f;border-radius:99px;padding:8px 18px;font-weight:600}
    .hero{display:grid;grid-template-columns:1.05fr 1fr;align-items:center;padding:30px 64px 0;gap:40px}
    .kick{font-size:13px;letter-spacing:.3em;text-transform:uppercase;color:#1f7a74;font-weight:700}
    h1{font-size:84px;line-height:.95;letter-spacing:-.045em;margin:18px 0 22px;font-weight:800}
    h1 em{font-style:normal;color:#1f7a74}
    p{font-size:19px;line-height:1.5;max-width:30ch;opacity:.8}
    .cta{display:flex;gap:14px;margin-top:34px}.b1{background:#10302f;color:#f3ece2;padding:16px 30px;border-radius:99px;font-weight:700}
    .b2{padding:16px 26px;border-radius:99px;border:1.5px solid #10302f55;font-weight:600}
    .art{position:relative;height:560px;border-radius:40px;background:radial-gradient(circle at 60% 35%,#8fd3c9,#1f7a74 60%,#0f4a47);overflow:hidden}
    .sun{position:absolute;width:260px;height:260px;border-radius:50%;background:#f7c98b;top:60px;right:70px;filter:blur(2px)}
    .wave{position:absolute;left:-10%;right:-10%;height:220px;bottom:-40px;border-radius:50% 50% 0 0;background:#0f4a47}
    .bottle{position:absolute;left:150px;bottom:70px;width:120px;height:300px;border-radius:26px 26px 20px 20px;background:linear-gradient(90deg,#fdf8f1,#e8dccb);box-shadow:20px 30px 60px #0006}
    .bottle::before{content:"";position:absolute;left:36px;top:-50px;width:48px;height:56px;border-radius:10px 10px 4px 4px;background:#10302f}
    .bottle::after{content:"NILE\\A WAVE";white-space:pre;position:absolute;inset:auto 0 70px;text-align:center;font:800 18px/1 "Segoe UI";color:#1f7a74;letter-spacing:.1em}
    .jar{position:absolute;left:300px;bottom:70px;width:150px;height:120px;border-radius:24px;background:linear-gradient(90deg,#f7c98b,#e8a95f);box-shadow:20px 30px 50px #0005}
    .badge{position:absolute;right:40px;bottom:40px;background:#f3ece2;color:#10302f;border-radius:20px;padding:16px 20px;font-weight:700;font-size:14px}`,
    `<nav><div class="logo">nilewave</div><div class="links"><span>Shop</span><span>Rituals</span><span>Ingredients</span><span>Journal</span></div><div class="cart">Bag (2)</div></nav>
    <section class="hero"><div><div class="kick">Clean skincare · Made on the Nile</div><h1>Skin that feels like <em>the river</em> at dawn.</h1>
    <p>Mineral-rich care from Egyptian botanicals — gentle enough for every day, strong enough to notice.</p>
    <div class="cta"><span class="b1">Shop the ritual</span><span class="b2">Find your routine</span></div></div>
    <div class="art"><div class="sun"></div><div class="wave"></div><div class="bottle"></div><div class="jar"></div><div class="badge">★ 4.9 · 12,400 reviews</div></div></section>`,
  ),
  // Real estate: deep green + gold, a serif, an architectural facade.
  qasr: base(
    `body{background:#0e2a22;font-family:Georgia,serif;color:#efe6d2}
    nav{display:flex;justify-content:space-between;align-items:center;padding:32px 70px;font:15px "Segoe UI",sans-serif;letter-spacing:.08em}
    .logo{font:700 28px Georgia;letter-spacing:.3em;color:#d6b56d}.links{display:flex;gap:36px;opacity:.8;text-transform:uppercase;font-size:12px}
    .hero{position:relative;height:660px;margin:0 70px;border-radius:6px;overflow:hidden;background:linear-gradient(180deg,#1d4a3d,#0e2a22)}
    .facade{position:absolute;right:60px;bottom:0;width:560px;height:520px;display:grid;grid-template-columns:repeat(6,1fr);gap:10px;padding:14px;background:#e9dcc0}
    .facade i{background:linear-gradient(#1d4a3d,#0e2a22);border-radius:60px 60px 2px 2px;box-shadow:inset 0 -6px 0 #d6b56d55}
    .moon{position:absolute;right:540px;top:70px;width:90px;height:90px;border-radius:50%;background:#d6b56d;opacity:.85}
    .copy{position:absolute;left:60px;top:90px;max-width:470px}
    .kick{font:600 12px "Segoe UI";letter-spacing:.35em;text-transform:uppercase;color:#d6b56d}
    h1{font-size:74px;line-height:1.02;font-weight:400;margin:22px 0}
    h1 i{color:#d6b56d}
    p{font:18px/1.6 "Segoe UI";opacity:.75}
    .cta{margin-top:36px;display:inline-block;border:1px solid #d6b56d;color:#d6b56d;padding:16px 34px;font:600 13px "Segoe UI";letter-spacing:.25em;text-transform:uppercase}
    .stats{position:absolute;left:60px;bottom:50px;display:flex;gap:56px;font:14px "Segoe UI";opacity:.85}.stats b{display:block;font:400 34px Georgia;color:#d6b56d}`,
    `<nav><div class="logo">QASR</div><div class="links"><span>Residences</span><span>Location</span><span>Amenities</span><span>Visit</span></div></nav>
    <section class="hero"><div class="moon"></div><div class="facade">${"<i></i>".repeat(18)}</div>
    <div class="copy"><div class="kick">New Cairo · Phase II</div><h1>A home with the calm of a <i>palace</i>.</h1><p>Forty-two residences around a private garden court, finished to order.</p><span class="cta">Book a private visit</span></div>
    <div class="stats"><span><b>42</b>residences</span><span><b>8,000 m²</b>gardens</span><span><b>2027</b>handover</span></div></section>`,
  ),
  // Fintech app: navy + electric blue, a phone with charts.
  orbita: base(
    `body{background:#070b1f;font-family:Bahnschrift,"Segoe UI",sans-serif;color:#eef2ff;overflow:hidden}
    body::before{content:"";position:absolute;width:900px;height:900px;border-radius:50%;right:-200px;top:-260px;background:radial-gradient(circle,#2d5bff55,transparent 65%)}
    nav{position:relative;display:flex;justify-content:space-between;align-items:center;padding:30px 64px;font-size:15px}
    .logo{font-weight:700;font-size:26px;display:flex;align-items:center;gap:10px}.logo::before{content:"";width:22px;height:22px;border-radius:50%;border:4px solid #4d7cff;box-shadow:0 0 16px #4d7cff}
    .get{background:#4d7cff;border-radius:12px;padding:12px 22px;font-weight:600}
    .hero{position:relative;display:grid;grid-template-columns:1fr 1fr;padding:40px 64px;align-items:center}
    h1{font-size:78px;line-height:1;font-weight:700;letter-spacing:-.03em}h1 span{background:linear-gradient(90deg,#4d7cff,#9fb6ff);-webkit-background-clip:text;color:transparent}
    p{font-size:19px;line-height:1.55;opacity:.7;margin:26px 0 34px;max-width:34ch}
    .stores{display:flex;gap:14px}.stores span{border:1px solid #ffffff33;border-radius:12px;padding:12px 20px;font-size:14px}
    .phone{justify-self:center;width:290px;height:590px;border-radius:44px;background:#0d1433;border:8px solid #1b2450;box-shadow:0 40px 90px #000a,0 0 60px #2d5bff44;padding:26px 20px;display:flex;flex-direction:column;gap:16px}
    .bal{font-size:13px;opacity:.6}.big{font-size:38px;font-weight:700}
    .chart{height:150px;border-radius:18px;background:linear-gradient(180deg,#4d7cff33,transparent);position:relative;overflow:hidden}
    .chart::after{content:"";position:absolute;inset:40px -10px 20px;border-top:3px solid #4d7cff;border-radius:50% 60% 0 0;transform:skewY(-8deg)}
    .row{display:flex;justify-content:space-between;background:#141d45;border-radius:14px;padding:14px;font-size:14px}.row b{color:#7dffb2}`,
    `<nav><div class="logo">orbita</div><span class="get">Get the app</span></nav>
    <section class="hero"><div><h1>Your money,<br><span>in orbit.</span></h1><p>Save, invest and split bills in one calm app — licensed, instant, and made for how you actually spend.</p><div class="stores"><span>App Store</span><span>Google Play</span></div></div>
    <div class="phone"><div class="bal">Total balance</div><div class="big">EGP 48,210</div><div class="chart"></div><div class="row"><span>Savings goal</span><b>+12.4%</b></div><div class="row"><span>Split: dinner</span><span>4 friends</span></div><div class="row"><span>Round-ups</span><b>EGP 312</b></div></div></section>`,
  ),
  // Restaurant group: terracotta + cream, plates as circles.
  sandline: base(
    `body{background:#f4e7d7;font-family:"Segoe UI Variable Display","Segoe UI",sans-serif;color:#3b1d12}
    nav{display:flex;justify-content:space-between;align-items:center;padding:28px 64px}
    .logo{font:italic 700 30px Georgia}.links{display:flex;gap:32px;font-size:15px}
    .book{background:#c4532c;color:#fff;padding:13px 24px;border-radius:99px;font-weight:700}
    .hero{display:grid;grid-template-columns:1fr 1.1fr;gap:30px;padding:24px 64px;align-items:center}
    h1{font:italic 400 92px/0.95 Georgia;letter-spacing:-.03em}h1 b{font-style:normal;color:#c4532c}
    p{font-size:19px;line-height:1.55;margin:26px 0;max-width:32ch;opacity:.8}
    .tags{display:flex;gap:10px}.tags span{border:1.5px solid #3b1d1255;border-radius:99px;padding:9px 16px;font-size:14px}
    .table{position:relative;height:560px;border-radius:280px 280px 30px 30px;background:#c4532c;overflow:hidden}
    .plate{position:absolute;border-radius:50%;background:#fbf5ec;box-shadow:0 20px 40px #0004}
    .plate::after{content:"";position:absolute;inset:18%;border-radius:50%;background:radial-gradient(circle at 40% 40%,#e9a23b,#a8431f 60%,#6b8f3a)}
    .p1{width:280px;height:280px;left:80px;top:140px}.p2{width:180px;height:180px;right:60px;top:90px}.p3{width:200px;height:200px;right:90px;bottom:40px}
    .p2::after{background:radial-gradient(circle at 50% 40%,#f2d6a0,#c98f4a 60%,#7a4b2a)}.p3::after{background:radial-gradient(circle,#9cc46a,#4f7a2b 65%)}`,
    `<nav><div class="logo">Sandline</div><div class="links"><span>Menus</span><span>Locations</span><span>Events</span></div><span class="book">Book a table</span></nav>
    <section class="hero"><div><h1>Slow food, <b>fast</b> friends.</h1><p>Three kitchens between Zamalek and the Red Sea, cooking with the season and the fire.</p><div class="tags"><span>Zamalek</span><span>El Gouna</span><span>Sahel</span></div></div>
    <div class="table"><div class="plate p1"></div><div class="plate p2"></div><div class="plate p3"></div></div></section>`,
  ),
};

await mkdir("public/work", { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
for (const id of Object.keys(AFTER)) {
  // The hero as drawn above, cut to one screen, then the rest of the site.
  const html = AFTER[id].replace("<body>", '<body><div style="height:800px;overflow:hidden;position:relative">').replace("</body>", `</div>${extras(BRAND[id])}</body>`);
  await page.setContent(html, { waitUntil: "load" });
  const png = await page.screenshot({ type: "png", fullPage: true });
  const { height } = await sharp(png).metadata();
  // exactly the page's width: decorations that spill past its edge would widen the capture
  const meta = await sharp(png).extract({ left: 0, top: 0, width: W, height }).resize({ width: OUT_W }).webp({ quality: 82 }).toFile(`public/work/${id}-site.webp`);
  console.log(`${id}-site ${meta.width}x${meta.height}`);
}
await browser.close();
