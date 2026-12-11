/* MarketMinds × EquiVerse — site behaviour */
(function () {
  "use strict";

  var $ = function (s, r) {
    return (r || document).querySelector(s);
  };
  var $$ = function (s, r) {
    return Array.prototype.slice.call((r || document).querySelectorAll(s));
  };
  var root = document.documentElement;
  var WA_NUMBER = "919370667346"; // one number for the form, the directory and every WhatsApp button in this file

  function store(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch (e) {}
  }

  /* ---------- Footer year ---------- */
  var yr = $("#year");
  if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- Theme ---------- */
  var themeBtn = $("#themeToggle");
  var themeMeta = $('meta[name="theme-color"]');
  function isDark() {
    return root.getAttribute("data-theme") === "dark";
  }
  function syncThemeUi() {
    var dark = isDark();
    themeBtn.setAttribute(
      "aria-label",
      dark ? "Switch to light theme" : "Switch to dark theme",
    );
    if (themeMeta)
      themeMeta.setAttribute("content", dark ? "#1b2c35" : "#f3f8fc");
  }
  syncThemeUi();
  themeBtn.addEventListener("click", function () {
    var next = isDark() ? "light" : "dark";
    root.setAttribute("data-theme", next);
    store("mm-theme", next);
    syncThemeUi();
    if (typeof onTheme === "function") onTheme();
  });

  /* ---------- Nav: shadow on scroll, back-to-top ---------- */
  var nav = $("#nav"),
    toTop = $("#toTop");
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    nav.classList.toggle("scrolled", y > 8);
    toTop.classList.toggle("show", y > 700);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  toTop.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  /* ---------- Mobile menu ---------- */
  var menu = $("#mobileMenu"),
    burger = $("#hamburger"),
    closeBtn = $("#mobileClose");
  function openMenu() {
    menu.classList.add("open");
    menu.setAttribute("aria-hidden", "false");
    burger.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
    closeBtn.focus();
  }
  function closeMenu(returnFocus) {
    menu.classList.remove("open");
    menu.setAttribute("aria-hidden", "true");
    burger.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
    if (returnFocus) burger.focus();
  }
  burger.addEventListener("click", openMenu);
  closeBtn.addEventListener("click", function () {
    closeMenu(true);
  });
  $$("a", menu).forEach(function (a) {
    a.addEventListener("click", function () {
      closeMenu(false);
    });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && menu.classList.contains("open")) closeMenu(true);
  });
  window.addEventListener("resize", function () {
    if (window.innerWidth > 1180 && menu.classList.contains("open"))
      closeMenu(false);
  });

  /* ---------- Login gate + live market data ---------- */
  // Prices, ticker and the index chart are public. News, movers and the full stock app live in the member dashboard.
  var TICKER = [
    "SENSEX",
    "NIFTY 50",
    "BANK NIFTY",
    "RELIANCE",
    "INFY",
    "TCS",
    "HDFC BANK",
    "WIPRO",
    "BAJFINANCE",
    "GOLD $/oz",
    "USD/INR",
  ];
  var tk = $("#ticker"),
    liveTag = $("#liveTag"),
    started = false,
    MINUS = "\u2212";
  function tickerHtml(dup) {
    return TICKER.map(function (d) {
      return (
        '<div class="ticker-item"' +
        (dup ? ' aria-hidden="true"' : "") +
        ' data-sym="' +
        d +
        '"><span class="sym">' +
        d +
        '</span><span class="price">\u2013</span><span class="chg">\u2013</span></div>'
      );
    }).join("");
  }
  function fnum(x, d) {
    return Number(x).toLocaleString("en-IN", {
      minimumFractionDigits: d,
      maximumFractionDigits: d,
    });
  }
  function sgn(x, d) {
    return (x < 0 ? MINUS : "+") + fnum(Math.abs(x), d);
  }
  function setChg(el, q, withAbs) {
    var up = q.chg >= 0;
    el.className =
      el.className.replace(/\b(up|dn)\b/g, "").trim() + (up ? " up" : " dn");
    el.textContent =
      (up ? "\u25B2 " : "\u25BC ") +
      (withAbs
        ? sgn(q.chg, 2) + " (" + sgn(q.pct, 2) + "%)"
        : sgn(q.pct, 2) + "%");
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      }[c];
    });
  }
  function ago(t) {
    var m = Math.max(1, Math.round((Date.now() - t) / 6e4));
    return m < 60
      ? m + " min ago"
      : m < 1440
        ? Math.round(m / 60) + " hr ago"
        : Math.round(m / 1440) + " d ago";
  }
  function jget(u) {
    return fetch(u, { cache: "no-store", credentials: "same-origin" }).then(
      function (r) {
        if (!r.ok) throw new Error("http");
        return r.json();
      },
    );
  }

  /* market numbers: ticker, index card, movers. Always filled (live when open, last close when closed) */
  var lastQuotes = null;
  function dstr(t) {
    return new Date(t).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
    });
  }
  function tstr(t) {
    return new Date(t).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  }
  function applyMarket(d, saved) {
    lastQuotes = d.quotes;
    $$(".ticker-item", tk).forEach(function (el) {
      var q = d.quotes[el.getAttribute("data-sym")];
      if (!q) return;
      el.querySelector(".price").textContent = fnum(q.price, 2);
      setChg(el.querySelector(".chg"), q, true);
    });
    $$(".index-item[data-idx]").forEach(function (el) {
      var q = d.quotes[el.getAttribute("data-idx")];
      if (!q) return;
      el.querySelector(".index-val").textContent = fnum(q.price, 0);
      setChg(el.querySelector(".index-chg"), q, false);
    });
    var live = d.open && !d.stale && !saved;
    liveTag.classList.toggle("off", !live);
    liveTag.textContent = live
      ? "Live \u00B7 " + tstr(d.updated)
      : d.stale || saved
        ? "Last saved data \u00B7 " +
          dstr(d.updated) +
          " " +
          tstr(d.updated).slice(0, 5)
        : "Market closed \u00B7 last close " + dstr(d.asOf || d.updated);
    updateChartHeader();
  }
  function loadMarket() {
    jget("/api/site/market")
      .then(function (d) {
        applyMarket(d, false);
        try {
          localStorage.setItem("mm-market", JSON.stringify(d));
        } catch (e) {}
      })
      .catch(function (e) {
        if (!lastQuotes) {
          liveTag.classList.add("off");
          liveTag.textContent = "Data temporarily unavailable";
        }
      });
  }

  /* chart: same engine and look as the member dashboard (candles/line + volume), limited to the 4 selectable indices */
  var chart = null,
    series = null,
    vol = null,
    tf = "1D",
    sym = "NIFTY 50",
    mode = "candle",
    lastBars = [],
    lastT = 0,
    msg = $("#chartMsg");
  function css(v) {
    return getComputedStyle(root).getPropertyValue(v).trim();
  }
  function chartTheme() {
    return {
      layout: {
        background: { color: "transparent" },
        textColor: css("--text-3"),
        fontFamily: css("--font-mono"),
      },
      grid: {
        vertLines: { color: css("--line") },
        horzLines: { color: css("--line") },
      },
      rightPriceScale: { borderColor: css("--line") },
      timeScale: { borderColor: css("--line"), timeVisible: true },
    };
  }
  function drawSeries(bars) {
    if (!window.LightweightCharts || !bars.length) return;
    if (!chart)
      chart = LightweightCharts.createChart(
        $("#mmChart"),
        Object.assign({ autoSize: true }, chartTheme()),
      );
    if (series) {
      chart.removeSeries(series);
      series = null;
    }
    if (vol) {
      chart.removeSeries(vol);
      vol = null;
    }
    var up = css("--green"),
      dn = css("--red");
    if (mode === "candle") {
      series = chart.addCandlestickSeries({
        upColor: up,
        downColor: dn,
        borderVisible: false,
        wickUpColor: up,
        wickDownColor: dn,
      });
      series.setData(
        bars.map(function (b) {
          return {
            time: b.time,
            open: b.open,
            high: b.high,
            low: b.low,
            close: b.close,
          };
        }),
      );
    } else {
      var col = bars[bars.length - 1].close >= bars[0].open ? up : dn;
      series = chart.addAreaSeries({
        lineColor: col,
        topColor: col + "55",
        bottomColor: col + "00",
      });
      series.setData(
        bars.map(function (b) {
          return { time: b.time, value: b.close };
        }),
      );
    }
    if (
      bars.some(function (b) {
        return b.volume > 0;
      })
    ) {
      vol = chart.addHistogramSeries({
        priceFormat: { type: "volume" },
        priceScaleId: "v",
        color: css("--teal") + "55",
      });
      chart
        .priceScale("v")
        .applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
      vol.setData(
        bars.map(function (b) {
          return { time: b.time, value: b.volume || 0 };
        }),
      );
    }
    chart.timeScale().fitContent();
    lastT = bars[bars.length - 1].time;
  }
  function cleanBars(a) {
    var t = -1;
    return a.filter(function (b) {
      if (b.time <= t || b.close == null) return false;
      t = b.time;
      return true;
    });
  }
  function loadChart(silent) {
    if (!silent) {
      msg.hidden = false;
      msg.textContent = "Loading chart\u2026";
    }
    jget("/api/site/chart?s=" + encodeURIComponent(sym) + "&tf=" + tf)
      .then(function (d) {
        var bars = cleanBars(d.bars || []);
        if (!bars.length) {
          if (!silent) {
            msg.hidden = false;
            msg.textContent = "No chart data available for this period.";
          }
          return;
        }
        msg.hidden = true;
        if (silent && series && bars.length >= lastBars.length - 2) {
          bars.forEach(function (b) {
            if (b.time >= lastT) {
              try {
                if (mode === "candle")
                  series.update({
                    time: b.time,
                    open: b.open,
                    high: b.high,
                    low: b.low,
                    close: b.close,
                  });
                else series.update({ time: b.time, value: b.close });
                if (vol) vol.update({ time: b.time, value: b.volume || 0 });
                lastT = b.time;
              } catch (e) {}
            }
          });
          lastBars = bars;
        } else {
          lastBars = bars;
          drawSeries(bars);
        }
      })
      .catch(function (e) {
        if (!lastBars.length) {
          msg.hidden = false;
          msg.textContent = "Chart data is temporarily unavailable.";
        }
      });
  }
  function withChartLib(cb) {
    if (window.LightweightCharts) return cb();
    var sc = document.createElement("script");
    sc.src = "/assets/vendor/lightweight-charts.standalone.production.js";
    sc.onload = cb;
    sc.onerror = function () {
      msg.hidden = false;
      msg.textContent = "The chart could not be loaded.";
    };
    document.head.appendChild(sc);
  }
  function updateChartHeader() {
    var q = lastQuotes && lastQuotes[sym],
      el = $("#chartPx");
    if (!q || !el) return;
    el.innerHTML =
      fnum(q.price, 2) +
      ' <span class="' +
      (q.chg >= 0 ? "up" : "dn") +
      '">' +
      (q.chg >= 0 ? "\u25B2 " : "\u25BC ") +
      sgn(q.pct, 2) +
      "%</span>";
  }
  function onTheme() {
    if (chart) {
      chart.applyOptions(chartTheme());
      drawSeries(lastBars);
    }
  }
  $$("#chartTabs button").forEach(function (b) {
    b.addEventListener("click", function () {
      $$("#chartTabs button").forEach(function (x) {
        x.classList.remove("active");
        x.setAttribute("aria-pressed", "false");
      });
      b.classList.add("active");
      b.setAttribute("aria-pressed", "true");
      tf = b.getAttribute("data-tf");
      lastBars = [];
      loadChart();
    });
  });
  $("#chartSym").addEventListener("change", function (e) {
    sym = e.target.value;
    lastBars = [];
    updateChartHeader();
    loadChart();
  });
  $("#chartMode").addEventListener("click", function (e) {
    mode = mode === "area" ? "candle" : "area";
    e.currentTarget.textContent = mode === "candle" ? "Line" : "Candles";
    drawSeries(lastBars);
  });

  /* start: prices, ticker and chart are public; the session only changes the Log in button */
  tk.innerHTML = tickerHtml(false) + tickerHtml(true); // doubled for a seamless loop; updates edit text only so the scroll never restarts
  try {
    var cm = JSON.parse(localStorage.getItem("mm-market") || "null");
    if (cm && cm.quotes) applyMarket(cm, true);
  } catch (e) {}
  loadMarket();
  withChartLib(function () {
    loadChart();
  });
  setInterval(function () {
    if (!document.hidden) {
      loadMarket();
      loadChart(true);
    }
  }, 15000);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) {
      loadMarket();
      loadChart(true);
    }
  });
  fetch("/api/session", { cache: "no-store", credentials: "same-origin" })
    .then(function (r) {
      return r.ok ? r.json() : {};
    })
    .then(function (s) {
      if (s.authed) {
        $$("#loginBtn,#loginBtnM").forEach(function (a) {
          a.href = "/app";
          a.textContent = "Dashboard";
        });
        $("#navOut").hidden = false;
        $("#logoutM").hidden = false;
      } else if (s.needsPrivacy) {
        $$("#loginBtn,#loginBtnM").forEach(function (a) {
          a.href = "/privacy";
          a.textContent = "Continue";
        });
      }
    })
    .catch(function () {});

  /* ---------- Lead form ---------- */
  var form = $("#leadForm"),
    success = $("#formSuccess"),
    wrap = $("#formWrap"),
    submitBtn = $("#submitBtn");

  function setInvalid(id, bad) {
    var field = $("#" + id).closest(".field");
    field.classList.toggle("invalid", bad);
    $("#" + id).setAttribute("aria-invalid", bad ? "true" : "false");
    return bad;
  }
  function validate() {
    var f = form.elements;
    var mobileDigits = f.mobile.value.replace(/\D/g, "");
    var errs = [
      setInvalid("fname", !f.fname.value.trim()),
      setInvalid(
        "mobile",
        !(
          /^[0-9+\s\-()]+$/.test(f.mobile.value.trim()) &&
          mobileDigits.length >= 10 &&
          mobileDigits.length <= 15
        ),
      ),
      setInvalid(
        "email",
        !!f.email.value.trim() &&
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim()),
      ),
      setInvalid("interest", !f.interest.value),
    ];
    return errs.indexOf(true) === -1;
  }
  ["fname", "mobile", "email", "interest"].forEach(function (id) {
    var el = $("#" + id);
    el.addEventListener("input", function () {
      if (el.closest(".field").classList.contains("invalid")) validate();
    });
    el.addEventListener("change", function () {
      if (el.closest(".field").classList.contains("invalid")) validate();
    });
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!validate()) {
      var firstBad = $(".field.invalid .input, .field.invalid .select", form);
      if (firstBad) firstBad.focus();
      return;
    }
    var f = form.elements;
    var first = f.fname.value.trim();
    var full = (first + " " + f.lname.value.trim()).trim();
    var lines = [
      "Hi, I\u2019m " +
        full +
        " and I\u2019m interested in: " +
        f.interest.value +
        ".",
      f.amount.value ? "Investment range: " + f.amount.value + "." : "",
      "My number is " + f.mobile.value.trim() + ".",
      f.email.value.trim() ? "Email: " + f.email.value.trim() + "." : "",
    ].filter(Boolean);

    submitBtn.disabled = true;
    submitBtn.querySelector("span").textContent = "Submitting\u2026";
    setTimeout(function () {
      $("#successName").textContent = first;
      $("#successWa").href =
        "https://wa.me/" +
        WA_NUMBER +
        "?text=" +
        encodeURIComponent(lines.join(" "));
      wrap.style.display = "none";
      success.classList.add("show");
      success.focus({ preventScroll: true });
      success.scrollIntoView({ behavior: "smooth", block: "center" });
      form.reset();
      submitBtn.disabled = false;
      submitBtn.querySelector("span").textContent = "Get free consultation";
    }, 700);
  });

  $("#formAgain").addEventListener("click", function () {
    success.classList.remove("show");
    wrap.style.display = "";
    $("#fname").focus();
  });

  /* ---------- Pricing: preselect the chosen plan in the form ---------- */
  $$(".plan-cta").forEach(function (a) {
    a.addEventListener("click", function () {
      var sel = $("#interest");
      sel.value = a.getAttribute("data-plan");
      if (sel.closest(".field").classList.contains("invalid")) validate();
      // if the form was showing the "thank you" panel, bring the form back
      if (success.classList.contains("show")) {
        success.classList.remove("show");
        wrap.style.display = "";
      }
    });
  });

  /* ---------- Explore: SIP / Mutual Funds / Insurance directory ---------- */
  (function explore() {
    var D = window.MM_EXPLORE,
      section = $("#explore");
    if (!section) return;
    if (!D || !D.providers || !D.categories) {
      // data file missing: hide the section and its links cleanly
      section.hidden = true;
      $$('a[href="#explore"], a[href^="#explore-"]').forEach(function (a) {
        var li = a.closest("li");
        (li || a).hidden = true;
      });
      return;
    }
    var ORDER = ["sip", "mutual-funds", "insurance"],
      cats = D.categories;
    var cat = "sip",
      needle = "";
    var tabs = $$("#exploreTabs .tab"),
      grid = $("#exploreGrid"),
      search = $("#exploreSearch"),
      panel = $("#explorePanel");

    function list(c) {
      return D.providers
        .filter(function (p) {
          return p.category === c;
        })
        .sort(function (a, b) {
          return (a.order || 0) - (b.order || 0);
        });
    }
    function initials(name) {
      var w =
        String(name)
          .replace(/[^A-Za-z0-9 ]/g, "")
          .trim()
          .split(/\s+/)[0] || "?";
      return w.slice(0, 2).toUpperCase();
    }
    function wa(msg) {
      return "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(msg);
    }
    function http(u) {
      return /^https?:\/\//i.test(u || "") ? u : "";
    }

    function card(p, i, meta) {
      var site = http(p.website);
      return (
        '<article class="card pcard" style="animation-delay:' +
        Math.min(i, 8) * 40 +
        'ms">' +
        '<div class="pcard-top"><div class="ico ' +
        esc(meta.tone || "") +
        '" aria-hidden="true">' +
        esc(initials(p.name)) +
        "</div>" +
        '<div class="pcard-id"><h4>' +
        esc(p.name) +
        '</h4><span class="kind">' +
        esc(p.kind) +
        "</span></div></div>" +
        '<p class="pdesc">' +
        esc(p.description) +
        "</p>" +
        '<div class="pactions">' +
        (site
          ? '<a class="btn btn-ghost btn-sm" href="' +
            esc(site) +
            '" target="_blank" rel="noopener noreferrer nofollow">Official website<svg class="icon" aria-hidden="true"><use href="#i-external"/></svg></a>'
          : "") +
        '<a class="btn btn-wa btn-sm" href="' +
        esc(
          wa(
            "Hello MarketMinds \u00D7 EquiVerse, I would like to know more about " +
              p.name +
              " (" +
              meta.label +
              "). Please share the details.",
          ),
        ) +
        '" target="_blank" rel="noopener"><svg class="icon icon-fill" aria-hidden="true"><use href="#i-wa"/></svg>Ask on WhatsApp</a>' +
        "</div></article>"
      );
    }

    function render() {
      var meta = cats[cat],
        all = list(cat),
        n = needle.trim().toLowerCase();
      var rows = n
        ? all.filter(function (p) {
            return p.name.toLowerCase().indexOf(n) > -1;
          })
        : all;
      $("#exploreTitle").textContent = meta.title;
      $("#exploreIntro").textContent = meta.intro;
      $("#exploreRisk").textContent = meta.risk;
      $("#ctaLabel").textContent = meta.label;
      var cta = $("#exploreWa");
      cta.href = wa(meta.wa);
      cta.querySelector("span").textContent = "Talk to us about " + meta.label;
      $("#exploreCount").textContent = n
        ? rows.length + " of " + all.length + " providers"
        : all.length + " providers";
      grid.innerHTML = rows.length
        ? rows
            .map(function (p, i) {
              return card(p, i, meta);
            })
            .join("")
        : '<div class="explore-empty">No providers match \u201C' +
          esc(needle.trim()) +
          "\u201D. Try a shorter name.</div>";
      panel.setAttribute("aria-labelledby", "tab-" + cat);
    }

    function select(c, focus) {
      if (!cats[c]) return;
      cat = c;
      tabs.forEach(function (t) {
        var on = t.getAttribute("data-cat") === c;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        if (on && focus) t.focus();
      });
      render();
    }

    tabs.forEach(function (t) {
      t.querySelector(".count").textContent = list(
        t.getAttribute("data-cat"),
      ).length;
      t.addEventListener("click", function () {
        select(t.getAttribute("data-cat"));
      });
      t.addEventListener("keydown", function (e) {
        // arrow-key navigation, as expected of tabs
        var i = ORDER.indexOf(cat),
          k = e.key;
        if (k === "ArrowRight" || k === "ArrowDown") i = (i + 1) % ORDER.length;
        else if (k === "ArrowLeft" || k === "ArrowUp")
          i = (i + ORDER.length - 1) % ORDER.length;
        else if (k === "Home") i = 0;
        else if (k === "End") i = ORDER.length - 1;
        else return;
        e.preventDefault();
        select(ORDER[i], true);
      });
    });
    search.addEventListener("input", function () {
      needle = search.value;
      render();
    });

    // deep links such as #explore-insurance (footer) open the right tab, then scroll to the section
    function openFromHash(h, smooth) {
      var m = /^#explore-(sip|mutual-funds|insurance)$/.exec(h || "");
      if (!m) return false;
      select(m[1]);
      section.scrollIntoView({
        behavior: smooth ? "smooth" : "auto",
        block: "start",
      });
      return true;
    }
    $$('a[href^="#explore-"]').forEach(function (a) {
      a.addEventListener("click", function (e) {
        if (openFromHash(a.getAttribute("href"), true)) {
          e.preventDefault();
          try {
            history.replaceState(null, "", "#explore");
          } catch (x) {}
        }
      });
    });

    render();
    if (/^#explore-/.test(location.hash))
      window.addEventListener("load", function () {
        openFromHash(location.hash, false);
      });
  })();

  /* ---------- Scroll spy ---------- */
  var navLinks = $$(".nav-links a");
  var spyIds = navLinks.map(function (a) {
    return a.getAttribute("href").slice(1);
  });
  if ("IntersectionObserver" in window) {
    var spy = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            navLinks.forEach(function (a) {
              a.classList.toggle(
                "active",
                a.getAttribute("href") === "#" + en.target.id,
              );
            });
          }
        });
      },
      { rootMargin: "-35% 0px -55% 0px" },
    );
    spyIds.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) spy.observe(el);
    });
  }

  /* ---------- Scroll reveal ---------- */
  var revealEls = $$(".reveal");
  if ("IntersectionObserver" in window) {
    var rv = new IntersectionObserver(
      function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add("visible");
            rv.unobserve(e.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" },
    );
    revealEls.forEach(function (el) {
      rv.observe(el);
    });
  } else {
    revealEls.forEach(function (el) {
      el.classList.add("visible");
    });
  }
})();
