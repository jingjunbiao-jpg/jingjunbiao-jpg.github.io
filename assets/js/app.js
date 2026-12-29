/* ==========================================================
   跃小灵每日资讯 · 交互脚本
   ----------------------------------------------------------
   · Hash 路由：#/issue/2026-12-29、#/article/<id>
   · 阅读记录：localStorage 保存，可单条删除 / 清空 / 撤销
   · 右侧内容速览：滚动联动高亮、点击定位
   ========================================================== */
(function () {
  'use strict';

  if (!window.YLZ_ARTICLES) return;

  /* ---------------- 数据准备 ---------------- */
  const ARTICLES = window.YLZ_ARTICLES;
  const CATEGORIES = window.YLZ_CATEGORIES;
  const ISSUE_META = window.YLZ_ISSUE_META || {};
  const CAT_ORDER = ['product', 'report', 'industry'];
  const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const HISTORY_KEY = 'ylz-daily-history-v1';
  const THEME_KEY = 'ylz-theme-v1';

  const ARTICLE_MAP = new Map(ARTICLES.map((a) => [a.id, a]));
  const ORDERED = ARTICLES.slice().sort((a, b) => b.date.localeCompare(a.date));
  const ISSUE_DATES = Array.from(new Set(ARTICLES.map((a) => a.date))).sort().reverse();

  function dateInfo(s) {
    const [y, m, d] = s.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return {
      y, m, d,
      wd: WEEKDAYS[dt.getDay()],
      mmdd: String(m).padStart(2, '0') + '.' + String(d).padStart(2, '0'),
      md: m + '月' + d + '日',
      cn: y + '年' + m + '月' + d + '日'
    };
  }

  const ISSUES = ISSUE_DATES.map((date, idx) => {
    const info = dateInfo(date);
    const meta = ISSUE_META[date] || {};
    return Object.assign({}, info, {
      date,
      no: ISSUE_DATES.length - idx,
      theme: meta.theme || '今日资讯速览',
      note: meta.note || '',
      keywords: meta.keywords || [],
      articles: ARTICLES.filter((a) => a.date === date)
    });
  });
  const ISSUE_MAP = new Map(ISSUES.map((it) => [it.date, it]));
  const LATEST_DATE = ISSUES[0].date;

  /* ---------------- 小工具 ---------------- */
  const $ = (id) => document.getElementById(id);
  const pad = (n, len) => String(n).padStart(len, '0');
  const esc = (str) => String(str == null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const smoothBehavior = () => (reducedMotion() ? 'auto' : 'smooth');
  const shortSource = (s) => String(s || '').split(/[；;]/)[0].trim();
  const weekdayOf = (s) => dateInfo(s).wd;

  function fmtPub(s) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return dateInfo(s).cn;
    if (/^\d{4}-\d{2}$/.test(s)) return s.slice(0, 4) + ' 年 ' + Number(s.slice(5, 7)) + ' 月';
    return s;
  }

  const ICONS = {
    clock: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.4V12l3.2 2"/>',
    doc: '<path d="M7 3.5h7l4 4v13H7z"/><path d="M14 3.5v4h4M9.6 12h5.6M9.6 15.4h4"/>',
    arrow: '<path d="M4.5 12h14M13 6.5l5.5 5.5-5.5 5.5"/>',
    arrowLeft: '<path d="M19.5 12h-14M11 6.5L5.5 12l5.5 5.5"/>',
    calendar: '<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
    spark: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2"/>',
    ext: '<path d="M8 16L16 8M9 8h7v7"/>',
    trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.9 12.5h9.2L17.5 7M10 10.5v6M14 10.5v6"/>',
    top: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    lock: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2.6"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>'
  };
  function icon(name) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (ICONS[name] || '') + '</svg>';
  }

  /* ---------------- 手绘插画库 ---------------- */
  const ART_HEAD = '<svg class="art" viewBox="0 0 220 160" aria-hidden="true" focusable="false"><g fill="none" stroke="#24312c" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">';
  const ART_TAIL = '</g></svg>';
  const wrapArt = (inner) => ART_HEAD + inner + ART_TAIL;

  const ARTS = {
    robot: () => wrapArt(`
      <ellipse cx="110" cy="147" rx="58" ry="8" fill="#24312c" opacity=".12" stroke="none"/>
      <circle cx="84" cy="134" r="12" fill="#fffaf0"/><circle cx="136" cy="134" r="12" fill="#fffaf0"/>
      <circle cx="84" cy="134" r="4" fill="#f0b23f" stroke-width="2.4"/><circle cx="136" cy="134" r="4" fill="#f0b23f" stroke-width="2.4"/>
      <rect x="66" y="82" width="88" height="50" rx="22" fill="#fffaf0"/>
      <path d="M110 102 c-8 -11 -25 -1 -16 13 l16 15 l16 -15 c9 -14 -8 -24 -16 -13z" fill="#f26b4a" stroke-width="2.6"/>
      <path d="M66 98 C48 102 38 114 36 128"/><path d="M154 98 C172 90 180 78 184 64"/>
      <circle cx="34" cy="132" r="6" fill="#f0b23f" stroke-width="2.6"/><circle cx="186" cy="58" r="6.5" fill="#f0b23f" stroke-width="2.6"/>
      <path d="M197 43 q7 8 4 18" stroke-width="2.4" opacity=".55"/>
      <rect x="50" y="46" width="10" height="20" rx="5" fill="#f0b23f" stroke-width="2.8"/>
      <rect x="160" y="46" width="10" height="20" rx="5" fill="#f0b23f" stroke-width="2.8"/>
      <rect x="60" y="24" width="100" height="62" rx="25" fill="#f26b4a"/>
      <rect x="72" y="35" width="76" height="40" rx="18" fill="#1f7f76" stroke-width="2.8"/>
      <circle cx="94" cy="54" r="5.4" fill="#fffaf0" stroke="none"/><circle cx="126" cy="54" r="5.4" fill="#fffaf0" stroke="none"/>
      <circle cx="95.6" cy="55.6" r="2" fill="#1f7f76" stroke="none"/><circle cx="127.6" cy="55.6" r="2" fill="#1f7f76" stroke="none"/>
      <path d="M102 64 q8 6 16 0" stroke="#fffaf0" stroke-width="2.6"/>
      <path d="M110 24 C109 14 112 9 116 5"/>
      <circle cx="118" cy="4" r="4" fill="#f0b23f" stroke-width="2.4"/>
      <path d="M178 22 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3z" fill="#fff6dc" stroke-width="2.2"/>
      <path d="M30 68 h12 M36 62 v12" stroke-width="2.4" opacity=".5"/>
      <path d="M24 34 q6 -6 12 0" stroke-width="2.4" opacity=".5"/>`),

    media: () => wrapArt(`
      <g transform="rotate(-7 70 86)">
        <rect x="28" y="42" width="74" height="92" rx="8" fill="#fffaf0"/>
        <path d="M42 62 h44 M42 76 h34 M42 90 h44 M42 104 h26" stroke-width="2.6" opacity=".5"/>
        <path d="M42 118 h20" stroke="#f26b4a" stroke-width="3"/>
      </g>
      <path d="M92 78 L154 46 Q166 41 166 54 V110 Q166 123 154 118 L92 92 Z" fill="#f0b23f"/>
      <rect x="70" y="76" width="24" height="24" rx="6" fill="#fffaf0"/>
      <path d="M80 100 q-5 16 5 27 l13 -5 q-6 -10 -2 -22" fill="#f26b4a"/>
      <path d="M180 58 q11 22 0 44"/><path d="M192 48 q18 34 0 68" stroke-width="2.8" opacity=".7"/>
      <path d="M44 22 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3z" fill="#fff6dc" stroke-width="2.2"/>
      <circle cx="200" cy="30" r="4" fill="#f26b4a" stroke-width="2.2"/>
      <path d="M176 130 q10 8 22 4" stroke-width="2.4" opacity=".5"/>
      <path d="M24 120 q8 -8 16 0" stroke-width="2.4" opacity=".5"/>`),

    founder: () => wrapArt(`
      <rect x="46" y="28" width="126" height="108" rx="14" fill="#fffaf0" transform="rotate(-2 109 82)"/>
      <circle cx="102" cy="72" r="21" fill="#ffd9c2"/>
      <path d="M82 66 C82 48 96 42 106 44 C120 46 124 56 122 68 C116 58 98 54 82 66 Z" fill="#24312c" stroke-width="2.4"/>
      <circle cx="94" cy="74" r="7" fill="#fffaf0" stroke-width="2.6"/><circle cx="112" cy="74" r="7" fill="#fffaf0" stroke-width="2.6"/>
      <path d="M101 74 h4 M87 73 l-6 -2 M119 73 l6 -2" stroke-width="2.4"/>
      <path d="M98 86 q5 4 10 0" stroke-width="2.4"/>
      <path d="M70 122 C74 104 86 96 102 96 C118 96 130 104 136 122 Z" fill="#cdebe3"/>
      <path d="M140 66 h16 M140 78 h12" stroke-width="2.6" opacity=".55"/>
      <circle cx="164" cy="118" r="14" fill="#f0b23f"/>
      <path d="M164 110 l2.6 5.6 l6 .8 l-4.4 4.2 l1.1 6 l-5.3 -3 l-5.3 3 l1.1 -6 l-4.4 -4.2 l6 -.8z" fill="#fffaf0" stroke-width="2"/>
      <path d="M28 40 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3z" fill="#fff6dc" stroke-width="2.2"/>
      <path d="M190 60 h12 M196 54 v12" stroke-width="2.4" opacity=".5"/>
      <path d="M30 132 q8 -8 16 0" stroke-width="2.4" opacity=".5"/>`),

    policy: () => wrapArt(`
      <path d="M64 20 H134 L164 50 V136 Q164 144 156 144 H64 Q56 144 56 136 V28 Q56 20 64 20Z" fill="#fffaf0"/>
      <path d="M134 20 V50 H164" fill="#ffe8b8"/>
      <path d="M76 68 H140 M76 82 H146 M76 96 H126 M76 110 H112" stroke-width="2.6" opacity=".5"/>
      <circle cx="140" cy="118" r="17" fill="#ffd9cc" stroke="#c4452a" stroke-width="2.8"/>
      <path d="M140 109 l2.6 5.6 l6 .8 l-4.4 4.2 l1.1 6 l-5.3 -3 l-5.3 3 l1.1 -6 l-4.4 -4.2 l6 -.8z" fill="#c4452a" stroke="none"/>
      <path d="M32 118 L46 84 L56 88 L42 122 L32 126 Z" fill="#f0b23f"/>
      <path d="M46 84 L50 74 L60 78 L56 88" fill="#f26b4a"/>
      <path d="M174 36 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3z" fill="#fff6dc" stroke-width="2.2"/>
      <path d="M176 92 h14 M183 85 v14" stroke-width="2.4" opacity=".5"/>`),

    city: () => wrapArt(`
      <path d="M22 134 H198" stroke-dasharray="2 10" stroke-width="2.6" opacity=".6"/>
      <circle cx="40" cy="42" r="14" fill="#ffe8b8"/>
      <path d="M40 20 v-6 M58 30 l5 -4 M64 44 h6" stroke-width="2.6"/>
      <rect x="34" y="86" width="34" height="48" rx="4" fill="#cdebe3"/>
      <rect x="74" y="62" width="38" height="72" rx="4" fill="#fffaf0"/>
      <rect x="118" y="80" width="34" height="54" rx="4" fill="#ffe8b8"/>
      <rect x="158" y="52" width="34" height="82" rx="4" fill="#ffd9cc"/>
      <path d="M44 96 h4 M54 96 h4 M44 110 h4 M54 110 h4 M44 124 h4 M54 124 h4" stroke-width="3" opacity=".6"/>
      <path d="M84 74 h6 M96 74 h6 M84 88 h6 M96 88 h6 M84 102 h6 M96 102 h6" stroke-width="3" opacity=".5"/>
      <path d="M128 92 h5 M138 92 h5 M128 106 h5 M138 106 h5" stroke-width="3" opacity=".5"/>
      <path d="M168 64 h5 M178 64 h5 M168 80 h5 M178 80 h5 M168 96 h5 M178 96 h5" stroke-width="3" opacity=".5"/>
      <path d="M175 52 V26"/><path d="M175 28 q12 -8 22 0 q-10 8 -22 0z" fill="#f26b4a"/>
      <path d="M100 34 q-10 0 -10 -8 q0 -8 8 -8 q4 -10 14 -6 q8 -6 14 0 q10 0 10 9 q0 7 -9 7 h-27z" fill="#fffaf0" stroke-width="2.6"/>`),

    chip: () => wrapArt(`
      <path d="M76 46 V30 M96 46 V30 M116 46 V30 M136 46 V30 M76 122 V138 M96 122 V138 M116 122 V138 M136 122 V138 M64 62 H48 M64 82 H48 M64 102 H48 M64 118 H48 M156 62 H172 M156 82 H172 M156 102 H172 M156 118 H172" stroke-width="3"/>
      <rect x="64" y="44" width="92" height="80" rx="18" fill="#fffaf0"/>
      <rect x="78" y="58" width="64" height="52" rx="14" fill="#cdebe3"/>
      <path d="M110 74 c-7 -10 -22 -1 -14 12 l14 14 l14 -14 c8 -13 -7 -22 -14 -12z" fill="#f26b4a" stroke-width="2.6"/>
      <path d="M110 44 V28"/><circle cx="110" cy="24" r="6" fill="#f0b23f" stroke-width="2.6"/>
      <path d="M28 66 q18 -26 44 -34" stroke-dasharray="2 9" stroke-width="2.6" opacity=".55"/>
      <path d="M190 100 q-12 24 -36 32" stroke-dasharray="2 9" stroke-width="2.6" opacity=".55"/>
      <path d="M178 40 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3z" fill="#fff6dc" stroke-width="2.2"/>
      <path d="M34 112 h12 M40 106 v12" stroke-width="2.4" opacity=".5"/>`),

    growth: () => wrapArt(`
      <path d="M30 132 H192" stroke-dasharray="2 9" stroke-width="2.6" opacity=".55"/>
      <rect x="42" y="98" width="24" height="34" rx="5" fill="#ffd9cc"/>
      <rect x="74" y="80" width="24" height="52" rx="5" fill="#ffe8b8"/>
      <rect x="106" y="62" width="24" height="70" rx="5" fill="#cdebe3"/>
      <rect x="138" y="44" width="24" height="88" rx="5" fill="#f0b23f"/>
      <path d="M40 76 C74 66 112 44 168 26" stroke-width="3.6"/>
      <path d="M150 22 L170 25 L162 44" stroke-width="3.6"/>
      <circle cx="184" cy="112" r="14" fill="#fffaf0"/><circle cx="184" cy="112" r="8" stroke-width="2.4" opacity=".55"/>
      <circle cx="162" cy="128" r="8" fill="#ffe8b8" stroke-width="2.6"/>
      <path d="M30 34 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3z" fill="#fff6dc" stroke-width="2.2"/>
      <path d="M96 24 q8 10 0 20" stroke-width="2.4" opacity=".5"/>`),

    umbrella: () => wrapArt(`
      <path d="M34 44 l-3 9 M52 24 l-3 9 M178 34 l3 9 M194 58 l3 9 M26 82 l-2 7 M196 96 l2 7" stroke="#5b9bd5" stroke-width="3"/>
      <path d="M110 84 V128 q0 12 -12 12 q-10 0 -10 -10"/>
      <path d="M38 86 C46 40 82 22 110 22 C138 22 174 40 182 86 Q164 95 146 86 Q128 95 110 86 Q92 95 74 86 Q56 95 38 86Z" fill="#ffe8b8"/>
      <path d="M110 22 q-22 26 -26 64 M110 22 q22 26 26 64 M110 22 V86" stroke-width="2.4" opacity=".55"/>
      <path d="M110 108 c-5 -7 -16 -1 -10 9 l10 10 l10 -10 c6 -10 -5 -16 -10 -9z" fill="#f26b4a" stroke-width="2.4"/>
      <path d="M70 146 q20 -6 40 0 t40 0" stroke-width="2.4" opacity=".5"/>`),

    coin: () => wrapArt(`
      <ellipse cx="82" cy="128" rx="42" ry="11" fill="#ffe8b8"/>
      <path d="M40 114 v14 M124 114 v14"/>
      <ellipse cx="82" cy="114" rx="42" ry="11" fill="#fffaf0"/>
      <path d="M40 100 v14 M124 100 v14"/>
      <ellipse cx="82" cy="100" rx="42" ry="11" fill="#ffe8b8"/>
      <circle cx="146" cy="70" r="38" fill="#f0b23f"/>
      <circle cx="146" cy="70" r="30" stroke-width="2.6" opacity=".55"/>
      <path d="M146 50 l6 12 l13 2 l-9.5 9 l2.3 13 l-11.8 -6.4 l-11.8 6.4 l2.3 -13 l-9.5 -9 l13 -2z" fill="#fffaf0" stroke-width="2.6"/>
      <circle cx="190" cy="120" r="14" fill="#fffaf0"/>
      <path d="M184 120 h12 M190 114 v12" stroke-width="2.6"/>
      <path d="M28 74 C42 54 58 46 76 44" stroke-width="3.4"/><path d="M62 38 L78 44 L66 56" stroke-width="3.4"/>
      <path d="M36 34 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3z" fill="#fff6dc" stroke-width="2.2"/>`),

    shield: () => wrapArt(`
      <path d="M110 18 L170 38 V80 C170 114 144 136 110 146 C76 136 50 114 50 80 V38 Z" fill="#cdebe3"/>
      <path d="M110 33 L156 48 V80 C156 106 136 123 110 132 C84 123 64 106 64 80 V48 Z" stroke-width="2.2" opacity=".5" stroke-dasharray="2 7"/>
      <path d="M74 84 H90 L98 64 L112 104 L121 82 H148" stroke-width="4"/>
      <path d="M176 42 q10 12 0 24 M192 34 q18 20 0 40" stroke-width="2.8" opacity=".6"/>
      <path d="M28 48 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3z" fill="#fff6dc" stroke-width="2.2"/>
      <circle cx="34" cy="112" r="4" fill="#f26b4a" stroke-width="2.2"/>`),

    home: () => wrapArt(`
      <rect x="142" y="42" width="16" height="28" rx="3" fill="#ffd9cc"/>
      <path d="M152 34 c-5 -6 -13 0 -8 8 l8 8 l8 -8 c5 -8 -3 -14 -8 -8z" fill="#f26b4a" stroke-width="2.2"/>
      <path d="M38 86 L108 32 L178 86" stroke-width="3.6"/>
      <rect x="56" y="86" width="104" height="58" rx="6" fill="#fffaf0"/>
      <path d="M96 144 V112 Q96 104 108 104 Q120 104 120 112 V144" fill="#ffe8b8"/>
      <circle cx="114" cy="126" r="2.6" fill="#24312c" stroke="none"/>
      <rect x="66" y="98" width="22" height="22" rx="5" fill="#cdebe3"/>
      <path d="M77 106 c-3 -4 -9 0 -6 5 l6 6 l6 -6 c3 -5 -3 -9 -6 -5z" fill="#f26b4a" stroke-width="2"/>
      <rect x="130" y="98" width="22" height="22" rx="5" fill="#cdebe3"/>
      <path d="M136 109 h10 M141 104 v10" stroke-width="2.4"/>
      <path d="M86 76 q22 -18 44 0 M94 68 q14 -10 28 0" stroke-width="2.6" opacity=".55"/>
      <path d="M190 144 V116 M190 128 q-14 -10 -18 -2 q10 8 18 2 M190 120 q12 -12 18 -4 q-8 10 -18 4"/>
      <path d="M26 146 H194" stroke-dasharray="2 10" stroke-width="2.6" opacity=".55"/>
      <path d="M30 44 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3z" fill="#fff6dc" stroke-width="2.2"/>`),

    handshake: () => wrapArt(`
      <rect x="112" y="62" width="70" height="70" rx="14" fill="#cdebe3"/>
      <rect x="36" y="42" width="70" height="70" rx="14" fill="#ffd9cc"/>
      <circle cx="106" cy="77" r="14" fill="#ffd9cc"/>
      <path d="M110 22 c-7 -9 -20 -1 -13 11 l13 13 l13 -13 c7 -12 -6 -20 -13 -11z" fill="#f26b4a" stroke-width="2.6"/>
      <path d="M180 146 h12 M186 140 v12 M28 126 q8 -8 16 0" stroke-width="2.4" opacity=".55"/>
      <path d="M176 30 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3z" fill="#fff6dc" stroke-width="2.2"/>`),

    lock: () => wrapArt(`
      <path d="M76 72 V54 Q76 26 110 26 Q144 26 144 54 V72" stroke-width="5"/>
      <rect x="58" y="70" width="104" height="76" rx="18" fill="#ffe8b8"/>
      <path d="M110 96 c-8 -11 -25 -1 -16 13 l16 16 l16 -16 c9 -14 -8 -24 -16 -13z" fill="#f26b4a" stroke-width="2.6"/>
      <circle cx="110" cy="108" r="52" stroke-dasharray="2 10" stroke-width="2.4" opacity=".45"/>
      <path d="M34 60 h12 M40 54 v12 M174 100 h12 M180 94 v12" stroke-width="2.6" opacity=".55"/>
      <path d="M168 36 l4 9 l9 4 l-9 4 l-4 9 l-4 -9 l-9 -4 l9 -4z" fill="#fff6dc" stroke-width="2.2"/>
      <circle cx="40" cy="116" r="4" fill="#f0b23f" stroke-width="2.2"/>`),

    chart: () => wrapArt(`
      <rect x="36" y="26" width="148" height="106" rx="12" fill="#fffaf0"/>
      <path d="M58 48 V112 H166" stroke-width="2.6" opacity=".55"/>
      <path d="M58 84 H166 M58 66 H166" stroke-dasharray="2 9" stroke-width="2.2" opacity=".35"/>
      <path d="M62 100 L88 86 L110 94 L134 68 L160 56" stroke-width="3.6"/>
      <circle cx="62" cy="100" r="5" fill="#ffe8b8" stroke-width="2.6"/><circle cx="88" cy="86" r="5" fill="#ffe8b8" stroke-width="2.6"/>
      <circle cx="110" cy="94" r="5" fill="#ffe8b8" stroke-width="2.6"/><circle cx="134" cy="68" r="5" fill="#f26b4a" stroke-width="2.6"/>
      <circle cx="160" cy="56" r="5" fill="#f26b4a" stroke-width="2.6"/>
      <path d="M150 52 L162 56 L156 68" stroke-width="3"/>
      <rect x="92" y="16" width="36" height="18" rx="6" fill="#cdebe3"/>
      <circle cx="178" cy="120" r="14" fill="#ffe8b8"/><path d="M188 130 L200 142" stroke-width="4"/>
      <path d="M26 34 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3z" fill="#fff6dc" stroke-width="2.2"/>`)
  };
  const art = (name) => (ARTS[name] ? ARTS[name]() : '');

  /* ---------------- 阅读记录（localStorage） ---------------- */
  let history = [];
  let storageOK = true;
  try {
    localStorage.setItem('__ylz_probe', '1');
    localStorage.removeItem('__ylz_probe');
  } catch (e) { storageOK = false; }

  function sanitizeHistory(arr) {
    if (!Array.isArray(arr)) return [];
    const seen = new Set();
    return arr
      .filter((e) => e && typeof e.id === 'string' && ARTICLE_MAP.has(e.id) && typeof e.at === 'number' && !seen.has(e.id) && seen.add(e.id))
      .sort((a, b) => b.at - a.at)
      .slice(0, 60);
  }
  function loadHistory() {
    if (!storageOK) return sanitizeHistory(history);
    try { return sanitizeHistory(JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]')); }
    catch (e) { return sanitizeHistory(history); }
  }
  function persistHistory() {
    history = sanitizeHistory(history);
    if (!storageOK) return;
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history)); }
    catch (e) { storageOK = false; }
  }
  function historyIds() { return new Set(history.map((e) => e.id)); }
  function recordRead(id) {
    if (!ARTICLE_MAP.has(id)) return;
    history = loadHistory().filter((e) => e.id !== id);
    history.unshift({ id, at: Date.now() });
    persistHistory();
    updateHistoryBadge();
  }

  /* ---------------- 状态 ---------------- */
  const state = {
    view: 'issue',
    date: LATEST_DATE,
    filter: 'all',
    articleId: null,
    activeId: null
  };
  const els = {
    hero: $('hero'), feed: $('feed'), rail: $('rail'),
    overview: $('overview'), ovList: $('ovList'), ovCount: $('ovCount'), ovSub: $('ovSub'),
    ovBackdrop: $('ovBackdrop'), fab: $('fabOverview'), fabCount: $('fabCount'),
    historyDrawer: $('historyDrawer'), drawerBackdrop: $('drawerBackdrop'),
    historyList: $('historyList'), historySummary: $('historySummary'),
    clearBtn: $('clearHistoryBtn'), navCount: $('navHistoryCount'),
    toast: $('toast'), toastMsg: $('toastMsg'), toastAction: $('toastAction'),
    themeToggle: $('themeToggle'), themeToggleLabel: $('themeToggleLabel'), metaTheme: $('metaTheme')
  };
  let lastFocus = null;

  /* ---------------- 风格切换：手绘风 / 科技风 ---------------- */
  function currentTheme() {
    return document.documentElement.getAttribute('data-theme') === 'tech' ? 'tech' : 'hand';
  }
  function syncThemeUI() {
    const tech = currentTheme() === 'tech';
    const nextLabel = tech ? '手绘风' : '科技风';
    if (els.themeToggle) {
      els.themeToggle.setAttribute('aria-label', '切换到' + nextLabel + '（当前：' + (tech ? '科技风' : '手绘风') + '）');
      els.themeToggle.setAttribute('title', '切换到' + nextLabel);
    }
    if (els.themeToggleLabel) els.themeToggleLabel.textContent = nextLabel;
    if (els.metaTheme) els.metaTheme.setAttribute('content', tech ? '#eef3fb' : '#f6efe0');
  }
  function applyThemeClass(theme) {
    if (theme === 'tech') document.documentElement.setAttribute('data-theme', 'tech');
    else document.documentElement.removeAttribute('data-theme');
  }
  function applyTheme(theme) {
    applyThemeClass(theme);
    try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* 隐私模式下仅本次生效 */ }
    syncThemeUI();
  }
  function toggleTheme(btn) {
    const next = currentTheme() === 'tech' ? 'hand' : 'tech';
    const run = () => applyTheme(next);
    if (!document.startViewTransition || reducedMotion()) { run(); return; }
    /* 圆形扩散：从按钮位置向外揭开新主题 */
    const r = btn && btn.getBoundingClientRect ? btn.getBoundingClientRect() : null;
    const x = r ? r.left + r.width / 2 : window.innerWidth - 48;
    const y = r ? r.top + r.height / 2 : 32;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    try {
      const vt = document.startViewTransition(run);
      vt.ready.then(() => {
        document.documentElement.animate(
          { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)'] },
          { duration: 560, easing: 'cubic-bezier(.22,.8,.24,1)', pseudoElement: '::view-transition-new(root)' }
        );
      }).catch(() => {});
    } catch (e) { run(); }
  }

  /* ---------------- 渲染：Hero ---------------- */
  function renderHero() {
    const issue = ISSUE_MAP.get(state.date) || ISSUES[0];
    history = loadHistory();
    const ids = historyIds();
    const n = issue.articles.length;
    const done = issue.articles.filter((a) => ids.has(a.id)).length;
    const mins = issue.articles.reduce((s, a) => s + a.readTime, 0);
    $('heroVol').textContent = 'VOL.' + pad(issue.no, 3);
    $('heroTheme').textContent = '本期主题：' + issue.theme;
    $('heroMeta').innerHTML =
      '<span>' + esc(issue.cn + ' · ' + issue.wd) + '</span>' +
      '<span>本期 ' + n + ' 条资讯</span>' +
      '<span>约 ' + mins + ' 分钟读完</span>';
    $('heroKeywords').innerHTML = '<b>本期关键词</b>' + issue.keywords.map((k) => '<span>' + esc(k) + '</span>').join('');
    $('heroNote').textContent = issue.note || '';
    $('heroCount').textContent = n;
    $('heroRead').textContent = done + '/' + n;
  }

  /* ---------------- 渲染：左栏 ---------------- */
  function renderRail(activeDate) {
    const totals = { product: 0, report: 0, industry: 0 };
    ARTICLES.forEach((a) => { totals[a.category] += 1; });
    els.rail.innerHTML = `
      <div class="rail-block">
        <h3 class="rail-title"><span>往期速览</span><i>ARCHIVE</i></h3>
        <nav class="issue-list" aria-label="按日期浏览往期">
          ${ISSUES.map((it, i) => `
            <a class="issue-btn${it.date === activeDate ? ' active' : ''}" href="#/issue/${it.date}"${it.date === activeDate ? ' aria-current="page"' : ''}>
              <span class="issue-dot" aria-hidden="true"></span>
              <span class="issue-main">
                <strong class="issue-mmdd">${it.mmdd}</strong>
                <span class="issue-sub">${it.wd} · ${it.articles.length} 条</span>
              </span>
              ${i === 0 ? '<em class="issue-today">最新</em>' : ''}
            </a>`).join('')}
        </nav>
      </div>
      <div class="rail-block rail-legend">
        <h3 class="rail-title"><span>栏目地图</span><i>BEATS</i></h3>
        <ul>
          ${CAT_ORDER.map((k) => `<li><i class="legend-dot dot-${k}" aria-hidden="true"></i><span>${CATEGORIES[k].name}</span><b>${totals[k]}</b></li>`).join('')}
        </ul>
      </div>
      <div class="rail-note">
        <span class="tape-mini" aria-hidden="true"></span>
        <strong>关于本站</strong>
        <p>每日 08:00 更新，聚焦跃小灵与银发科技。资讯据公开报道整理，阅读记录只保存在本机。</p>
      </div>`;
  }

  /* ---------------- 渲染：首页信息流 ---------------- */
  function storyAttrs(a, withId) {
    const read = historyIds().has(a.id);
    return 'story ' + 'cat-' + a.category + (read ? ' is-read' : '');
  }
  function sourceShort(a) { return esc(shortSource(a.source)); }

  function renderShowcase(a, isLead) {
    return `
      <article class="story story-showcase cat-${a.category}${historyIds().has(a.id) ? ' is-read' : ''}" id="story-${a.id}" data-id="${a.id}">
        <span class="story-tape" aria-hidden="true"></span>
        <a class="story-hit" href="#/article/${a.id}" aria-label="阅读全文：${esc(a.title)}"></a>
        <div class="showcase-art art-bg-${a.bg}">
          ${art(a.art)}
          <span class="cat-tag cat-${a.category}">${CATEGORIES[a.category].name}</span>
          <span class="read-stamp">已读</span>
        </div>
        <div class="showcase-body">
          <p class="story-kicker"><span>${isLead ? '本期头条' : '产品发布'}</span><i>·</i><span>${esc(fmtPub(a.publishedAt))}</span></p>
          <h3 class="story-title">${esc(a.title)}</h3>
          <p class="story-dek">${esc(a.dek)}</p>
          <div class="story-foot">
            <span class="foot-meta">${icon('clock')}约 ${a.readTime} 分钟</span>
            <span class="foot-meta">${icon('doc')}${sourceShort(a)}</span>
            <span class="read-more">阅读全文 ${icon('arrow')}</span>
          </div>
        </div>
      </article>`;
  }

  function renderGridCard(a, isRelated) {
    return `
      <article class="story story-grid-card cat-${a.category}${historyIds().has(a.id) ? ' is-read' : ''}"${isRelated ? '' : ` id="story-${a.id}" data-id="${a.id}"`}>
        <a class="story-hit" href="#/article/${a.id}" aria-label="阅读全文：${esc(a.title)}"></a>
        <div class="grid-cover art-bg-${a.bg}">
          ${art(a.art)}
          <span class="cat-tag cat-${a.category}">${CATEGORIES[a.category].name}</span>
          <span class="read-stamp">已读</span>
        </div>
        <div class="grid-body">
          <h3 class="story-title">${esc(a.title)}</h3>
          <p class="story-dek">${esc(a.dek)}</p>
          <div class="story-foot">
            <span class="foot-meta">${icon('clock')}约 ${a.readTime} 分钟</span>
            <span class="read-more">阅读全文 ${icon('arrow')}</span>
          </div>
        </div>
      </article>`;
  }

  function renderBrief(a, idx) {
    return `
      <article class="story story-brief cat-${a.category}${historyIds().has(a.id) ? ' is-read' : ''}" id="story-${a.id}" data-id="${a.id}">
        <a class="story-hit" href="#/article/${a.id}" aria-label="阅读全文：${esc(a.title)}"></a>
        <span class="brief-num" aria-hidden="true">${pad(idx, 2)}</span>
        <div class="brief-main">
          <p class="brief-kicker"><i class="cat-dot" aria-hidden="true"></i>${CATEGORIES[a.category].name}<span class="brief-sep">/</span><span class="brief-pub">${esc(fmtPub(a.publishedAt))}</span><span class="brief-read">· ${a.readTime} 分钟</span></p>
          <h3 class="story-title">${esc(a.title)}</h3>
          <p class="brief-dek">${esc(a.dek)}</p>
          <div class="story-foot">
            <span class="foot-meta">${icon('doc')}${sourceShort(a)}</span>
            <span class="read-more">阅读全文 ${icon('arrow')}</span>
          </div>
        </div>
        <div class="brief-art art-bg-${a.bg}">
          ${art(a.art)}
          <span class="read-stamp">已读</span>
        </div>
      </article>`;
  }

  function renderIssueView() {
    history = loadHistory();
    const issue = ISSUE_MAP.get(state.date) || ISSUES[0];
    const all = issue.articles;
    if (state.filter !== 'all' && !all.some((a) => a.category === state.filter)) state.filter = 'all';
    const visible = state.filter === 'all' ? all : all.filter((a) => a.category === state.filter);
    const ids = historyIds();
    const done = all.filter((a) => ids.has(a.id)).length;
    const pct = all.length ? Math.round((done / all.length) * 100) : 0;

    const counts = { all: all.length };
    CAT_ORDER.forEach((k) => { counts[k] = all.filter((a) => a.category === k).length; });
    const chips = [['all', '全部']].concat(
      CAT_ORDER.filter((k) => counts[k] > 0).map((k) => [k, CATEGORIES[k].name])
    ).map(([k, label]) =>
      `<button type="button" class="chip${state.filter === k ? ' active' : ''}" data-action="filter" data-cat="${k}" aria-pressed="${state.filter === k}">${label} <i>${counts[k]}</i></button>`
    ).join('');

    let sections = '';
    CAT_ORDER.forEach((cat, idx) => {
      const items = visible.filter((a) => a.category === cat);
      if (!items.length) return;
      const c = CATEGORIES[cat];
      let content = '';
      if (cat === 'product') content = items.map((a, i) => renderShowcase(a, i === 0)).join('');
      else if (cat === 'report') content = `<div class="story-grid">${items.map((a) => renderGridCard(a, false)).join('')}</div>`;
      else content = `<div class="brief-list">${items.map((a, i) => renderBrief(a, i + 1)).join('')}</div>`;
      sections += `
        <section class="sec sec-${cat}" aria-labelledby="sec-${cat}">
          <header class="sec-head">
            <span class="sec-no" aria-hidden="true">${pad(idx + 1, 2)}</span>
            <h3 class="sec-title" id="sec-${cat}">${c.name}</h3>
            <span class="sec-en">${c.en}</span>
            <span class="sec-rule" aria-hidden="true"></span>
            <span class="sec-count">${items.length} 条</span>
          </header>
          ${content}
        </section>`;
    });

    if (!sections) {
      sections = '<p class="feed-empty">这个栏目今天还没有新资讯，换个栏目看看吧。</p>';
    }

    return `
      <div class="feed-inner issue-view" data-view="issue">
        <header class="issue-head" id="feedTop">
          <p class="issue-eyebrow">
            <span class="issue-date-big">${issue.mmdd}</span>
            <span>${issue.cn} · ${issue.wd} · 第 ${pad(issue.no, 3)} 期</span>
          </p>
          <h2 class="issue-theme">${esc(issue.theme)}</h2>
          <div class="issue-tools">
            <div class="filter-row" role="group" aria-label="按栏目筛选">${chips}</div>
            <div class="read-progress" aria-label="本期阅读进度">
              <span>已读 <b id="readDone">${done}</b>/<span id="readTotal">${all.length}</span></span>
              <i class="progress-track" aria-hidden="true"><i class="progress-fill" id="readBar" style="width:${pct}%"></i></i>
            </div>
          </div>
        </header>
        ${sections}
        <footer class="issue-end">
          <svg class="end-doodle" viewBox="0 0 180 24" aria-hidden="true"><path d="M6 12 q12 -10 24 0 t24 0 t24 0 t24 0 t24 0 t24 0" fill="none" stroke="#f26b4a" stroke-width="3" stroke-linecap="round" opacity=".7"/></svg>
          <p>本期完 · 明天 08:00 再见</p>
          <button class="btn-sketch" type="button" data-action="top">回到顶部 ${icon('top')}</button>
        </footer>
      </div>`;
  }

  /* ---------------- 渲染：文章详情 ---------------- */
  function renderBlock(b) {
    switch (b.t) {
      case 'p': return `<p>${esc(b.x)}</p>`;
      case 'h': return `<h2>${esc(b.x)}</h2>`;
      case 'list': return `<ul class="body-list">${b.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
      case 'quote': return `<blockquote><p>${esc(b.x)}</p>${b.by ? `<cite>—— ${esc(b.by)}</cite>` : ''}</blockquote>`;
      case 'stats': return `<div class="stat-row">${b.items.map((s) => `<div class="stat-card"><strong>${esc(s.v)}</strong><span>${esc(s.l)}</span></div>`).join('')}</div>`;
      default: return '';
    }
  }

  function pickRelated(a) {
    const others = ORDERED.filter((x) => x.id !== a.id);
    const sameIssue = others.filter((x) => x.date === a.date);
    const sameCat = others.filter((x) => x.category === a.category);
    const pool = [];
    const push = (x) => { if (x && !pool.some((p) => p.id === x.id)) pool.push(x); };
    sameIssue.filter((x) => x.category === a.category).forEach(push);
    sameCat.forEach(push);
    sameIssue.forEach(push);
    others.forEach(push);
    return pool.slice(0, 2);
  }

  function renderArticleView() {
    history = loadHistory();
    const a = ARTICLE_MAP.get(state.articleId);
    if (!a) return '';
    const issue = ISSUE_MAP.get(a.date);
    const c = CATEGORIES[a.category];
    const idx = ORDERED.findIndex((x) => x.id === a.id);
    const prev = idx > 0 ? ORDERED[idx - 1] : null;
    const next = idx < ORDERED.length - 1 ? ORDERED[idx + 1] : null;
    const related = pickRelated(a);

    const pager = `
      <nav class="article-pager" aria-label="上一篇与下一篇">
        ${prev ? `<a class="pager-card pager-prev" href="#/article/${prev.id}"><span class="pager-label">← 更新一篇</span><strong>${esc(prev.title)}</strong></a>` : '<span class="pager-card pager-prev is-empty" aria-hidden="true"></span>'}
        ${next ? `<a class="pager-card pager-next" href="#/article/${next.id}"><span class="pager-label">更早一篇 →</span><strong>${esc(next.title)}</strong></a>` : '<span class="pager-card pager-next is-empty" aria-hidden="true"></span>'}
      </nav>`;

    const relatedHtml = related.length ? `
      <section class="related" aria-label="相关阅读">
        <h2 class="related-title">继续读读 <span>RELATED</span></h2>
        <div class="related-grid">${related.map((x) => renderGridCard(x, true)).join('')}</div>
      </section>` : '';

    return `
      <div class="feed-inner article-view" data-view="article">
        <a class="back-link" href="#/issue/${issue.date}">${icon('arrowLeft')} 返回 ${issue.md} 资讯</a>
        <article class="article-sheet cat-${a.category}" id="articleSheet">
          <header class="article-head">
            <div class="article-tags">
              <span class="cat-tag cat-${a.category}">${c.name}</span>
              ${a.featured ? '<span class="head-flag">本期头条</span>' : ''}
              <span class="head-flag" style="background:#fffaf0;border-style:solid;border-width:1.6px;transform:rotate(-1.5deg)">${esc(issue.md)} · 第 ${pad(issue.no, 3)} 期</span>
            </div>
            <h1 class="article-title">${esc(a.title)}</h1>
            <p class="article-dek">${esc(a.dek)}</p>
            <div class="article-meta">
              <span>${icon('calendar')}收录于 ${esc(dateInfo(a.date).cn)}</span>
              <span>${icon('doc')}来源：${esc(a.source)}</span>
              <span>${icon('clock')}原文 ${esc(fmtPub(a.publishedAt))} · 约 ${a.readTime} 分钟</span>
            </div>
          </header>
          <div class="article-hero art-bg-${a.bg}">
            ${art(a.art)}
            <span class="hero-stamp" aria-hidden="true">${c.en}</span>
          </div>
          <section class="key-box" aria-label="核心速览">
            <h2>${icon('spark')}核心速览 <span>KEY POINTS</span></h2>
            <ul>${a.keyPoints.map((k) => `<li>${esc(k)}</li>`).join('')}</ul>
          </section>
          <div class="article-body">
            ${a.body.map(renderBlock).join('')}
          </div>
          <div class="article-sources">
            <h3>${icon('link')}来源与延伸</h3>
            <ul>
              ${a.sources.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.name)}${icon('ext')}</a></li>`).join('')}
            </ul>
            <p class="source-note">以上内容据公开报道整理，部分表述经编辑加工，事实以原始来源为准。</p>
          </div>
          <div class="article-tags">
            ${a.tags.map((t) => `<span class="hash-tag"># ${esc(t)}</span>`).join('')}
          </div>
        </article>
        ${pager}
        ${relatedHtml}
      </div>`;
  }

  /* ---------------- 渲染：右侧内容速览 ---------------- */
  function renderOverview() {
    history = loadHistory();
    let list, sub, activeId;
    if (state.view === 'article') {
      const a = ARTICLE_MAP.get(state.articleId);
      const issue = ISSUE_MAP.get(a.date);
      list = issue.articles;
      activeId = a.id;
      sub = issue.md + ' · 共 ' + list.length + ' 条 · 每条 ≤100 字';
    } else {
      const issue = ISSUE_MAP.get(state.date);
      list = state.filter === 'all' ? issue.articles : issue.articles.filter((a) => a.category === state.filter);
      activeId = (state.activeId && list.some((x) => x.id === state.activeId)) ? state.activeId : (list[0] ? list[0].id : null);
      sub = issue.md + ' · 共 ' + list.length + ' 条 · 每条 ≤100 字';
    }
    els.ovCount.textContent = list.length;
    els.ovSub.textContent = sub;
    els.fabCount.textContent = list.length;

    if (!list.length) {
      els.ovList.innerHTML = '<p class="ov-empty">这个栏目今天还没有资讯。</p>';
      state.activeId = null;
      return;
    }
    const ids = historyIds();
    els.ovList.innerHTML = list.map((a, i) => {
      const read = ids.has(a.id);
      return `
        <button class="ov-item cat-${a.category}${read ? ' is-read' : ''}${a.id === activeId ? ' active' : ''}" type="button" data-action="goto-ov" data-id="${a.id}" aria-label="定位到资讯：${esc(a.title)}">
          <span class="ov-num" aria-hidden="true">${pad(i + 1, 2)}</span>
          <span class="ov-main">
            <span class="ov-meta"><i class="ov-dot" aria-hidden="true"></i>${CATEGORIES[a.category].name}<em class="ov-read">已读</em></span>
            <strong class="ov-title">${esc(a.title)}</strong>
            <span class="ov-sum">${esc(a.summary)}</span>
          </span>
        </button>`;
    }).join('');
    setActive(activeId, true);
  }

  function setActive(id, scrollList) {
    if (!id) return;
    state.activeId = id;
    let activeEl = null;
    els.ovList.querySelectorAll('.ov-item').forEach((el) => {
      const on = el.dataset.id === id;
      el.classList.toggle('active', on);
      if (on) activeEl = el;
    });
    if (!activeEl || !scrollList) return;
    const showSidebar = window.matchMedia('(min-width: 961px)').matches || els.overview.classList.contains('open');
    if (!showSidebar) return;
    const lr = els.ovList.getBoundingClientRect();
    if (!lr.height) return;
    const r = activeEl.getBoundingClientRect();
    if (r.top < lr.top + 6) els.ovList.scrollTop -= (lr.top + 6 - r.top);
    else if (r.bottom > lr.bottom - 6) els.ovList.scrollTop += (r.bottom - lr.bottom + 6);
  }

  /* ---------------- 阅读状态同步 ---------------- */
  function syncReadMarks() {
    history = loadHistory();
    const ids = historyIds();
    document.querySelectorAll('#feed .story[data-id]').forEach((el) => {
      el.classList.toggle('is-read', ids.has(el.dataset.id));
    });
    els.ovList.querySelectorAll('.ov-item').forEach((el) => {
      el.classList.toggle('is-read', ids.has(el.dataset.id));
    });
    if (state.view === 'issue') {
      const issue = ISSUE_MAP.get(state.date);
      const total = issue.articles.length;
      const done = issue.articles.filter((a) => ids.has(a.id)).length;
      const readDone = $('readDone'), readTotal = $('readTotal'), readBar = $('readBar');
      if (readDone) readDone.textContent = done;
      if (readTotal) readTotal.textContent = total;
      if (readBar) readBar.style.width = (total ? Math.round((done / total) * 100) : 0) + '%';
      const heroRead = $('heroRead');
      if (heroRead) heroRead.textContent = done + '/' + total;
    }
    updateHistoryBadge();
  }
  function updateHistoryBadge() {
    if (els.navCount) els.navCount.textContent = history.length;
  }

  /* ---------------- 主渲染 ---------------- */
  function renderFeed() {
    els.feed.innerHTML = state.view === 'article' ? renderArticleView() : renderIssueView();
  }

  function scrollSpy() {
    if (state.view !== 'issue') return;
    if (spyLockId) return;
    const stories = Array.from(els.feed.querySelectorAll('.story[data-id]'));
    if (!stories.length) return;
    const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
    if (atBottom) { setActive(stories[stories.length - 1].dataset.id, true); return; }
    let cur = stories[0].dataset.id;
    for (const s of stories) {
      if (s.getBoundingClientRect().top <= SPY_LINE) cur = s.dataset.id;
      else break;
    }
    if (cur !== state.activeId) setActive(cur, true);
  }

  /* 点击速览项定位后短暂锁定联动，避免滚动到位或触底时高亮被滚动监听改回去 */
  let spyLockId = null;
  let spyLockTimer = 0;
  function lockSpy(id, ms) {
    spyLockId = id;
    window.clearTimeout(spyLockTimer);
    spyLockTimer = window.setTimeout(() => { spyLockId = null; }, ms || 1300);
  }
  function unlockSpy() {
    window.clearTimeout(spyLockTimer);
    spyLockId = null;
  }
  const SPY_LINE = 186;

  /* ---------------- 路由 ---------------- */
  function parseHash() {
    const h = (location.hash || '').replace(/^#\/?/, '');
    if (h.indexOf('article/') === 0) {
      const id = decodeURIComponent(h.slice(8));
      if (ARTICLE_MAP.has(id)) return { view: 'article', id };
    }
    if (h.indexOf('issue/') === 0) {
      const date = decodeURIComponent(h.slice(6));
      if (ISSUE_MAP.has(date)) return { view: 'issue', date };
    }
    return null;
  }

  function handleRoute(fromHash) {
    const r = parseHash();
    closeAllOverlays();
    if (r && r.view === 'article') {
      const a = ARTICLE_MAP.get(r.id);
      recordRead(a.id);
      if (state.date !== a.date) { state.date = a.date; state.filter = 'all'; }
      state.view = 'article';
      state.articleId = a.id;
      state.activeId = a.id;
      els.hero.hidden = true;
      document.title = a.title + ' · 跃小灵每日资讯';
      renderRail(a.date);
      renderFeed();
      renderOverview();
      syncReadMarks();
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    const date = r && r.view === 'issue' ? r.date : LATEST_DATE;
    unlockSpy();
    if (state.date !== date) { state.filter = 'all'; state.activeId = null; }
    state.view = 'issue';
    state.date = date;
    state.articleId = null;
    const issue = ISSUE_MAP.get(date);
    els.hero.hidden = false;
    document.title = issue.md + ' · ' + issue.theme + ' · 跃小灵每日资讯';
    renderHero();
    renderRail(date);
    const list = state.filter === 'all' ? issue.articles : issue.articles.filter((a) => a.category === state.filter);
    state.activeId = list.length ? list[0].id : null;
    renderFeed();
    renderOverview();
    syncReadMarks();
    if (fromHash) window.scrollTo({ top: 0, behavior: 'auto' });
    else scrollSpy();
  }

  function goLatest(e) {
    if (e) e.preventDefault();
    closeAllOverlays();
    const target = '#/issue/' + LATEST_DATE;
    if (location.hash === target) {
      if (state.view !== 'issue' || state.date !== LATEST_DATE || state.filter !== 'all') {
        state.filter = 'all';
        handleRoute(false);
      }
      window.scrollTo({ top: 0, behavior: smoothBehavior() });
      return;
    }
    if (location.hash && location.hash !== '#' && location.hash !== '#/') {
      location.hash = target;
      return;
    }
    state.filter = 'all';
    handleRoute(false);
    window.scrollTo({ top: 0, behavior: smoothBehavior() });
  }

  function setFilter(cat) {
    if (state.view !== 'issue' || state.filter === cat) return;
    unlockSpy();
    state.filter = cat;
    state.activeId = null;
    renderFeed();
    renderOverview();
    const first = els.feed.querySelector('.story[data-id]');
    if (first) setActive(first.dataset.id, false);
    window.requestAnimationFrame(scrollSpy);
  }

  function goToOverviewItem(id) {
    const a = ARTICLE_MAP.get(id);
    if (!a) return;
    closeOverviewDrawer();
    if (state.view === 'article') {
      if (state.articleId === id) window.scrollTo({ top: 0, behavior: smoothBehavior() });
      else location.hash = '#/article/' + id;
      return;
    }
    if (a.date !== state.date) { location.hash = '#/issue/' + a.date; return; }
    if (state.filter !== 'all' && a.category !== state.filter) {
      state.filter = 'all';
      state.activeId = id;
      renderFeed();
      renderOverview();
    }
    const el = document.getElementById('story-' + id);
    if (!el) return;
    setActive(id, true);
    lockSpy(id);
    el.scrollIntoView({ behavior: smoothBehavior(), block: 'start' });
    el.classList.remove('flash');
    void el.offsetWidth;
    el.classList.add('flash');
    window.setTimeout(() => el.classList.remove('flash'), 1300);
  }

  /* ---------------- 内容速览抽屉（移动端） ---------------- */
  function overviewIsDrawer() { return window.matchMedia('(max-width: 960px)').matches; }
  function openOverviewDrawer() {
    if (!overviewIsDrawer()) return;
    closeHistory();
    els.overview.classList.add('open');
    els.ovBackdrop.classList.add('show');
    document.body.classList.add('drawer-open');
  }
  function closeOverviewDrawer() {
    els.overview.classList.remove('open');
    els.ovBackdrop.classList.remove('show');
    if (!els.historyDrawer.classList.contains('open')) document.body.classList.remove('drawer-open');
  }
  function focusOverview() {
    if (overviewIsDrawer()) { openOverviewDrawer(); return; }
    const paper = els.overview.querySelector('.overview-paper');
    if (paper) {
      paper.classList.remove('pulse');
      void paper.offsetWidth;
      paper.classList.add('pulse');
      window.setTimeout(() => paper.classList.remove('pulse'), 900);
    }
    const active = els.ovList.querySelector('.ov-item.active') || els.ovList.querySelector('.ov-item');
    if (active) active.focus({ preventScroll: true });
  }

  /* ---------------- 阅读记录抽屉 ---------------- */
  let pendingUndo = null;
  let toastTimer = null;
  let clearArmTimer = null;

  function showToast(msg, undoFn) {
    window.clearTimeout(toastTimer);
    pendingUndo = typeof undoFn === 'function' ? undoFn : null;
    els.toastMsg.textContent = msg;
    els.toastAction.hidden = !pendingUndo;
    els.toast.classList.add('show');
    toastTimer = window.setTimeout(() => { els.toast.classList.remove('show'); pendingUndo = null; }, 5600);
  }
  function hideToast() {
    window.clearTimeout(toastTimer);
    els.toast.classList.remove('show');
    pendingUndo = null;
  }

  function openHistory() {
    closeOverviewDrawer();
    renderHistory();
    lastFocus = document.activeElement;
    els.historyDrawer.classList.add('open');
    els.historyDrawer.setAttribute('aria-hidden', 'false');
    els.drawerBackdrop.classList.add('show');
    document.body.classList.add('drawer-open');
    window.setTimeout(() => {
      const closeBtn = els.historyDrawer.querySelector('.icon-btn');
      if (closeBtn) closeBtn.focus({ preventScroll: true });
    }, 80);
  }
  function closeHistory() {
    if (!els.historyDrawer.classList.contains('open')) return;
    els.historyDrawer.classList.remove('open');
    els.historyDrawer.setAttribute('aria-hidden', 'true');
    els.drawerBackdrop.classList.remove('show');
    if (!els.overview.classList.contains('open')) document.body.classList.remove('drawer-open');
    if (lastFocus && typeof lastFocus.focus === 'function' && document.contains(lastFocus)) {
      lastFocus.focus({ preventScroll: true });
    }
    lastFocus = null;
  }
  function closeAllOverlays() {
    els.historyDrawer.classList.remove('open');
    els.historyDrawer.setAttribute('aria-hidden', 'true');
    els.drawerBackdrop.classList.remove('show');
    els.overview.classList.remove('open');
    els.ovBackdrop.classList.remove('show');
    document.body.classList.remove('drawer-open');
  }

  function dayKey(dt) {
    return dt.getFullYear() + '-' + pad(dt.getMonth() + 1, 2) + '-' + pad(dt.getDate(), 2);
  }

  const EMPTY_SVG = `
    <svg viewBox="0 0 120 120" fill="none" stroke="#24312c" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <ellipse cx="60" cy="102" rx="34" ry="6" fill="#24312c" opacity=".08" stroke="none"/>
      <path d="M28 50 h64 l-6 44 q-1 6 -8 6 h-36 q-7 0 -8 -6 z" fill="#ffe8b8"/>
      <path d="M28 50 l10 -20 h44 l10 20" fill="#fffaf0"/>
      <path d="M50 50 q10 12 20 0"/>
      <circle cx="46" cy="70" r="3" fill="#24312c" stroke="none"/>
      <circle cx="74" cy="70" r="3" fill="#24312c" stroke="none"/>
      <path d="M54 82 q6 4 12 0"/>
      <path d="M16 32 l5 -8 M102 36 l8 -6" stroke-dasharray="2 8" opacity=".5"/>
      <path d="M92 20 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3z" fill="#fff6dc" stroke-width="2.2"/>
    </svg>`;

  function histTime(dt) { return pad(dt.getHours(), 2) + ':' + pad(dt.getMinutes(), 2); }

  function renderHistory() {
    history = loadHistory();
    updateHistoryBadge();
    const list = history;
    els.historySummary.textContent = '共 ' + list.length + ' 篇';
    const armed = els.clearBtn.dataset.armed === '1';
    els.clearBtn.disabled = list.length === 0;
    els.clearBtn.textContent = armed ? '再点一次，确认清空' : '清空全部';
    els.clearBtn.classList.toggle('arming', armed);

    if (!list.length) {
      els.historyList.innerHTML = `
        <div class="hist-empty">
          ${EMPTY_SVG}
          <strong>还没有阅读记录</strong>
          <p>点开任意一篇资讯，这里就会替你记住。<br>记录只保存在当前浏览器，随时可以删除。</p>
        </div>`;
      return;
    }

    const now = new Date();
    const todayK = dayKey(now);
    const yest = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    const yestK = dayKey(yest);
    const groups = [];
    const map = new Map();
    list.forEach((e) => {
      const dt = new Date(e.at);
      const k = dayKey(dt);
      if (!map.has(k)) {
        const md = (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
        const label = k === todayK ? '今天' : (k === yestK ? '昨天' : md);
        const g = { key: k, label, md, items: [] };
        map.set(k, g);
        groups.push(g);
      }
      map.get(k).items.push(e);
    });

    els.historyList.innerHTML = groups.map((g) => `
      <div class="hist-group">
        <p class="hist-date">${g.label}${(g.label === '今天' || g.label === '昨天') ? `<span>${g.md}</span>` : ''}</p>
        ${g.items.map((e) => {
          const a = ARTICLE_MAP.get(e.id);
          const dt = new Date(e.at);
          return `
            <div class="hist-row-wrap cat-${a.category}">
              <a class="hist-row" href="#/article/${a.id}">
                <span class="hist-thumb art-bg-${a.bg}">${art(a.art)}</span>
                <span class="hist-info">
                  <span class="hist-cat"><i aria-hidden="true"></i>${CATEGORIES[a.category].name}</span>
                  <strong>${esc(a.title)}</strong>
                  <span class="hist-time">${histTime(dt)} 阅读</span>
                </span>
              </a>
              <button class="hist-del" type="button" data-action="del-history" data-id="${a.id}" aria-label="删除《${esc(a.title)}》的阅读记录" title="删除这条记录">${icon('trash')}</button>
            </div>`;
        }).join('')}
      </div>`).join('');
  }

  function disarmClear() {
    window.clearTimeout(clearArmTimer);
    els.clearBtn.dataset.armed = '';
    els.clearBtn.classList.remove('arming');
    els.clearBtn.textContent = '清空全部';
  }

  function onClearClick() {
    history = loadHistory();
    if (!history.length) return;
    if (els.clearBtn.dataset.armed !== '1') {
      els.clearBtn.dataset.armed = '1';
      els.clearBtn.classList.add('arming');
      els.clearBtn.textContent = '再点一次，确认清空';
      window.clearTimeout(clearArmTimer);
      clearArmTimer = window.setTimeout(disarmClear, 3400);
      return;
    }
    disarmClear();
    const backup = history.slice();
    history = [];
    persistHistory();
    renderHistory();
    syncReadMarks();
    showToast('已清空 ' + backup.length + ' 条阅读记录', () => {
      history = loadHistory();
      backup.forEach((e) => { if (!history.some((x) => x.id === e.id)) history.push(e); });
      persistHistory();
      renderHistory();
      syncReadMarks();
      showToast('已恢复 ' + backup.length + ' 条阅读记录');
    });
  }

  function deleteHistoryItem(id) {
    history = loadHistory();
    const idx = history.findIndex((e) => e.id === id);
    if (idx < 0) return;
    const removed = history.splice(idx, 1)[0];
    persistHistory();
    renderHistory();
    syncReadMarks();
    const nextFocus = els.historyList.querySelector('.hist-del') || els.clearBtn;
    if (nextFocus && typeof nextFocus.focus === 'function') nextFocus.focus({ preventScroll: true });
    showToast('已删除 1 条阅读记录', () => {
      history = loadHistory();
      if (!history.some((e) => e.id === removed.id)) {
        history.push(removed);
        persistHistory();
        renderHistory();
        syncReadMarks();
        showToast('已恢复阅读记录');
      }
    });
  }

  /* ---------------- 全局事件 ---------------- */
  document.addEventListener('click', (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;

    /* 点击历史记录条目：先关抽屉（若链接指向当前文章，hash 不变） */
    if (target.closest('.hist-row')) {
      closeHistory();
      return;
    }

    const el = target.closest('[data-action]');
    if (!el) return;
    const act = el.dataset.action;
    switch (act) {
      case 'go-latest':
        goLatest(e);
        break;
      case 'open-history':
        e.preventDefault();
        openHistory();
        break;
      case 'close-history':
        closeHistory();
        break;
      case 'clear-history':
        onClearClick();
        break;
      case 'del-history':
        e.preventDefault();
        e.stopPropagation();
        deleteHistoryItem(el.dataset.id);
        break;
      case 'toast-action':
        if (pendingUndo) { const fn = pendingUndo; hideToast(); fn(); }
        break;
      case 'open-overview':
        openOverviewDrawer();
        break;
      case 'toggle-theme':
        toggleTheme(el);
        break;
      case 'close-overview':
        closeOverviewDrawer();
        break;
      case 'focus-overview':
        e.preventDefault();
        focusOverview();
        break;
      case 'filter':
        setFilter(el.dataset.cat);
        break;
      case 'goto-ov':
        goToOverviewItem(el.dataset.id);
        break;
      case 'top':
        window.scrollTo({ top: 0, behavior: smoothBehavior() });
        break;
      default:
        break;
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (els.historyDrawer.classList.contains('open')) closeHistory();
      else if (els.overview.classList.contains('open')) closeOverviewDrawer();
    }
  });

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => { ticking = false; scrollSpy(); });
  }, { passive: true });

  /* 用户主动滚动/按键时立即交还控制权，不必等锁定计时结束 */
  ['wheel', 'touchstart', 'keydown'].forEach((evt) => {
    window.addEventListener(evt, () => { if (spyLockId) unlockSpy(); }, { passive: true });
  });

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (!overviewIsDrawer()) closeOverviewDrawer();
      if (state.view === 'issue') scrollSpy();
    }, 150);
  });

  window.addEventListener('hashchange', () => handleRoute(true));

  window.addEventListener('storage', (e) => {
    if (e.key === THEME_KEY) {
      applyThemeClass(e.newValue === 'tech' ? 'tech' : 'hand');
      syncThemeUI();
      return;
    }
    if (e.key !== HISTORY_KEY) return;
    history = loadHistory();
    updateHistoryBadge();
    syncReadMarks();
    if (els.historyDrawer.classList.contains('open')) renderHistory();
    if (els.overview.classList.contains('open')) setActive(state.activeId, true);
  });

  /* ---------------- 启动 ---------------- */
  history = loadHistory();
  syncThemeUI();
  updateHistoryBadge();
  handleRoute(false);
  if (!location.hash) window.scrollTo(0, 0);
})();
