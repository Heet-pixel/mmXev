const http = require("http"),
  fs = require("fs"),
  path = require("path"),
  crypto = require("crypto");
const { MongoClient } = require("mongodb");
let nodemailer;
try {
  nodemailer = require("nodemailer");
} catch {}
const SITE = path.join(__dirname, "site"),
  DATA = path.join(__dirname, "data"),
  PORT = process.env.PORT || 3000,
  MONGO = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/marketpulse";
const ADMIN = (process.env.ADMIN_EMAIL || "heetshah").toLowerCase(),
  ADMIN_PASS = process.env.ADMIN_PASSWORD || "12312312";
const H = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36",
};
const cache = new Map();
async function cached(k, ttl, fn) {
  const c = cache.get(k);
  if (c && Date.now() - c.t < ttl) return c.v;
  const v = await fn();
  cache.set(k, { t: Date.now(), v });
  return v;
}
const get = async (u, h = {}) => {
  const one = async (x) => {
    const r = await fetch(x, {
      headers: { ...H, ...h },
      signal: AbortSignal.timeout(12000),
    });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r;
  };
  try {
    return await one(u);
  } catch (e) {
    if (u.includes("query1.finance.yahoo.com"))
      return one(u.replace("query1", "query2"));
    throw e;
  }
};
const SEED =
  "RELIANCE:Reliance Industries|TCS:Tata Consultancy Services|HDFCBANK:HDFC Bank|ICICIBANK:ICICI Bank|INFY:Infosys|BHARTIARTL:Bharti Airtel|ITC:ITC|SBIN:State Bank of India|LT:Larsen & Toubro|HINDUNILVR:Hindustan Unilever|KOTAKBANK:Kotak Mahindra Bank|AXISBANK:Axis Bank|BAJFINANCE:Bajaj Finance|MARUTI:Maruti Suzuki|SUNPHARMA:Sun Pharma|ASIANPAINT:Asian Paints|HCLTECH:HCL Technologies|TITAN:Titan|ULTRACEMCO:UltraTech Cement|NTPC:NTPC|ONGC:ONGC|POWERGRID:Power Grid|WIPRO:Wipro|TATASTEEL:Tata Steel|ADANIENT:Adani Enterprises|ADANIPORTS:Adani Ports|COALINDIA:Coal India|JSWSTEEL:JSW Steel|NESTLEIND:Nestle India|TECHM:Tech Mahindra|HINDALCO:Hindalco|BAJAJFINSV:Bajaj Finserv|DRREDDY:Dr Reddys|CIPLA:Cipla|EICHERMOT:Eicher Motors|GRASIM:Grasim|BPCL:BPCL|BRITANNIA:Britannia|APOLLOHOSP:Apollo Hospitals|TATAMOTORS:Tata Motors|INDUSINDBK:IndusInd Bank|HEROMOTOCO:Hero MotoCorp|DIVISLAB:Divis Labs|SBILIFE:SBI Life|HDFCLIFE:HDFC Life|TRENT:Trent|ZOMATO:Zomato|BAJAJ-AUTO:Bajaj Auto|TATACONSUM:Tata Consumer|SHRIRAMFIN:Shriram Finance";
const seed = SEED.split("|").map((x) => x.split(":"));
const lists = () =>
  cached("lists", 864e5, async () => {
    let nse = [],
      bse = [];
    try {
      const t = await (
        await get("https://archives.nseindia.com/content/equities/EQUITY_L.csv")
      ).text();
      nse = t
        .split("\n")
        .slice(1)
        .map((l) => l.split(","))
        .filter((c) => c[0] && (c[2] || "").trim() === "EQ")
        .map((c) => ({ s: c[0] + ".NS", n: c[1].replace(/"/g, ""), c: c[0] }));
    } catch {}
    try {
      const j = await (
        await get(
          "https://api.bseindia.com/BseIndiaAPI/api/ListofScripData/w?Group=&Scripcode=&industry=&segment=Equity&status=Active",
          { Referer: "https://www.bseindia.com/" },
        )
      ).json();
      bse = j.map((x) => ({
        s: x.SCRIP_CD + ".BO",
        n: x.Issuer_Name || x.Scrip_Name,
        c: x.scrip_id,
      }));
    } catch {}
    const live = nse.length > 0 && bse.length > 0;
    if (!nse.length) nse = seed.map(([c, n]) => ({ s: c + ".NS", n, c }));
    if (!bse.length) bse = seed.map(([c, n]) => ({ s: c + ".BO", n, c }));
    return { nse, bse, live };
  });

const quote = (s) =>
  cached("q" + s, 15e3, async () => {
    const j = await (
      await get(
        `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(s)}?range=1d&interval=1d`,
      )
    ).json();
    const m = j.chart.result[0].meta,
      p = m.regularMarketPrice,
      pc = m.chartPreviousClose;
    return {
      s,
      name: m.longName || m.shortName || s,
      price: p,
      prev: pc,
      chg: p - pc,
      pct: ((p - pc) / pc) * 100,
      vol: m.regularMarketVolume,
      t: m.regularMarketTime,
      hi: m.regularMarketDayHigh,
      lo: m.regularMarketDayLow,
      h52: m.fiftyTwoWeekHigh,
      l52: m.fiftyTwoWeekLow,
      cur: m.currency,
      ex: m.fullExchangeName || m.exchangeName,
    };
  });
async function quotes(syms) {
  const out = [],
    q = [...syms];
  await Promise.all(
    Array(8)
      .fill(0)
      .map(async () => {
        while (q.length) {
          const s = q.shift();
          try {
            out.push(await quote(s));
          } catch {}
        }
      }),
  );
  return syms.map((s) => out.find((o) => o.s === s)).filter(Boolean);
}
const RG = {
  "1d": "5m",
  "5d": "15m",
  "1mo": "1d",
  "3mo": "1d",
  "6mo": "1d",
  "1y": "1d",
  "5y": "1wk",
  max: "1mo",
};
const chart = (s, r) =>
  cached(`c${s}${r}`, 15e3, async () => {
    const iv = RG[r];
    const j = await (
      await get(
        `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(s)}?range=${r}&interval=${iv}`,
      )
    ).json();
    const x = j.chart.result[0],
      q = x.indicators.quote[0],
      off = /m$/.test(iv) ? 19800 : 0;
    return (x.timestamp || [])
      .map((t, i) => ({
        time: t + off,
        open: q.open[i],
        high: q.high[i],
        low: q.low[i],
        close: q.close[i],
        volume: q.volume[i],
      }))
      .filter((c) => c.close != null && c.open != null);
  });
const dec = (s) =>
  s
    .replace(/<!\[CDATA\[|\]\]>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
const news = (q) =>
  cached("n" + q, 12e4, async () => {
    const x = await (
      await get(
        "https://news.google.com/rss/search?hl=en-IN&gl=IN&ceid=IN:en&q=" +
          encodeURIComponent(q + " when:1d"),
      )
    ).text();
    return [...x.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => {
      const g = (t) =>
        dec(
          (new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`).exec(m[1]) || [])[1] ||
            "",
        );
      return {
        title: g("title").replace(/ - [^-]*$/, ""),
        src: g("source"),
        link: g("link"),
        time: g("pubDate"),
      };
    });
  });
const STOP = new Set(
  "the and for with from that this after amid over into its has have will says say new how why what who top big may can all are was not but out one two more than very you your their they about market markets stock stocks share shares today india indian sensex nifty live updates update news price prices rs crore week day year first set gets get just".split(
    " ",
  ),
);
async function overview() {
  const L = await lists();
  const [idx, mv, n1, n2] = await Promise.all([
    quotes(["^NSEI", "^BSESN", "^NSEBANK"]),
    quotes(seed.map((x) => x[0] + ".NS")),
    news("Sensex Nifty stock market India").catch(() => []),
    news("NSE BSE shares IPO RBI earnings").catch(() => []),
  ]);
  const all = [...n1, ...n2]
    .filter((a, i, r) => r.findIndex((b) => b.title === a.title) === i)
    .sort((a, b) => new Date(b.time) - new Date(a.time));
  const cnt = {};
  all.forEach((a) =>
    new Set(a.title.toLowerCase().match(/[a-z][a-z&-]{2,}/g) || []).forEach(
      (w) => {
        if (!STOP.has(w)) cnt[w] = (cnt[w] || 0) + 1;
      },
    ),
  );
  const topics = Object.entries(cnt)
    .filter((e) => e[1] > 1)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 14)
    .map(([w, c]) => ({ w, c }));
  const inNews = seed
    .map(([c, n]) => ({
      s: c + ".NS",
      n,
      c: all.filter((a) =>
        a.title.toLowerCase().includes(n.split(" ")[0].toLowerCase()),
      ).length,
    }))
    .filter((x) => x.c)
    .sort((a, b) => b.c - a.c)
    .slice(0, 8);
  const by = (k) => [...mv].sort((a, b) => b[k] - a[k]);
  return {
    idx,
    gainers: by("pct").slice(0, 6),
    losers: by("pct").reverse().slice(0, 6),
    active: by("vol").slice(0, 6),
    news: all.slice(0, 40),
    topics,
    inNews,
    live: L.live,
    counts: { nse: L.nse.length, bse: L.bse.length },
  };
}

const sha = (s) => crypto.createHash("sha256").update(String(s)).digest(),
  hx = (s) => sha(s).toString("hex");
const eq = (a, b) => crypto.timingSafeEqual(sha(a), sha(b)),
  rnd = (n) => crypto.randomBytes(n).toString("hex");
const hashPw = (p, s = rnd(16)) =>
  s + ":" + crypto.scryptSync(p, s, 64).toString("hex");
const checkPw = (p, h) => {
  const [s, x] = String(h || ":").split(":");
  return eq(x || "", crypto.scryptSync(p, s || "", 64).toString("hex"));
};
const now = () => new Date(),
  FAR = new Date("2999-01-01"),
  E = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const expired = (u) => u.role !== "admin" && u.expiresAt <= now(),
  dl = (u) => Math.ceil((u.expiresAt - now()) / 864e5);
const addM = (d, m) => {
  const x = new Date(d);
  x.setMonth(x.getMonth() + m);
  return x;
};
const status = (u) =>
  !u.active
    ? "disabled"
    : expired(u)
      ? "expired"
      : !u.passHash
        ? "pending"
        : "active";
const cookies = (req) =>
  Object.fromEntries(
    (req.headers.cookie || "")
      .split("; ")
      .filter(Boolean)
      .map((c) => {
        const i = c.indexOf("=");
        return [c.slice(0, i), c.slice(i + 1)];
      }),
  );
const ckv = (req, k, v, age) =>
  `${k}=${v}; HttpOnly; SameSite=Strict; Path=/${age != null ? "; Max-Age=" + age : ""}${req.headers["x-forwarded-proto"] === "https" || process.env.COOKIE_SECURE === "1" ? "; Secure" : ""}`;
const rl = new Map(),
  limit = (k, max, ms) => {
    const n = Date.now(),
      r = rl.get(k) || { c: 0, t: n };
    if (n - r.t > ms) {
      r.c = 0;
      r.t = n;
    }
    r.c++;
    rl.set(k, r);
    return r.c <= max;
  };
let U;
async function mail(to, code) {
  const t =
    process.env.SMTP_HOST &&
    nodemailer &&
    nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: +process.env.SMTP_PORT || 587,
      secure: process.env.SMTP_PORT === "465",
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  if (!t) {
    console.log(`[DEV] OTP for ${to}: ${code}`);
    return false;
  }
  await t.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject: "Your MarketPulse verification code",
    text: `Your verification code is ${code}. It expires in 10 minutes. If you did not request it, ignore this email.`,
  });
  return true;
}
async function me(req) {
  const t = cookies(req).sid;
  if (!t) return {};
  if (!U) return { why: "db" };
  const u = await U.findOne({ "session.h": hx(t) });
  if (!u) return { why: "session" };
  if (!u.active) return { why: "disabled" };
  if (u.session.exp < now()) return { why: "session" };
  if (expired(u)) return { why: "expired" };
  if (now() - u.session.seen > 15e3) {
    u.session.seen = now();
    U.updateOne(
      { _id: u._id },
      { $set: { "session.seen": u.session.seen } },
    ).catch(() => {});
  }
  return { u };
}
const endSess = async (req) => {
  const t = cookies(req).sid;
  if (t && U)
    await U.updateOne({ "session.h": hx(t) }, { $unset: { session: "" } });
};
const clr = (req) => ckv(req, "sid", "", 0);

async function auth(req, res, p, ip) {
  const b = await body(req),
    email = String(b.email || "")
      .trim()
      .toLowerCase(),
    C = cookies(req);
  if (!U)
    return json(res, 503, {
      error:
        "The login service is starting or the database is not connected. Please try again shortly.",
    });
  if (!limit("a" + ip, 60, 6e5))
    return json(res, 429, {
      error: "Too many requests. Please wait a few minutes.",
    });
  const u = email && (await U.findOne({ email }));
  const bad =
    !u || !u.active
      ? "This email is not registered or has been disabled. Please contact your administrator."
      : expired(u)
        ? `Your subscription expired on ${u.expiresAt.toDateString()}. Please contact your administrator to renew.`
        : null;
  if (bad) return json(res, 403, { error: bad });
  if (p === "/api/auth/email")
    return json(res, 200, { next: u.passHash ? "password" : "otp" });
  if (p === "/api/auth/otp-send") {
    if (u.passHash)
      return json(res, 400, {
        error: "Password already created. Please sign in.",
      });
    if (u.otp && now() - u.otp.sent < 6e4)
      return json(res, 429, {
        error: "Please wait a minute before requesting another code.",
      });
    const code = String(crypto.randomInt(1e5, 1e6));
    await U.updateOne(
      { email },
      {
        $set: {
          otp: {
            h: hx(code + email),
            exp: new Date(Date.now() + 6e5),
            tries: 0,
            sent: now(),
          },
        },
      },
    );
    try {
      const sent = await mail(email, code);
      return json(res, 200, { ok: true, dev: !sent });
    } catch {
      return json(res, 502, {
        error: "Could not send the email. Please contact your administrator.",
      });
    }
  }
  if (p === "/api/auth/otp-verify") {
    const o = u.otp;
    if (!o || o.exp < now())
      return json(res, 400, { error: "Code expired. Request a new one." });
    if (o.tries >= 5)
      return json(res, 429, {
        error: "Too many wrong attempts. Request a new code.",
      });
    if (!eq(hx(String(b.otp || "").trim() + email), o.h)) {
      await U.updateOne({ email }, { $inc: { "otp.tries": 1 } });
      return json(res, 400, { error: "Incorrect code." });
    }
    const tok = rnd(24);
    await U.updateOne(
      { email },
      { $set: { "otp.v": hx(tok), "otp.vexp": new Date(Date.now() + 9e5) } },
    );
    return json(res, 200, { token: tok });
  }
  if (p === "/api/auth/password") {
    const o = u.otp;
    if (
      u.passHash ||
      !o ||
      !o.v ||
      o.vexp < now() ||
      !eq(hx(String(b.token || "")), o.v)
    )
      return json(res, 400, {
        error: "Verification expired. Please start again.",
      });
    const pw = String(b.password || "");
    if (pw.length < 8 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw))
      return json(res, 400, {
        error:
          "Password must be at least 8 characters with letters and numbers.",
      });
    if (pw !== b.confirm)
      return json(res, 400, { error: "Passwords do not match." });
    await U.updateOne(
      { email },
      { $set: { passHash: hashPw(pw) }, $unset: { otp: "" } },
    );
    return json(res, 200, { ok: true });
  }
  if (p === "/api/auth/login") {
    if (!limit(`l${ip}${email}`, 8, 9e5))
      return json(res, 429, {
        error: "Too many attempts. Try again in 15 minutes.",
      });
    if (!u.passHash)
      return json(res, 400, {
        error: "Please verify your email to create a password first.",
      });
    if (!checkPw(String(b.password || ""), u.passHash))
      return json(res, 401, { error: "Incorrect password." });
    const did = C.did || rnd(12);
    if (
      u.role !== "admin" &&
      u.session &&
      u.session.exp > now() &&
      now() - u.session.seen < 12e4 &&
      u.session.did !== did
    )
      return json(res, 409, {
        error:
          "This account is already signed in on another device. Sign out there first, or close it and try again in about two minutes.",
      });
    const tok = rnd(32),
      rem = !!b.remember;
    await U.updateOne(
      { email },
      {
        $set: {
          session: {
            h: hx(tok),
            did,
            seen: now(),
            remember: rem,
            exp: new Date(Date.now() + (rem ? 7 * 864e5 : 12 * 36e5)),
          },
        },
      },
    );
    res.setHeader("Set-Cookie", [
      ckv(req, "sid", tok, rem ? 7 * 86400 : undefined),
      ckv(req, "did", did, 31536e3),
    ]);
    return json(res, 200, {
      ok: true,
      next: u.privacyAcceptedAt ? "/" : "/privacy",
    });
  }
  json(res, 404, { error: "Not found" });
}

async function admin(req, res, p) {
  if (p === "/api/admin/users" && req.method === "GET") {
    const a = await U.find({ role: "user" }).sort({ createdAt: -1 }).toArray();
    return json(
      res,
      200,
      a.map((u) => ({
        email: u.email,
        name: u.name,
        status: status(u),
        startsAt: u.startsAt,
        expiresAt: u.expiresAt,
        daysLeft: dl(u),
        online: !!u.session && now() - u.session.seen < 12e4,
        privacy: !!u.privacyAcceptedAt,
      })),
    );
  }
  if (req.method !== "POST")
    return json(res, 405, { error: "Method not allowed" });
  const b = await body(req),
    email = String(b.email || "")
      .trim()
      .toLowerCase();
  if (p === "/api/admin/users") {
    if (!E.test(email))
      return json(res, 400, { error: "Enter a valid email address." });
    const m = +b.months,
      exp = b.date ? new Date(b.date + "T23:59:59") : addM(now(), m);
    if (!(exp > now()) || (!b.date && !(m >= 1 && m <= 120)))
      return json(res, 400, {
        error: "Choose a plan length (1–120 months) or a future expiry date.",
      });
    try {
      await U.insertOne({
        email,
        name: String(b.name || "")
          .trim()
          .slice(0, 80),
        role: "user",
        active: true,
        passHash: null,
        createdAt: now(),
        startsAt: now(),
        expiresAt: exp,
        privacyAcceptedAt: null,
      });
    } catch (e) {
      return json(res, e.code === 11000 ? 409 : 500, {
        error:
          e.code === 11000
            ? "This email already exists."
            : "Could not add user.",
      });
    }
    return json(res, 200, { ok: true });
  }
  if (p === "/api/admin/action") {
    const u = await U.findOne({ email, role: "user" });
    if (!u) return json(res, 404, { error: "User not found." });
    let set, uns;
    switch (b.action) {
      case "extend": {
        const m = +b.months;
        if (!(m >= 1 && m <= 120))
          return json(res, 400, { error: "Invalid months." });
        set = { expiresAt: addM(u.expiresAt > now() ? u.expiresAt : now(), m) };
        break;
      }
      case "setdate": {
        const d = new Date(b.date + "T23:59:59");
        if (isNaN(d)) return json(res, 400, { error: "Invalid date." });
        set = { expiresAt: d };
        break;
      }
      case "disable":
        set = { active: false };
        uns = { session: "" };
        break;
      case "enable":
        set = { active: true };
        break;
      case "logout":
        uns = { session: "" };
        break;
      case "reset":
        set = { passHash: null };
        uns = { session: "", otp: "" };
        break;
      case "delete":
        await U.deleteOne({ _id: u._id });
        return json(res, 200, { ok: true });
      default:
        return json(res, 400, { error: "Unknown action." });
    }
    const upd = {};
    if (set) upd.$set = set;
    if (uns) upd.$unset = uns;
    await U.updateOne({ _id: u._id }, upd);
    return json(res, 200, { ok: true });
  }
  json(res, 404, { error: "Not found" });
}

const json = (res, c, o) => {
  res.writeHead(c, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(o));
};
const body = (req) =>
  new Promise((r) => {
    let b = "";
    req.on("data", (d) => {
      b += d;
      if (b.length > 1e4) req.destroy();
    });
    req.on("end", () => {
      try {
        r(JSON.parse(b));
      } catch {
        r({});
      }
    });
  });
const MIME = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
};
const file = (res, f) =>
  fs.readFile(path.join(__dirname, "public", f), (e, d) => {
    if (e) {
      res.writeHead(404);
      return res.end("Not found");
    }
    res.writeHead(200, {
      "Content-Type":
        (MIME[path.extname(f)] || "text/plain") + "; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Cache-Control": "no-store",
    });
    res.end(d);
  });
const go = (res, l, h = {}) => {
  res.writeHead(302, { Location: l, ...h });
  res.end();
};

/* ---------- Website live data (login required unless PUBLIC_MARKET_DATA=1) ---------- */
const SITE_IDX = {
  SENSEX: "^BSESN",
  "NIFTY 50": "^NSEI",
  "BANK NIFTY": "^NSEBANK",
  "NIFTY IT": "^CNXIT",
};
const SITE_TICK = {
  RELIANCE: "RELIANCE.NS",
  INFY: "INFY.NS",
  TCS: "TCS.NS",
  "HDFC BANK": "HDFCBANK.NS",
  WIPRO: "WIPRO.NS",
  BAJFINANCE: "BAJFINANCE.NS",
  "GOLD $/oz": "GC=F",
  "USD/INR": "INR=X",
};
const TFMAP = { "1D": "1d", "1W": "5d", "1M": "1mo", "3M": "3mo" };
const disk = async (name, fn) => {
  const f = path.join(DATA, name.replace(/[^\w-]/g, "_") + ".json");
  try {
    const v = await fn();
    fs.mkdir(DATA, { recursive: true }, () =>
      fs.writeFile(f, JSON.stringify(v), () => {}),
    );
    return v;
  } catch (e) {
    try {
      return { ...JSON.parse(fs.readFileSync(f, "utf8")), stale: true };
    } catch {
      throw e;
    }
  }
};
const siteMarket = () =>
  cached("siteM", 15e3, () =>
    disk("market", async () => {
      const m = { ...SITE_IDX, ...SITE_TICK },
        labels = Object.keys(m),
        qs = await quotes(labels.map((k) => m[k]));
      if (!qs.length) throw new Error("no data");
      const quotesOut = {};
      labels.forEach((k) => {
        const q = qs.find((x) => x.s === m[k]);
        if (q)
          quotesOut[k] = {
            price: q.price,
            prev: q.prev,
            chg: q.chg,
            pct: q.pct,
            t: q.t,
          };
      });
      const maxT = Math.max(
          0,
          ...Object.keys(SITE_IDX).map((k) => (quotesOut[k] || {}).t || 0),
        ),
        d = new Date(Date.now() + 19800000),
        mins = d.getUTCHours() * 60 + d.getUTCMinutes();
      const open =
        d.getUTCDay() % 6 !== 0 &&
        mins >= 555 &&
        mins < 930 &&
        Date.now() / 1e3 - maxT < 1800;
      return {
        updated: Date.now(),
        asOf: maxT * 1000,
        open,
        quotes: quotesOut,
      };
    }),
  );
const siteChart = (s, tf) =>
  cached(`sc${s}${tf}`, 15e3, () =>
    disk(`chart-${s}-${tf}`, async () => ({
      bars: await chart(SITE_IDX[s], TFMAP[tf]),
    })),
  );
async function siteApi(req, res, p, u) {
  if (p === "/api/site/market") {
    const v = await siteMarket();
    if (v.stale) v.open = false;
    return json(res, 200, v);
  }
  if (p === "/api/site/chart") {
    const s = u.searchParams.get("s"),
      tf = u.searchParams.get("tf");
    if (!SITE_IDX[s] || !TFMAP[tf])
      return json(res, 400, { error: "bad request" });
    const v = await siteChart(s, tf);
    return json(res, 200, v);
  }
  json(res, 404, { error: "Not found" });
}
const SMIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".webp": "image/webp",
};
function sfile(res, rel) {
  const root = path.join(SITE, rel.startsWith("assets/") ? "assets" : "."),
    full = path.join(SITE, rel);
  if (
    !full.startsWith(root) ||
    (rel !== "index.html" && !rel.startsWith("assets/"))
  )
    return (res.writeHead(404), res.end("Not found"));
  fs.readFile(full, (e, d) => {
    if (e) {
      res.writeHead(404);
      return res.end("Not found");
    }
    res.writeHead(200, {
      "Content-Type": SMIME[path.extname(full)] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control":
        rel === "index.html" ? "no-cache" : "public, max-age=300",
    });
    res.end(d);
  });
}

async function init() {
  const c = new MongoClient(MONGO, { serverSelectionTimeoutMS: 8000 });
  await c.connect();
  U = c.db().collection("users");
  await U.createIndex({ email: 1 }, { unique: true });
  await U.createIndex({ "session.h": 1 }, { sparse: true });
  const a = await U.findOne({ email: ADMIN });
  if (!a)
    await U.insertOne({
      email: ADMIN,
      name: "Administrator",
      role: "admin",
      active: true,
      passHash: hashPw(ADMIN_PASS),
      createdAt: now(),
      startsAt: now(),
      expiresAt: FAR,
      privacyAcceptedAt: now(),
    });
  else if (!checkPw(ADMIN_PASS, a.passHash))
    await U.updateOne(
      { email: ADMIN },
      { $set: { passHash: hashPw(ADMIN_PASS) } },
    );
}

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://x"),
    p = u.pathname,
    ip = req.socket.remoteAddress;
  try {
    if (p === "/assets/style.css") return file(res, "style.css");
    if (p === "/logout") {
      await endSess(req);
      return go(res, "/", { "Set-Cookie": clr(req) });
    }
    if (p.startsWith("/api/site/")) {
      if (!limit("s" + ip, 240, 6e4))
        return json(res, 429, { error: "Too many requests" });
      return await siteApi(req, res, p, u);
    }
    if (p === "/" || p.startsWith("/assets/"))
      return sfile(
        res,
        p === "/" ? "index.html" : decodeURIComponent(p.slice(1)),
      );
    if (req.method === "POST" && p.startsWith("/api/auth/"))
      return await auth(req, res, p, ip);
    const { u: usr, why } = await me(req);
    if (p === "/login") return usr ? go(res, "/") : file(res, "login.html");
    if (p === "/api/session")
      return json(res, 200, {
        authed: !!(usr && usr.privacyAcceptedAt),
        needsPrivacy: !!(usr && !usr.privacyAcceptedAt),
        role: usr ? usr.role : null,
        db: !!U,
      });
    if (!usr) {
      if (p.startsWith("/api/"))
        return json(res, 401, { error: "Please sign in", reason: why });
      return go(res, "/login" + (why ? "?e=" + why : ""));
    }
    if (p === "/api/logout") {
      await endSess(req);
      res.setHeader("Set-Cookie", clr(req));
      return json(res, 200, { ok: true });
    }
    if (p === "/api/me")
      return json(res, 200, {
        user: {
          email: usr.email,
          name: usr.name,
          role: usr.role,
          expiresAt: usr.expiresAt,
          daysLeft: dl(usr),
        },
        privacy: !!usr.privacyAcceptedAt,
      });
    if (p === "/privacy")
      return usr.privacyAcceptedAt ? go(res, "/") : file(res, "privacy.html");
    if (p === "/api/privacy" && req.method === "POST") {
      const b = await body(req);
      if (b.accept === true) {
        await U.updateOne(
          { _id: usr._id },
          { $set: { privacyAcceptedAt: now() } },
        );
        return json(res, 200, { ok: true });
      }
      await endSess(req);
      res.setHeader("Set-Cookie", clr(req));
      return json(res, 200, { ok: true, declined: true });
    }
    if (!usr.privacyAcceptedAt)
      return p.startsWith("/api/")
        ? json(res, 403, {
            error: "Privacy policy not accepted",
            reason: "privacy",
          })
        : go(res, "/privacy");
    if (p === "/admin" || p.startsWith("/api/admin/")) {
      if (usr.role !== "admin")
        return p === "/admin"
          ? go(res, "/")
          : json(res, 403, { error: "Admins only" });
      return p === "/admin"
        ? file(res, "admin.html")
        : await admin(req, res, p);
    }
    if (p === "/app") return file(res, "app.html");
    if (p === "/api/overview") return json(res, 200, await overview());
    if (p === "/api/markets") {
      const L = await lists(),
        a = L[u.searchParams.get("x") === "bse" ? "bse" : "nse"],
        q = (u.searchParams.get("q") || "").toLowerCase(),
        pg = Math.max(0, +u.searchParams.get("page") || 0),
        N = 25;
      const r = q
        ? a.filter(
            (x) =>
              x.n.toLowerCase().includes(q) ||
              x.c.toLowerCase().includes(q) ||
              x.s.toLowerCase().includes(q),
          )
        : a;
      const rows = r.slice(pg * N, pg * N + N),
        qs = await quotes(rows.map((x) => x.s));
      return json(res, 200, {
        total: r.length,
        pages: Math.ceil(r.length / N),
        rows: rows.map((x) => ({
          ...x,
          q: qs.find((y) => y.s === x.s) || null,
        })),
        live: L.live,
      });
    }
    if (p === "/api/quote")
      return json(res, 200, await quote(u.searchParams.get("s")));
    if (p === "/api/chart") {
      const r = u.searchParams.get("r");
      if (!RG[r]) return json(res, 400, { error: "bad range" });
      return json(res, 200, await chart(u.searchParams.get("s"), r));
    }
    if (p === "/api/news")
      return json(
        res,
        200,
        await news(
          u.searchParams.get("q") || "Sensex Nifty stock market India",
        ),
      );
    if (p === "/api/quotes")
      return json(
        res,
        200,
        await quotes((u.searchParams.get("s") || "").split(",").slice(0, 40)),
      );
    res.writeHead(404);
    res.end("Not found");
  } catch (e) {
    console.error(e.message);
    json(res, 502, { error: "Upstream data error: " + e.message });
  }
});
server.listen(PORT, () =>
  console.log(`Website running at http://localhost:${PORT}`),
);
(function boot() {
  init()
    .then(() => console.log("MongoDB connected, login is ready"))
    .catch((e) => {
      console.error(
        "\nCould not connect to MongoDB at " +
          MONGO +
          "\n" +
          e.message +
          "\nThe website is running; login will work once MongoDB is reachable (retrying every 10s). Set MONGODB_URI if needed.",
      );
      U = undefined;
      setTimeout(boot, 1e4);
    });
})();
