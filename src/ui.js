/* UI primitives: icons, formatting and small HTML helpers. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const fmt = {
    b: (v, d = 1) => (v < 0 ? '−$' : '$') + Math.abs(v).toFixed(d) + 'B',
    bs: (v, d = 1) => (v >= 0 ? '+$' : '−$') + Math.abs(v).toFixed(d) + 'B',
    m: v => (v < 0 ? '−$' : '$') + Math.round(Math.abs(v)).toLocaleString('en-US') + 'M',
    ms: v => (v >= 0 ? '+$' : '−$') + Math.round(Math.abs(v)).toLocaleString('en-US') + 'M',
    pct: (v, d = 1) => (v * 100).toFixed(d) + '%',
    pcts: (v, d = 1) => (v >= 0 ? '+' : '−') + Math.abs(v * 100).toFixed(d) + '%',
    x: (v, d = 2) => v.toFixed(d) + 'x',
    num: (v, d = 0) => Number(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }),
    bps: v => (v >= 0 ? '+' : '−') + Math.abs(Math.round(v * 10000)) + 'bps',
    cls: v => v >= 0 ? 'pos' : 'neg'
  };

  const ICON_PATHS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 3 4.2 6 4.2 9s-1.4 6-4.2 9c-2.8-3-4.2-6-4.2-9S9.2 6 12 3Z"/>',
    future: '<path d="M3 17l5-5 4 3 5-7 4 4"/><path d="M15 12h6V6"/><path d="M3 21h18"/>',
    bolt: '<path d="M13 2 4.5 13.5H11L9.8 22 19.5 9.5H13L13 2Z"/>',
    sliders: '<path d="M4 6h10M18 6h2M4 12h3M11 12h9M4 18h7M15 18h5"/><circle cx="16" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="13" cy="18" r="2"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 16 9 5 9-5"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
    diamond: '<path d="M12 2.5 21 9l-9 12.5L3 9l9-6.5Z"/><path d="M3 9h18M8.2 9 12 21.5 15.8 9 12 2.5 8.2 9Z"/>',
    check: '<path d="M4 12.5 9.2 18 20 6.5"/>',
    checkSquare: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="m8 12.2 2.6 2.8L16.4 9"/>',
    file: '<path d="M6 3h8l4 4v14H6V3Z"/><path d="M14 3v5h4M9 12h6M9 16h6"/>',
    arrowRight: '<path d="M4 12h16M14 6l6 6-6 6"/>',
    arrowUpRight: '<path d="M7 17 17 7M8 7h9v9"/>',
    chevronRight: '<path d="m9 5 7 7-7 7"/>',
    chevronDown: '<path d="m5 9 7 7 7-7"/>',
    shield: '<path d="M12 2.5 20 6v6c0 4.5-3.2 7.7-8 9.5-4.8-1.8-8-5-8-9.5V6l8-3.5Z"/><path d="m8.5 12 2.4 2.4 4.6-4.8"/>',
    alert: '<path d="M12 3 2.8 20h18.4L12 3Z"/><path d="M12 9v5M12 17.2v.3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14-4.5L3 9M3 4v5h5M4 13a8 8 0 0 0 14 4.5L21 15M21 20v-5h-5"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    lock: '<rect x="5" y="10" width="14" height="10" rx="2.5"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    play: '<path d="m8 5 11 7-11 7V5Z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    pin: '<path d="M12 21s7-6.1 7-12a7 7 0 1 0-14 0c0 5.9 7 12 7 12Z"/><circle cx="12" cy="9" r="2.5"/>',
    factory: '<path d="M3 21V10l5 3V9l5 3V8l5 3v10H3Z"/><path d="M7 17h2M12 17h2M17 17h1M6 8V4h3v4"/>',
    truck: '<path d="M3 6h11v10H3V6ZM14 9h4l3 3v4h-7V9Z"/><circle cx="7" cy="18" r="2"/><circle cx="17.5" cy="18" r="2"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M2.8 20c.4-3.5 2.8-5.5 6.2-5.5s5.8 2 6.2 5.5"/><path d="M16 5.2a3 3 0 0 1 0 5.6M17.4 14.8c2.1.6 3.5 2.2 3.8 5.2"/>',
    dollar: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5c-.6-1-1.8-1.5-3.5-1.5-2 0-3.2 1-3.2 2.4 0 3.4 6.8 1.5 6.8 4.8 0 1.5-1.4 2.6-3.6 2.6-1.8 0-3.2-.6-4-1.8M12 5.5v13"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
    scale: '<path d="M12 3v18M7 21h10M4 7h16M6 7l-3 7h6L6 7ZM18 7l-3 7h6l-3-7Z"/>',
    cpu: '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4"/>',
    flask: '<path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3"/><path d="M7.5 15h9"/>',
    pulse: '<path d="M3 12h4l2.2-6 4.3 12 2.4-6H21"/>',
    external: '<path d="M14 4h6v6M20 4 10 14M18 14v5H5V6h5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.3"/>',
    building: '<path d="M4 21V5h10v16M14 9h6v12M4 21h16M7 9h4M7 13h4M7 17h4M17 13h1M17 17h1"/>'
  };
  function icon(name, size = 18, cls = '') {
    const p = ICON_PATHS[name] || ICON_PATHS.info;
    return `<svg class="icon ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  }

  function pill(text, tone = 'neutral', extra = '') {
    return `<span class="pill pill-${tone} ${extra}">${text}</span>`;
  }
  function deltaChip(v, formatter, invert = false) {
    const good = invert ? v <= 0 : v >= 0;
    return `<span class="delta ${good ? 'pos' : 'neg'}">${formatter(v)}</span>`;
  }
  function stat(label, value, sub = '', tone = '') {
    return `<div class="mini-stat ${tone}"><div class="mini-stat-label">${label}</div><div class="mini-stat-value">${value}</div>${sub ? `<div class="mini-stat-sub">${sub}</div>` : ''}</div>`;
  }
  function bar(pct, color = 'var(--mint)', cls = '') {
    return `<div class="bar ${cls}"><span style="width:${Math.max(0, Math.min(100, pct)).toFixed(1)}%;background:${color}"></span></div>`;
  }

  window.UI = { esc, fmt, icon, pill, deltaChip, stat, bar };
})();
