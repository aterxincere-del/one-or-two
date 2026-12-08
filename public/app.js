(function () {
  const GKEY = document.documentElement.getAttribute("data-guide");
  const BASE = window.GUIDES[GKEY].chapters;
  const I = window.I18N, EN = (I.en && I.en[GKEY]) || {};
  let lang = "th";
  try { lang = localStorage.getItem("lang") || "th"; } catch (e) {}
  let chapters = BASE;
  function localize() {
    chapters = lang === "en" ? BASE.map((c) => {
      const e = EN[c.id];
      const eh = window.GUIDES_EN && window.GUIDES_EN[GKEY] && window.GUIDES_EN[GKEY][c.id];
      return e ? Object.assign({}, c, { title: e[0], short: e[1], summary: e[2], advice: e[3],
        tabs: c.tabs.map((t, j) => Object.assign({}, t, { title: (e[4] && e[4][j]) || t.title, html: (eh && eh[j]) || t.html })) }) : c;
    }) : BASE;
  }
  function loadEN(cb) {
    if (window.GUIDES_EN && window.GUIDES_EN[GKEY]) return cb();
    const s = document.createElement("script");
    s.src = "en-" + GKEY + ".js?v=4";
    s.onload = cb; s.onerror = cb;
    document.head.appendChild(s);
  }
  function U(k) { const v = I.ui[lang] && I.ui[lang][k]; return v == null ? I.ui.th[k] : v; }
  localize();

  const navEl = document.getElementById("nav");
  const searchEl = document.getElementById("search");
  const hero = document.getElementById("hero");
  const chKicker = document.getElementById("chKicker");
  const chTitle = document.getElementById("chTitle");
  const chMeta = document.getElementById("chMeta");
  const summaryEl = document.getElementById("summary");
  const tabsEl = document.getElementById("tabs");
  const contentEl = document.getElementById("content");
  const adviceEl = document.getElementById("advice");
  const pagerEl = document.getElementById("pager");
  const crumbChapter = document.getElementById("crumbChapter");
  const tabCount = document.getElementById("tabCount");
  const progressBar = document.getElementById("progressBar");
  const sidebar = document.getElementById("sidebar");
  const menuToggle = document.getElementById("menuToggle");
  const navClose = document.getElementById("navClose");
  const scrim = document.getElementById("scrim");

  function closeNav() {
    sidebar.classList.remove("is-open");
    document.body.classList.remove("nav-open");
    menuToggle.setAttribute("aria-expanded", "false");
  }

  let state = { ch: 0, tab: 0 };

  /* ---------- scroll helper ---------- */
  function topOfView() {
    const y = document.getElementById("chapter").getBoundingClientRect().top + window.scrollY - 66;
    window.scrollTo({ top: Math.max(y, 0), behavior: "smooth" });
  }

  /* ---------- nav ---------- */
  function renderNav(filter) {
    navEl.innerHTML = "";
    const q = (filter || "").trim().toLowerCase();
    const list = chapters
      .map((c, i) => ({ c, i }))
      .filter(({ c }) => {
        if (!q) return true;
        const hay = [c.title, c.short, c.summary, ...c.tabs.map((t) => t.title)].join(" ").toLowerCase();
        return hay.includes(q);
      });

    if (!list.length) {
      const p = document.createElement("p");
      p.className = "nav__empty";
      p.textContent = U("none");
      navEl.appendChild(p);
      return;
    }

    let prevNumbered = null;
    list.forEach(({ c, i }) => {
      const numbered = Boolean(c.num);
      if (!q && prevNumbered !== numbered) {
        const g = document.createElement("p");
        g.className = "nav__group";
        g.textContent = numbered ? U("allCh") : U("startGrp");
        navEl.appendChild(g);
        prevNumbered = numbered;
      }
      const b = document.createElement("button");
      b.type = "button";
      b.className = "nav__item" + (i === state.ch ? " is-active" : "");
      b.innerHTML =
        '<span class="nav__num">' + (c.num ? c.num.padStart(2, "0") : "·") + "</span>" +
        '<span class="nav__label">' + escapeHtml(c.short) + "</span>" +
        (c.tabs.length > 1 ? '<span class="nav__count">' + c.tabs.length + "</span>" : "");
      b.setAttribute("aria-current", i === state.ch ? "page" : "false");
      b.addEventListener("click", () => {
        state = { ch: i, tab: 0 };
        render();
        if (!(c.tabs.length > 1 && window.innerWidth <= 1040)) closeNav();
        topOfView();
      });
      navEl.appendChild(b);
      if (i === state.ch && c.tabs.length > 1 && !q) {
        const ol = document.createElement("ol");
        ol.className = "nav__sub";
        c.tabs.forEach((t, j) => {
          const li = document.createElement("li");
          const sb = document.createElement("button");
          sb.type = "button";
          sb.setAttribute("data-i", j);
          sb.textContent = t.title;
          sb.addEventListener("click", () => { goSec(j); if (window.innerWidth <= 1040) closeNav(); });
          li.appendChild(sb);
          ol.appendChild(li);
        });
        navEl.appendChild(ol);
      }
    });
    markSub();
  }

  function cleanTab(s) {
    return String(s).replace(/^\d+(?:\.\d+)*\.?\s+/, "");
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]));
  }

  /* ---------- chapter ---------- */
  function render() {
    const c = chapters[state.ch];
    if (!c) return;
    state.tab = Math.min(state.tab, c.tabs.length - 1);

    hero.style.display = state.ch === 0 ? "" : "none";

    chKicker.textContent = c.num ? U("chap") + " " + c.num.padStart(2, "0") : (state.ch === 0 ? U("before") : U("princ"));
    chTitle.textContent = c.title;
    chMeta.textContent = U("meta").replace("{n}", c.tabs.length).replace("{m}", Math.max(4, Math.round(wordCount(c) / 220)));
    summaryEl.innerHTML = "<p>" + escapeHtml(c.summary) + "</p>";
    crumbChapter.textContent = c.short;
    tabCount.textContent = U("tabcount").replace("{n}", c.tabs.length);

    tabsEl.innerHTML = "";
    tabsEl.style.display = "none";

    renderTabsAndContent(c);
    renderAdvice(c);
    renderPager();
    renderNav(searchEl.value);
    updateHash();
    updateProgress();
    if (state.tab > 0) { spyLock = Date.now() + 1200; requestAnimationFrame(() => scrollToSec(state.tab, false)); setTimeout(() => scrollToSec(state.tab, false), 500); }
  }

  function renderTabsAndContent(c) {
    const multi = c.tabs.length > 1;
    const note = lang === "en" && U("enote") ? '<div class="callout callout--note ennote" data-icon="🌐"><p>' + U("enote") + "</p></div>" : "";
    contentEl.innerHTML = note + c.tabs.map((t, j) =>
      '<section class="sec" id="sec-' + j + '" data-i="' + j + '">' +
      (multi ? '<h2 class="sec__title">' + escapeHtml(t.title) + "</h2>" : "") + t.html + "</section>").join("");
    wrapTables();
    contentEl.querySelectorAll("[data-quiz]").forEach(initQuiz);
    contentEl.querySelectorAll("details.fold").forEach((d) => d.addEventListener("toggle", updateProgress));
    updateProgress();
  }

  /* ---------- sections: scroll-spy contents ---------- */
  let spyLock = 0;
  const secPill = document.getElementById("secPill");
  function scrollToSec(j, smooth) {
    const el = document.getElementById("sec-" + j);
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY - 84;
    window.scrollTo({ top: Math.max(y, 0), behavior: smooth ? "smooth" : "auto" });
  }
  function goSec(j) {
    const c = chapters[state.ch];
    if (j < 0 || j >= c.tabs.length) return;
    spyLock = Date.now() + 900;
    state.tab = j; markSub(); updateHash(); scrollToSec(j, true);
  }
  function markSub() {
    const c = chapters[state.ch];
    navEl.querySelectorAll(".nav__sub button").forEach((b) => {
      const i = +b.getAttribute("data-i");
      b.classList.toggle("is-current", i === state.tab);
      b.classList.toggle("is-done", i < state.tab);
      if (i === state.tab) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
    });
    const cur = navEl.querySelector(".nav__sub .is-current");
    if (cur) {
      const nr = navEl.getBoundingClientRect(), r = cur.getBoundingClientRect();
      if (r.top < nr.top + 50 || r.bottom > nr.bottom - 50) navEl.scrollTop += r.top - nr.top - nr.height / 2;
    }
    if (secPill) {
      if (c.tabs.length > 1) {
        secPill.hidden = false;
        secPill.querySelector("span").textContent = (state.tab + 1) + "/" + c.tabs.length + " · " + c.tabs[state.tab].title;
      } else secPill.hidden = true;
    }
  }
  let spyTick = false;
  function spy() {
    spyTick = false;
    if (Date.now() < spyLock) return;
    const secs = contentEl.querySelectorAll(".sec");
    if (secs.length < 2) return;
    let cur = 0;
    secs.forEach((s, i) => { if (s.getBoundingClientRect().top <= 160) cur = i; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) cur = secs.length - 1;
    if (cur !== state.tab) { state.tab = cur; markSub(); updateHash(); }
  }
  window.addEventListener("scroll", () => { if (!spyTick) { spyTick = true; requestAnimationFrame(spy); } }, { passive: true });
  if (secPill) secPill.addEventListener("click", () => { sidebar.classList.add("is-open"); document.body.classList.add("nav-open"); menuToggle.setAttribute("aria-expanded", "true"); markSub(); });

  function wrapTables() {
    contentEl.querySelectorAll("table").forEach((tbl) => {
      if (tbl.parentElement.classList.contains("table-wrap")) return;
      const w = document.createElement("div");
      w.className = "table-wrap";
      tbl.parentNode.insertBefore(w, tbl);
      w.appendChild(tbl);
    });
  }

  function renderAdvice(c) {
    if (!c.advice || !c.advice.length) {
      adviceEl.style.display = "none";
      return;
    }
    adviceEl.style.display = "";
    adviceEl.innerHTML =
      "<h3>" + U("advice") + "</h3><ul>" +
      c.advice.map((a) => "<li>" + escapeHtml(a) + "</li>").join("") +
      "</ul>";
  }

  function renderPager() {
    const prev = chapters[state.ch - 1];
    const next = chapters[state.ch + 1];
    pagerEl.innerHTML = "";
    const mk = (c, dir, align) => {
      const b = document.createElement("button");
      b.type = "button";
      if (!c) { b.disabled = true; b.innerHTML = '<span class="pager__dir">' + dir + "</span><span class=\"pager__title\">—</span>"; return b; }
      b.className = align === "right" ? "align-right" : "";
      b.innerHTML = '<span class="pager__dir">' + dir + '</span><span class="pager__title">' + escapeHtml(c.short) + "</span>";
      b.addEventListener("click", () => { state = { ch: chapters.indexOf(c), tab: 0 }; render(); topOfView(); });
      return b;
    };
    pagerEl.appendChild(mk(prev, U("prev")));
    pagerEl.appendChild(mk(next, U("next"), "right"));
  }

  function wordCount(c) {
    const txt = (c.summary || "") + " " + c.tabs.map((t) => t.html.replace(/<[^>]+>/g, " ")).join(" ");
    return txt.length / 4.5;
  }


  /* ---------- quiz ---------- */
  const QUIZ_READY = {
    title: "เกมทดสอบความพร้อมในการอยู่ร่วมกัน",
    hint: "ตอบตามความเป็นจริงของวันนี้ 20 ข้อ ใช้เวลาประมาณ 5 นาที คำตอบไม่ถูกบันทึกหรือส่งไปที่ใด",
    scale: ["ไม่จริงเลย", "ค่อนข้างไม่จริง", "ค่อนข้างจริง", "จริงมาก"],
    sections: [
      { key: "money", label: "เงินและความโปร่งใส", items: [
        { t: "ฉันรู้หนี้ทุกก้อนของคู่และจำนวนที่ต้องจ่ายต่อเดือน", r: false },
        { t: "เราตกลงเพดานการใช้จ่ายที่ไม่ต้องถามกันไว้เป็นตัวเลขแล้ว", r: false },
        { t: "ฉันมีบัญชีเงินส่วนตัวที่ฉันควบคุมเองได้", r: false },
        { t: "เราเคยพูดกันแล้วว่าใครรับผิดชอบค่าใช้จ่ายเรื่องใด", r: false },
        { t: "ฉันเลี่ยงที่จะพูดเรื่องเงินกับคู่เพราะกลัวทะเลาะ", r: true }
      ]},
      { key: "talk", label: "การสื่อสารและความขัดแย้ง", items: [
        { t: "เมื่อโกรธ ฉันบอกได้ว่าต้องการเวลาพักเท่าไร", r: false },
        { t: "เรากลับมาคุยเรื่องเดิมได้โดยไม่ต้องรอให้จางหายเอง", r: false },
        { t: "ฉันพูดเรื่องที่กังวลได้โดยไม่กลัวว่าอีกฝ่ายจะโกรธ", r: false },
        { t: "เวลาทะเลาะ ฉันมักพูดถึงความผิดของอีกฝ่ายมากกว่าความรู้สึกของตัวเอง", r: true }
      ]},
      { key: "daily", label: "ชีวิตประจำวันและภาระงาน", items: [
        { t: "งานบ้านในบ้านเรามีเจ้าภาพชัดเจน", r: false },
        { t: "ฉันมีเวลาส่วนตัวที่แน่นอนในแต่ละสัปดาห์", r: false },
        { t: "เราตกลงเรื่องสัตว์เลี้ยงและพื้นที่ส่วนตัวก่อนอยู่ด้วยกัน", r: false },
        { t: "งานคิดและงานจำในบ้านตกอยู่กับคนใดคนหนึ่งเป็นหลัก", r: true }
      ]},
      { key: "safety", label: "ขอบเขตและความปลอดภัย", items: [
        { t: "ฉันรู้สึกปลอดภัยที่จะพูดว่าไม่ ทั้งเรื่องเพศ เงิน และการพบญาติ", r: false },
        { t: "ฉันไม่เคยถูกบังคับ ควบคุม หรือขู่ให้กลัวจากคู่", r: false },
        { t: "ฉันมีเงินและแผนที่อยู่ฉุกเฉินของตัวเอง", r: false },
        { t: "คู่ของฉันไม่เคยแชร์รูปหรือเรื่องส่วนตัวของฉันโดยไม่ได้รับอนุญาต", r: false }
      ]},
      { key: "future", label: "แผนอนาคตที่ตรงกัน", items: [
        { t: "เราพูดถึงแผนมีหรือไม่มีลูกอย่างจริงจังแล้ว", r: false },
        { t: "เราตกลงเรื่องที่อยู่และงานในอีก 3 ปีข้างหน้าได้", r: false },
        { t: "เรารู้ว่าเรื่องใดที่ญาติตัดสินแทนเราไม่ได้", r: false }
      ]}
    ],
    bands: [
      { min: 0,  max: 49,  name: "ยังไม่พร้อม", tone: "alert",
        text: "ยังมีเรื่องสำคัญที่ยังไม่ได้คุยกัน ให้เริ่มจากแบบฝึกหัดที่ 1–3 ในบทที่ 13 แล้วกลับมาทำอีกครั้ง อย่าเพิ่งลงนามหรือย้ายเข้ามาอยู่ด้วยกันก่อนคุยเรื่องเงินและความปลอดภัยให้จบ" },
      { min: 50, max: 64,  name: "พร้อมบางส่วน", tone: "warn",
        text: "พื้นฐานดีแต่ยังมีช่องว่าง ให้เลือกสองข้อที่คะแนนต่ำสุดมาคุยในสัปดาห์นี้ แล้วเขียนข้อตกลงเป็นลายลักษณ์อักษร" },
      { min: 65, max: 79,  name: "พร้อม", tone: "good",
        text: "คุยเรื่องสำคัญครบเกือบทั้งหมดแล้ว ให้ทำข้อตกลงเป็นลายลักษณ์อักษรและนัดทบทวนทุกหกเดือน เพื่อไม่ให้เรื่องที่ตกลงไว้เลือนหาย" },
      { min: 80, max: 100, name: "พร้อมมาก", tone: "good",
        text: "มีระบบที่ดีทั้งเรื่องเงิน เวลา และขอบเขต ให้รักษาด้วยการเช็คอินรายสัปดาห์และทบทวนข้อตกลงปีละครั้ง เพราะความพร้อมเปลี่ยนได้เมื่อชีวิตเปลี่ยน" }
    ],
    flags: [
      { si: 3, qi: 1, when: "low", msg: "หัวข้อขอบเขตและความปลอดภัยได้คะแนนต่ำ ถ้ารู้สึกถูกควบคุมหรือกลัวการตอบปฏิเสธ นี่ไม่ใช่เรื่องการสื่อสาร ให้โทร 1300 หรือ 191 และอ่านบทที่ 12" },
      { si: 0, qi: 4, when: "low", msg: "มีการเลี่ยงคุยเรื่องเงิน ถ้ายังไม่เปิดเผยตัวเลขจริงก่อนสร้างภาระร่วมกัน ความเสี่ยงจะตกอยู่กับทั้งคู่" }
    ],
    showLow: true,
    lowHeading: "สองสามข้อที่ควรคุยต่อ",
    foot: "ผลนี้เป็นเครื่องมือชวนคุย ไม่ใช่การวินิจฉัย ถ้ามีความรุนแรงหรือความกลัว ให้โทร 1300 หรือ 191 ก่อนเรื่องอื่น"
  };

  const QUIZ_TOXIC = {
    title: "เกมทดสอบ 20 ข้อ: ความสัมพันธ์นี้ปลอดภัยกับฉันหรือไม่",
    hint: "ตอบตามสิ่งที่เกิดขึ้นจริงในช่วง 6 เดือนที่ผ่านมา ยิ่งคะแนนสูง ยิ่งมีสัญญาณที่ควรปรึกษาผู้เชี่ยวชาญ คำตอบไม่ถูกบันทึกหรือส่งไปที่ใด",
    scale: ["ไม่เคย", "นาน ๆ ครั้ง", "บ่อย", "เกือบทุกครั้ง"],
    sections: [
      { key: "control", label: "การควบคุมและเสรีภาพ", items: [
        { t: "ฉันถูกตรวจโทรศัพท์ ติดตามตำแหน่ง หรือขอรหัสผ่านโดยไม่มีข้อตกลงร่วมกัน", r: false },
        { t: "ฉันถูกห้ามคบเพื่อน ทำงาน หรือไปไหนคนเดียว", r: false },
        { t: "การตัดสินใจเรื่องส่วนตัวของฉันต้องผ่านการอนุมัติของอีกฝ่าย", r: false },
        { t: "ฉันถูกขู่หรือถูกทำร้ายร่างกาย เช่น ผลัก ตบตี หรือกักขัง", r: false },
        { t: "ฉันต้องรายงานทุกความเคลื่อนไหวเพื่อไม่ให้เกิดเรื่อง", r: false }
      ]},
      { key: "words", label: "คำพูดและคุณค่าของฉัน", items: [
        { t: "ฉันถูกด่า ถูกทำให้อับอาย หรือถูกล้อเลียนต่อหน้าคนอื่นซ้ำ ๆ", r: false },
        { t: "ฉันถูกบอกว่าคิดมากเอง งี่เง่า หรือเป็นคนมีปัญหา เมื่อพยายามพูดถึงความรู้สึก", r: false },
        { t: "อีกฝ่ายขู่ว่าจะทำร้ายตัวเอง ทำร้ายฉัน หรือเปิดเผยเรื่องส่วนตัว ถ้าฉันไม่ทำตาม", r: false },
        { t: "ฉันเริ่มเชื่อคำวิจารณ์ของอีกฝ่ายมากกว่าความคิดของตัวเอง", r: false }
      ]},
      { key: "money", label: "เงินและทรัพย์สิน", items: [
        { t: "ฉันถูกควบคุมเงินที่หามาได้เอง หรือต้องขออนุญาตใช้จ่ายทุกครั้ง", r: false },
        { t: "ฉันถูกให้เซ็นสัญญาหรือเปิดหนี้โดยไม่เห็นรายละเอียด", r: false },
        { t: "ทรัพย์สินของฉันถูกยึด ย้าย หรือขายโดยไม่ได้รับความยินยอม", r: false },
        { t: "ฉันไม่มีเงินพอจะออกไปจากสถานการณ์นี้ถ้าต้องการ", r: false }
      ]},
      { key: "social", label: "สังคมและดิจิทัล", items: [
        { t: "ฉันถูกแชร์รูปหรือเรื่องส่วนตัวโดยไม่ได้รับอนุญาต", r: false },
        { t: "ฉันถูกกล่าวหาซ้ำ ๆ ว่าโกหกหรือนอกใจ โดยไม่มีหลักฐาน", r: false },
        { t: "ฉันถอยห่างจากเพื่อนและครอบครัวเพราะความสัมพันธ์นี้", r: false }
      ]},
      { key: "effect", label: "ผลต่อตัวฉัน", items: [
        { t: "ฉันระวังทุกคำพูดของตัวเองเมื่ออยู่กับอีกฝ่าย", r: false },
        { t: "ฉันนอนไม่หลับ ใจสั่น หรือเหนื่อยล้าโดยไม่รู้สาเหตุชัดเจน", r: false },
        { t: "ฉันรู้สึกว่าต้องเก็บเรื่องนี้เป็นความลับจากคนรอบข้าง", r: false },
        { t: "ฉันเคยมีความคิดว่าชีวิตนี้ไม่มีทางออก", r: false }
      ]}
    ],
    bands: [
      { min: 0,  max: 29,  name: "ยังไม่พบสัญญาณชัดเจน", tone: "good",
        text: "คำตอบส่วนใหญ่ไม่บ่งชี้รูปแบบที่ทำร้าย แต่ถ้ามีข้อใดที่ตอบว่าบ่อย ให้กลับมาทบทวนข้อนั้นโดยไม่ต้องรอให้คะแนนรวมสูง และคุยกับคนที่ไว้ใจได้" },
      { min: 30, max: 49,  name: "มีบางสัญญาณที่ควรจับตา", tone: "warn",
        text: "มีพฤติกรรมบางอย่างที่กัดกร่อนความปลอดภัยของคุณ ให้สังเกตว่ามันเกิดซ้ำและรุนแรงขึ้นหรือไม่ และเริ่มสร้างเครือข่ายช่วยเหลือก่อนสถานการณ์แย่ลง" },
      { min: 50, max: 69,  name: "เสี่ยงสูง ควรขอความช่วยเหลือ", tone: "alert",
        text: "รูปแบบที่ตอบชี้ว่ามีการควบคุมหรือทำร้ายซ้ำ ๆ ควรปรึกษาผู้เชี่ยวชาญ เช่น ศูนย์ช่วยเหลือสังคม 1300 หรือสายด่วนสุขภาพจิต 1323 และวางแผนความปลอดภัยเป็นลายลักษณ์อักษร" },
      { min: 70, max: 100, name: "เสี่ยงสูงมาก ควรวางแผนความปลอดภัยทันที", tone: "alert",
        text: "ให้ถือว่าความปลอดภัยคือเรื่องแรก เตรียมกระเป๋าฉุกเฉิน ที่หมายปลอดภัย และคนที่รับรู้สถานการณ์ แล้วโทร 1300 หรือ 191 หากกำลังตกอยู่ในอันตราย" }
    ],
    flags: [
      { si: 0, qi: 3, msg: "หากมีการถูกทำร้ายร่างกาย เช่น ถูกผลัก ตบตี หรือกักขัง นั่นไม่ใช่เรื่องที่ต้องอดทน ให้ติดต่อ 1300 หรือ 191 และไปยังที่ที่ปลอดภัยก่อน" },
      { si: 4, qi: 3, msg: "มีความคิดว่าชีวิตไม่มีทางออก ให้โทร 1323 หรือหาที่ปรึกษาทันที และบอกคนที่ไว้วางใจได้ว่าตอนนี้ต้องการความช่วยเหลือ" }
    ],
    showLow: false,
    foot: "แบบประเมินนี้ไม่ใช่การวินิจฉัยทางการแพทย์ และไม่ใช่หลักฐานทางกฎหมาย หากต้องการดำเนินการทางกฎหมายให้ปรึกษาทนายความและเก็บหลักฐานตามคำแนะนำในหัวข้อ 12.7"
  };

  const QUIZ_SOLO = {
    title: "เกมทดสอบสมดุลชีวิตคนโสด 20 ข้อ",
    hint: "ตอบตามความเป็นจริงในเดือนที่ผ่านมา 20 ข้อ ใช้เวลาประมาณ 5 นาที คำตอบไม่ถูกบันทึกหรือส่งไปที่ใด",
    scale: ["ไม่จริงเลย", "ค่อนข้างไม่จริง", "ค่อนข้างจริง", "จริงมาก"],
    sections: [
      { key: "body", label: "สุขภาพกาย", items: [
        { t: "ฉันนอนหลับอย่างน้อยเจ็ดชั่วโมงในคืนส่วนใหญ่", r: false },
        { t: "ฉันขยับร่างกายสะสมได้อย่างน้อย 150 นาทีต่อสัปดาห์", r: false },
        { t: "ฉันเลื่อนการตรวจสุขภาพประจำปีมาเกินหนึ่งปีแล้ว", r: true },
        { t: "ฉันกินผักผลไม้และดื่มน้ำได้เกือบทุกวัน", r: false }
      ]},
      { key: "money", label: "การเงิน", items: [
        { t: "ฉันรู้จำนวนหนี้ทั้งหมดของตัวเองและดอกเบี้ยที่ต้องจ่าย", r: false },
        { t: "ฉันมีเงินสำรองที่หยิบใช้ได้ทันทีอย่างน้อยสามเดือน", r: false },
        { t: "ฉันใช้บัตรเครดิตหรือเงินกู้เพื่อจ่ายค่าใช้จ่ายจำเป็นเป็นประจำ", r: true },
        { t: "ฉันแบ่งเงินเข้ากองออมหรือการลงทุนทุกเดือน", r: false }
      ]},
      { key: "time", label: "เวลาและกิจวัตร", items: [
        { t: "ฉันมีเวลาว่างในสัปดาห์ที่ไม่เกี่ยวกับงานอย่างน้อยครึ่งวัน", r: false },
        { t: "ฉันมีระบบจัดการงานบ้านที่ทำให้บ้านไม่รกจนกระทบใจ", r: false },
        { t: "ฉันตอบข้อความงานทุกครั้งแม้จะเป็นเวลากลางคืน", r: true },
        { t: "ฉันมีเวลาอยู่กับตัวเองโดยไม่ใช้จอทุกวัน", r: false }
      ]},
      { key: "people", label: "ผู้คนและความสัมพันธ์", items: [
        { t: "ฉันมีคนที่ปรึกษาเรื่องสำคัญได้อย่างน้อยสองคน", r: false },
        { t: "ฉันติดต่อเพื่อนหรือครอบครัวสม่ำเสมอ ไม่ใช่เฉพาะเมื่อต้องการความช่วยเหลือ", r: false },
        { t: "ฉันไม่กล้าปฏิเสธคำขอของคนอื่นเพราะกลัวเขาไม่พอใจ", r: true },
        { t: "มีคนที่รู้ว่าฉันกำลังเผชิญอะไรอยู่ตอนนี้", r: false }
      ]},
      { key: "meaning", label: "ความหมายและอนาคต", items: [
        { t: "ฉันรู้ว่าตัวเองกำลังทำอะไรและเพื่ออะไร", r: false },
        { t: "ฉันมีเป้าหมายที่เขียนไว้และมีก้าวเล็ก ๆ ที่ทำอยู่จริง", r: false },
        { t: "ฉันไม่เคยคิดถึงชีวิตตัวเองในอีกห้าปีข้างหน้าเลย", r: true },
        { t: "ฉันมีกิจกรรมที่ทำให้รู้สึกว่าตัวเองมีคุณค่า", r: false }
      ]}
    ],
    bands: [
      { min: 0,  max: 39,  name: "ต้องดูแลหลายด้าน", tone: "alert",
        text: "มีหลายด้านที่ต้องการการดูแลเร่งด่วน ให้เลือกด้านที่แย่ที่สุดเพียงด้านเดียว แล้วทำสัปดาห์ละหนึ่งครั้งเป็นเวลาหนึ่งเดือน อย่าพยายามแก้ทุกอย่างพร้อมกัน" },
      { min: 40, max: 59, name: "พื้นฐานยังไม่แน่น", tone: "warn",
        text: "เริ่มจากสองเรื่องที่มีผลต่อทุกด้าน คือการนอนและเงินสำรอง เมื่อสองเรื่องนี้ดีขึ้น ด้านอื่นจะตามมาได้ง่ายกว่าที่คิด" },
      { min: 60, max: 79, name: "ดีแต่ยังไม่สม่ำเสมอ", tone: "good",
        text: "หลายด้านอยู่ในเกณฑ์ดี แต่ยังทำได้ไม่สม่ำเสมอ ให้เลือกสองด้านมาทำให้เป็นกิจวัตรจริง แล้วทบทวนอีกครั้งในสามเดือน" },
      { min: 80, max: 100, name: "สมดุลดี", tone: "good",
        text: "ชีวิตโดยรวมสมดุลดีแล้ว ให้รักษาด้วยการทบทวนทุกสามเดือน และแบ่งเวลาไปกับเป้าหมายระยะยาวที่ยังไม่ได้เริ่ม" }
    ],
    flags: [
      { si: 1, qi: 1, when: "low", msg: "เงินสำรองยังไม่พอ ถ้ารายได้หายตอนนี้ คุณจะมีเวลาตั้งหลักน้อยมาก ให้เริ่มเก็บก่อนเพิ่มรายจ่ายใด ๆ และอ่านหัวข้อ 3.3" },
      { si: 3, qi: 2, when: "low", msg: "การปฏิเสธยังยากสำหรับคุณ ซึ่งมักนำไปสู่การรับภาระเกินตัว ให้ฝึกบทพูดในหัวข้อ 7.6 และเริ่มจากคำขอเล็ก ๆ" }
    ],
    showLow: true,
    lowHeading: "สามข้อที่ควรเริ่มก่อน",
    foot: "ผลนี้เป็นเครื่องมือชวนทบทวน ไม่ใช่การวินิจฉัย ถ้ารู้สึกไม่ไหวทางใจ ให้โทร 1323 หรือบอกคนที่ไว้ใจได้"
  };

  const QUIZ_SOCIAL = {
    title: "เกมทดสอบทักษะการเข้าสังคม 20 ข้อ",
    hint: "ตอบตามสิ่งที่คุณทำได้จริงในสถานการณ์ทั่วไป ยิ่งคะแนนสูง ยิ่งจัดการสถานการณ์ทางสังคมได้คล่อง คำตอบไม่ถูกบันทึกหรือส่งไปที่ใด",
    scale: ["ทำไม่ได้เลย", "ทำได้บางครั้ง", "ทำได้บ่อย", "ทำได้เกือบทุกครั้ง"],
    sections: [
      { key: "start", label: "การเริ่มบทสนทนา", items: [
        { t: "ฉันทักคนที่ยังไม่รู้จักก่อน เมื่ออยู่ในงานที่มีคนใหม่", r: false },
        { t: "ฉันเริ่มคุยด้วยคำถามปลายเปิด เช่น ถามเรื่องงานหรือความสนใจของเขา", r: false },
        { t: "ฉันแนะนำตัวเองและบอกชื่อเมื่อเข้าห้องหรือเข้าวงสนทนา", r: false },
        { t: "ฉันจำชื่อคนและใช้ชื่อนั้นในการคุยครั้งถัดไป", r: false }
      ]},
      { key: "listen", label: "การฟังและการตอบ", items: [
        { t: "ฉันฟังอีกฝ่ายพูดจนจบโดยไม่ขัดกลางประโยค", r: false },
        { t: "ฉันสรุปสิ่งที่ได้ยินก่อนจะตอบความคิดเห็นของตัวเอง", r: false },
        { t: "ฉันถามต่อจากคำตอบของอีกฝ่าย เพื่อให้บทสนทนาไปต่อ", r: false },
        { t: "ฉันปล่อยให้อีกฝ่ายเล่าเรื่องของเขาก่อน แล้วจึงเล่าเรื่องของตัวเอง", r: false }
      ]},
      { key: "bound", label: "ขอบเขตและการปฏิเสธ", items: [
        { t: "ฉันปฏิเสธคำขอที่ไม่ไหวได้ โดยไม่ต้องแก้ตัวยาว", r: false },
        { t: "ฉันบอกลาและกลับบ้านเมื่อถึงเวลาที่ตั้งใจไว้", r: false },
        { t: "ฉันไม่ตอบคำถามส่วนตัวที่ไม่สบายใจ และเปลี่ยนเรื่องได้", r: false },
        { t: "ฉันบอกคนอื่นได้ว่าตอนนี้ต้องการเวลาส่วนตัว", r: false }
      ]},
      { key: "read", label: "การอ่านสถานการณ์", items: [
        { t: "ฉันสังเกตสีหน้าและน้ำเสียงของอีกฝ่ายก่อนพูดต่อ", r: false },
        { t: "ฉันหลีกเลี่ยงเรื่องเงิน การเมือง และเรื่องส่วนตัวกับคนที่เพิ่งรู้จัก", r: false },
        { t: "ฉันหยุดเมื่อเห็นว่าอีกฝ่ายไม่สบายใจ แม้เรื่องนั้นจะยังไม่จบ", r: false },
        { t: "ฉันปรับวิธีพูดให้เหมาะกับงาน ญาติ และเพื่อน ในแต่ละบริบท", r: false }
      ]},
      { key: "keep", label: "การรักษาความสัมพันธ์", items: [
        { t: "ฉันตอบข้อความภายในเวลาที่เหมาะสม และแจ้งถ้าตอบช้า", r: false },
        { t: "ฉันจำเรื่องสำคัญของคนอื่นและถามต่อในครั้งถัดไป", r: false },
        { t: "ฉันขอบคุณเมื่อได้รับความช่วยเหลือ แม้เรื่องเล็ก", r: false },
        { t: "ฉันขอโทษเมื่อทำผิด และแก้ไขสิ่งที่ทำพลาด", r: false }
      ]}
    ],
    bands: [
      { min: 0,  max: 39,  name: "ควรฝึกอีกมาก", tone: "alert",
        text: "ทักษะสังคมเป็นเรื่องฝึกได้ ไม่ใช่บุคลิกติดตัว ให้เลือกหนึ่งสถานการณ์ที่เจอบ่อย เช่น การเริ่มคุยหรือการปฏิเสธ แล้วฝึกบทพูดซ้ำ ๆ ก่อนใช้จริง" },
      { min: 40, max: 59, name: "พอใช้ แต่ยังเกร็ง", tone: "warn",
        text: "ทำได้ในสถานการณ์ที่คุ้นเคย แต่อาจติดขัดเมื่อเจอคนใหม่หรือสถานการณ์กดดัน ให้เตรียมคำถามและบทปฏิเสธไว้ล่วงหน้าสามประโยค" },
      { min: 60, max: 79, name: "ดี จัดการได้คล่อง", tone: "good",
        text: "จัดการสถานการณ์ทางสังคมได้ดีแล้ว ให้เพิ่มความมั่นใจด้วยการฝึกในบริบทที่ยังไม่ถนัด เช่น งานที่มีผู้บริหารหรือญาติที่ไม่สนิท" },
      { min: 80, max: 100, name: "ดีมาก", tone: "good",
        text: "คุณวางตัวได้ดีทั้งการเริ่มคุย การฟัง และการรักษาขอบเขต ให้ระวังการรับภาระช่วยเหลือคนอื่นมากเกินไป และรักษาเวลาพักของตัวเองไว้" }
    ],
    flags: [
      { si: 2, qi: 0, when: "low", msg: "การปฏิเสธยังเป็นจุดที่ทำให้คุณรับภาระเกินตัว ให้ฝึกประโยคสั้น ๆ ในหัวข้อ 7.6 แล้วลองใช้กับคำขอเล็ก ๆ ก่อน" }
    ],
    showLow: true,
    lowHeading: "สี่ข้อที่ควรฝึกต่อ",
    foot: "ผลนี้เป็นเครื่องมือฝึกทักษะ ไม่ใช่การวัดคุณค่าของใคร และไม่ใช่การวินิจฉัยทางการแพทย์"
  };

  function initQuiz(root) {
    const cfgRaw = { toxic: QUIZ_TOXIC, ready: QUIZ_READY, solo: QUIZ_SOLO, social: QUIZ_SOCIAL }[root.getAttribute("data-quiz")];
    const tq = (o) => typeof o === "string" ? (I.q[o] || o) : Array.isArray(o) ? o.map(tq) : (o && typeof o === "object") ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, tq(v)])) : o;
    const cfg = lang === "en" ? tq(cfgRaw) : cfgRaw;
    const total = cfg.sections.reduce((a, s) => a + s.items.length, 0);

    root.innerHTML =
      '<div class="quiz">' +
        '<div class="quiz__head">' +
          "<div><h4>" + cfg.title + "</h4>" +
          '<p class="quiz__hint">' + cfg.hint + "</p></div>" +
          '<div class="quiz__meter"><span class="quiz__count">0/' + total + "</span></div>" +
        "</div>" +
        '<div class="quiz__body"></div>' +
        '<div class="quiz__actions">' +
          '<button type="button" class="quiz__btn quiz__submit">' + U("q_submit") + '</button>' +
          '<button type="button" class="quiz__btn quiz__btn--ghost quiz__reset">' + U("q_reset") + '</button>' +
          '<p class="quiz__warn" hidden>' + U("q_warn") + '</p>' +
        "</div>" +
        '<div class="quiz__result" hidden></div>' +
      "</div>";

    const body = root.querySelector(".quiz__body");
    const countEl = root.querySelector(".quiz__count");
    const warnEl = root.querySelector(".quiz__warn");
    const res = root.querySelector(".quiz__result");
    const answers = {};

    cfg.sections.forEach((sec, si) => {
      const block = document.createElement("fieldset");
      block.className = "quiz__sec";
      block.innerHTML = '<legend><span class="quiz__secnum">' + (si + 1) + "</span>" + sec.label + "</legend>";
      sec.items.forEach((it, qi) => {
        const row = document.createElement("div");
        row.className = "quiz__q";
        row.innerHTML = '<p class="quiz__qt">' + it.t + "</p>";
        const scale = document.createElement("div");
        scale.className = "quiz__scale";
        cfg.scale.forEach((label, vi) => {
          const id = "q" + si + "_" + qi + "_" + vi;
          const lab = document.createElement("label");
          lab.setAttribute("for", id);
          lab.innerHTML = '<input type="radio" id="' + id + '" name="q' + si + "_" + qi + '" value="' + (vi + 1) + '" /><span>' + label + "</span>";
          lab.querySelector("input").addEventListener("change", () => {
            answers[si + "." + qi] = vi + 1;
            scale.querySelectorAll("label").forEach((l) => l.classList.remove("is-picked"));
            lab.classList.add("is-picked");
            countEl.textContent = Object.keys(answers).length + "/" + total;
          });
          scale.appendChild(lab);
        });
        row.appendChild(scale);
        block.appendChild(row);
      });
      body.appendChild(block);
    });

    function clearResult() {
      res.hidden = true;
      res.innerHTML = "";
      warnEl.hidden = true;
    }

    root.querySelector(".quiz__reset").addEventListener("click", () => {
      Object.keys(answers).forEach((k) => delete answers[k]);
      countEl.textContent = "0/" + total;
      root.querySelectorAll("input[type=radio]").forEach((i) => (i.checked = false));
      root.querySelectorAll(".is-picked").forEach((l) => l.classList.remove("is-picked"));
      clearResult();
    });

    root.querySelector(".quiz__submit").addEventListener("click", () => {
      if (Object.keys(answers).length < total) {
        warnEl.hidden = false;
        return;
      }
      warnEl.hidden = true;

      let sum = 0, max = 0;
      const perSection = [];
      const rows = [];
      cfg.sections.forEach((sec, si) => {
        let s = 0, m = 0;
        sec.items.forEach((it, qi) => {
          const raw = answers[si + "." + qi];
          const v = it.r ? 5 - raw : raw;
          s += v - 1;
          m += 3;
          rows.push({ si: si, qi: qi, text: it.t, v: v });
        });
        perSection.push({ label: sec.label, pct: Math.round((s / m) * 100) });
        sum += s;
        max += m;
      });

      const pct = Math.max(0, Math.min(100, Math.round((sum / max) * 100)));
      const band = cfg.bands.find((b) => pct >= b.min && pct <= b.max) || cfg.bands[0];
      const flags = cfg.flags.filter((f) =>
        rows.some((r) => r.si === f.si && r.qi === f.qi && (f.when === "low" ? r.v <= 2 : r.v >= 3))
      );
      const picks = cfg.showLow
        ? rows.filter((r) => r.v <= 2).sort((a, b) => a.v - b.v).slice(0, 3)
        : rows.filter((r) => r.v >= 3).sort((a, b) => b.v - a.v).slice(0, 3);

      let todo;
      if (cfg.showLow) {
        todo = picks.length
          ? '<div class="quiz__todo"><h5>' + cfg.lowHeading + "</h5><ul>" + picks.map((r) => "<li>" + r.text + "</li>").join("") + "</ul></div>"
          : '<div class="quiz__todo"><h5>' + U("q_all3h") + '</h5><p>' + U("q_all3p") + '</p></div>';
      } else {
        todo = picks.length
          ? '<div class="quiz__todo"><h5>' + U("q_top") + '</h5><ul>' + picks.map((r) => "<li>" + r.text + "</li>").join("") + "</ul></div>"
          : '<div class="quiz__todo"><h5>' + U("q_none") + '</h5><p>' + U("q_nonep") + '</p></div>';
      }

      res.hidden = false;
      res.innerHTML =
        '<div class="quiz__score quiz__score--' + band.tone + '">' +
          '<div class="quiz__ring"><strong>' + pct + "</strong><span>" + U("q_of100") + "</span></div>" +
          "<div><h4>" + band.name + "</h4><p>" + band.text + "</p></div>" +
        "</div>" +
        '<div class="quiz__bars">' +
          perSection.map((p) =>
            '<div class="quiz__bar"><span class="quiz__barlabel">' + p.label + "</span>" +
            '<span class="quiz__track"><span class="quiz__fill" style="width:' + p.pct + '%"></span></span>' +
            '<span class="quiz__barval">' + p.pct + "%</span></div>"
          ).join("") +
        "</div>" +
        todo +
        flags.map((f) => '<div class="quiz__flag">⚠ ' + f.msg + "</div>").join("") +
        '<p class="quiz__foot">' + cfg.foot + "</p>";
      res.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  }

  /* ---------- url hash ---------- */
  function updateHash() {
    const c = chapters[state.ch];
    const id = "#/" + c.id + (c.tabs.length > 1 ? "/" + state.tab : "");
    if (location.hash !== id) history.replaceState(null, "", id);
  }

  function readHash() {
    const m = location.hash.match(/^#\/([a-z0-9]+)(?:\/(\d+))?/);
    if (!m) return false;
    const i = chapters.findIndex((c) => c.id === m[1]);
    if (i < 0) return false;
    state.ch = i;
    state.tab = m[2] ? parseInt(m[2], 10) || 0 : 0;
    return true;
  }

  /* ---------- scroll progress ---------- */
  function updateProgress() {
    const h = document.documentElement;
    const max = h.scrollHeight - window.innerHeight;
    const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
    progressBar.style.width = pct + "%";
  }

  /* ---------- events ---------- */
  searchEl.addEventListener("input", () => renderNav(searchEl.value));
  searchEl.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { searchEl.value = ""; renderNav(""); }
  });

  document.getElementById("printBtn").addEventListener("click", () => window.print());

  menuToggle.addEventListener("click", () => {
    const open = sidebar.classList.toggle("is-open");
    document.body.classList.toggle("nav-open", open);
    menuToggle.setAttribute("aria-expanded", open ? "true" : "false");
  });
  navClose.addEventListener("click", closeNav);
  scrim.addEventListener("click", closeNav);
  window.addEventListener("resize", () => {
    if (window.innerWidth > 1040) closeNav();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeNav();
    if (e.target.tagName === "INPUT") return;
    const c = chapters[state.ch];
    if (e.key === "ArrowRight" && state.tab < c.tabs.length - 1) {
      goSec(state.tab + 1);
    } else if (e.key === "ArrowLeft" && state.tab > 0) {
      goSec(state.tab - 1);
    }
  });

  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("hashchange", () => { if (readHash()) { render(); } });


  /* ---------- boot ---------- */
  (function setTocMeta() {
    const el = document.getElementById("tocMeta");
    if (!el) return;
    const numbered = chapters.filter((c) => c.num).length;
    const tabs = chapters.reduce((a, c) => a + c.tabs.length, 0);
    el.textContent = U("toc").replace("{c}", numbered).replace("{t}", tabs);
  })();
  /* ---------- static i18n ---------- */
  function applyStatic() {
    document.documentElement.lang = lang === "en" ? "en" : "th";
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      if (el.dataset.th == null) el.dataset.th = el.innerHTML;
      const v = I.ui[lang][el.getAttribute("data-i18n")];
      el.innerHTML = v == null || v === "" ? el.dataset.th : v;
    });
    searchEl.placeholder = U("ph");
    const lb = document.getElementById("langBtn");
    if (lb) { lb.textContent = lang === "en" ? "ไทย" : "EN"; lb.setAttribute("aria-label", lang === "en" ? "เปลี่ยนเป็นภาษาไทย" : "Switch to English"); }
  }
  const langBtn = document.getElementById("langBtn");
  if (langBtn) langBtn.addEventListener("click", () => {
    lang = lang === "en" ? "th" : "en";
    try { localStorage.setItem("lang", lang); } catch (e) {}
    const go = () => { localize(); applyStatic(); render(); if (state.tab > 0) scrollToSec(state.tab, false); };
    if (lang === "en") loadEN(go); else go();
  });

  /* ---------- save section as image ---------- */
  const H2C = "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";
  function loadH2C() {
    if (window.html2canvas) return Promise.resolve();
    return new Promise((ok, no) => {
      const s = document.createElement("script");
      s.src = H2C; s.onload = ok; s.onerror = () => no(new Error("load"));
      document.head.appendChild(s);
    });
  }
  const saveBtn = document.getElementById("saveImg");
  if (saveBtn) saveBtn.addEventListener("click", async () => {
    const sec = contentEl.querySelector('.sec[data-i="' + state.tab + '"]');
    if (!sec) return;
    const label = saveBtn.querySelector("span"), old = label.textContent;
    saveBtn.disabled = true; label.textContent = U("imgbusy");
    let wrap;
    try {
      await loadH2C();
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      const c = chapters[state.ch];
      wrap = document.createElement("div");
      wrap.className = "capture";
      wrap.innerHTML = '<p class="capture__brand">' + document.querySelector(".brand__title").textContent + " · " + document.querySelector(".brand__kicker").textContent + "</p>" +
        '<p class="capture__chap">' + escapeHtml(c.num ? U("chap") + " " + c.num + " · " + c.title : c.title) + '</p><div class="content"></div>' +
        '<p class="capture__foot">' + (lang === "en" ? "General information based on Thai law and practice. Not personal legal, financial or medical advice." : "ข้อมูลทั่วไปตามกฎหมายและหน่วยงานของประเทศไทย ไม่ใช่คำปรึกษาเฉพาะบุคคลด้านกฎหมาย การเงิน หรือสุขภาพ") + "</p>";
      const clone = sec.cloneNode(true);
      clone.querySelectorAll("details").forEach((d) => { d.open = true; });
      wrap.querySelector(".content").appendChild(clone);
      document.body.appendChild(wrap);
      const canvas = await window.html2canvas(wrap, { scale: Math.min(2, window.devicePixelRatio || 2), backgroundColor: "#FBF7F0", useCORS: true, windowWidth: 860 });
      const t = chapters[state.ch].tabs[state.tab].title;
      const m = t.match(/^(\d+(?:\.\d+)?)/);
      const name = "hnueng-rue-song-" + GKEY + "-" + (m ? m[1].replace(".", "-") : chapters[state.ch].id) + ".png";
      canvas.toBlob((blob) => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob); a.download = name;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }, "image/png");
    } catch (e) { alert(U("imgfail")); }
    finally { if (wrap) wrap.remove(); saveBtn.disabled = false; label.textContent = old; applyStatic(); }
  });

  function boot() {
    localize(); applyStatic(); readHash(); render();
    if (state.ch === 0) setTimeout(updateProgress, 60);
  }
  if (lang === "en") loadEN(boot); else boot();
})();
