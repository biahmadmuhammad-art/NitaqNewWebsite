// PLACEHOLDER project screenshots for the Selected work section, until real case studies exist.
// Four invented brands (the same names as the placeholder logos), each drawn twice as an HTML page:
// "before" = a dated site, "after" = the redesign. Rendered in headless Chromium to
// public/work/<id>-before.webp and <id>-after.webp (1280×800), plus the flat depth map the
// transformation shader needs. Delete this script once the real screenshots are in.
//   node scripts/make-work-mockups.mjs
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const W = 1280, H = 800;
const base = (css, body) => `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0} html,body{width:${W}px;height:${H}px;overflow:hidden}
${css}</style></head><body>${body}</body></html>`;

// A dated site: grey, Times, a table layout, bevelled buttons, a hit counter.
const before = ({ name, tagline, links, accent, blurb }) =>
  base(
    `body{background:#d6d6d6;font-family:"Times New Roman",serif;color:#222}
    .top{background:linear-gradient(#fdfdfd,#c9c9c9);border-bottom:3px ridge #999;padding:14px 24px;display:flex;align-items:center;gap:18px}
    .logo{font:bold 34px "Comic Sans MS",cursive;color:${accent};text-shadow:2px 2px 0 #888}
    .tag{font-style:italic;color:#555;font-size:15px}
    .nav{background:${accent};padding:6px 24px;display:flex;gap:4px}
    .nav a{color:#fff;font:bold 13px Arial;background:linear-gradient(#ffffff55,#00000033);border:2px outset #ddd;padding:4px 12px;text-decoration:underline}
    table{width:100%;border-collapse:collapse} td{vertical-align:top;padding:16px}
    .side{width:220px;background:#eee;border-right:2px groove #aaa;font:13px Arial}
    .side li{margin:8px 0 8px 18px;color:#00e;text-decoration:underline}
    h1{font-size:30px;color:#003;margin-bottom:10px} p{font-size:16px;line-height:1.35;margin-bottom:10px}
    .banner{height:230px;background:repeating-linear-gradient(45deg,#bbb 0 12px,#c8c8c8 12px 24px);border:2px inset #999;display:grid;place-items:center;font:bold 22px Arial;color:#777;margin-bottom:14px}
    .btn{display:inline-block;background:linear-gradient(#ffe066,#e6b800);border:2px outset #caa000;padding:8px 18px;font:bold 15px Arial;color:#333}
    .new{color:red;font:bold 13px Arial;animation:none}
    .foot{position:absolute;bottom:0;left:0;right:0;background:#999;color:#eee;font:12px Arial;padding:8px 24px;display:flex;justify-content:space-between}
    .count{font-family:"Courier New";background:#000;color:#0f0;padding:1px 6px}`,
    `<div class="top"><div class="logo">${name}</div><div class="tag">${tagline}</div></div>
    <div class="nav">${links.map((l) => `<a>${l}</a>`).join("")}</div>
    <table><tr><td class="side"><b>Quick links</b><ul>${links.map((l) => `<li>${l}</li>`).join("")}<li>Guestbook</li><li>Links</li></ul>
    <p style="margin-top:22px"><span class="new">NEW!</span> Visit our office</p></td>
    <td><h1>Welcome to ${name}!!</h1><div class="banner">[ image coming soon ]</div>
    <p>${blurb}</p><p>Best viewed in 1024×768. Click below to learn more about us and our services.</p>
    <span class="btn">Click here &gt;&gt;</span></td></tr></table>
    <div class="foot"><span>© 2014 ${name}. All rights reserved.</span><span>Visitors: <span class="count">004821</span></span></div>`,
  );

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

const BEFORE = {
  nilewave: before({ name: "NileWave Cosmetics", tagline: "Quality products since 1998", accent: "#2a6db0", links: ["Home", "Products", "About Us", "Contact"], blurb: "NileWave Cosmetics is a leading company in the field of cosmetics and skin care. We offer a wide range of creams, lotions and other products at the best prices." }),
  qasr: before({ name: "Qasr Developments", tagline: "Your dream home awaits", accent: "#6b3e1f", links: ["Home", "Projects", "Payment Plans", "Contact Us"], blurb: "Qasr Developments offers luxury apartments in New Cairo with flexible payment plans. Call our sales team now for the best offers and unit availability." }),
  orbita: before({ name: "Orbita Pay", tagline: "Mobile payment solution", accent: "#4b4b9a", links: ["Home", "Features", "Download", "FAQ"], blurb: "Orbita Pay is a mobile wallet that lets you send and receive money. Download the application now and register with your phone number to get started." }),
  sandline: before({ name: "Sandline Restaurants", tagline: "Taste the difference", accent: "#9a2f2f", links: ["Home", "Menu", "Branches", "Reservations"], blurb: "Welcome to Sandline Restaurants. We serve the best food in town with excellent service. Visit one of our branches or call us for reservations and delivery." }),
};

await mkdir("public/work", { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
for (const id of Object.keys(AFTER)) {
  for (const [state, html] of [["before", BEFORE[id]], ["after", AFTER[id]]]) {
    await page.setContent(html, { waitUntil: "load" });
    const png = await page.screenshot({ type: "png" });
    await sharp(png).webp({ quality: 82 }).toFile(`public/work/${id}-${state}.webp`);
    console.log(`${id}-${state}`);
  }
}
await browser.close();
// The shader orders its reveal by depth; a flat screenshot gets a soft dome (centre first).
const D = 64;
const dome = Buffer.alloc(D * D);
for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) dome[y * D + x] = Math.round(255 * (0.7 - 0.45 * Math.hypot(x / D - 0.5, y / D - 0.5)));
await sharp(dome, { raw: { width: D, height: D, channels: 1 } }).png().toFile("public/work/depth.png");
console.log("depth");
