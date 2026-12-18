(function () {
  'use strict';

  const E = window.SubnetEngine;

  // =========================================================================
  // CONSTANTS & PRESETS
  // =========================================================================
  const IPV4_PRESETS = [
    { label: 'Class C LAN', value: '192.168.10.42/24' },
    { label: 'Class A Private', value: '10.0.0.1/8' },
    { label: 'Class B Private', value: '172.16.20.5/16' },
    { label: 'Small Office /26', value: '192.168.1.65/26' },
    { label: 'P2P /31', value: '198.51.100.0/31' },
    { label: 'Host /32', value: '203.0.113.10/32' },
    { label: 'CGNAT', value: '100.64.0.1/10' },
    { label: 'Link-Local', value: '169.254.12.34/16' },
    { label: 'Loopback', value: '127.0.0.1/8' },
    { label: 'Multicast', value: '224.0.0.1/4' },
  ];

  const IPV6_PRESETS = [
    { label: 'Standard LAN /64', value: '2001:db8:85a3::8a2e:370:7334/64' },
    { label: 'Docs /32', value: '2001:db8::/32' },
    { label: 'Enterprise /48', value: 'fd00:1234:abcd::1/48' },
    { label: 'Home /56', value: '2606:2800:220:100::1/56' },
    { label: 'Link-Local', value: 'fe80::1/64' },
    { label: 'P2P /127', value: '2001:db8::2/127' },
    { label: 'Loopback', value: '::1/128' },
    { label: 'Multicast', value: 'ff02::1/16' },
  ];

  const IPV6_CHEAT_PREFIXES = [
    { p: 32, note: 'Typical ISP / RIR allocation' },
    { p: 40, note: 'Large organization block' },
    { p: 48, note: 'Enterprise / campus site' },
    { p: 52, note: 'Medium branch allocation' },
    { p: 56, note: 'Small office / residential block' },
    { p: 60, note: '16 × /64 subnets' },
    { p: 64, note: 'Standard LAN (SLAAC required)' },
    { p: 80, note: 'Custom / non-SLAAC segment' },
    { p: 96, note: 'IPv4-mapped / NAT64 prefix' },
    { p: 112, note: '65,536 addresses' },
    { p: 120, note: '256 addresses' },
    { p: 124, note: '16 addresses' },
    { p: 126, note: 'Legacy point-to-point (4 IPs)' },
    { p: 127, note: 'Point-to-point link (RFC 6164)' },
    { p: 128, note: 'Single host / loopback' },
  ];

  const VLSM_COLORS = [
    '#2563eb', '#7c3aed', '#059669', '#d97706',
    '#db2777', '#0891b2', '#4f46e5', '#65a30d',
    '#dc2626', '#0d9488',
  ];

  const SPLIT_PAGE_SIZE = 50;

  // =========================================================================
  // STATE
  // =========================================================================
  const state = {
    version: 4,
    v4IpInt: E.parseIPv4('192.168.10.42'),
    v4Prefix: 24,
    v6Big: E.parseIPv6('2001:db8:85a3::8a2e:370:7334').value,
    v6Prefix: 64,
    v6Zone: null,
    activeTab: 'splitter',
    splitTargetPrefix: 26,
    splitOffset: 0,
    vlsmReqs: [
      { id: 1, name: 'Guest Wi-Fi', hosts: 60 },
      { id: 2, name: 'Office LAN', hosts: 45 },
      { id: 3, name: 'Servers / DMZ', hosts: 20 },
      { id: 4, name: 'Management', hosts: 10 },
      { id: 5, name: 'WAN P2P Link', hosts: 2 },
    ],
    vlsmNextId: 6,
    vlsmAllow31: true,
    details: null,
  };

  // =========================================================================
  // DOM REFERENCES
  // =========================================================================
  const $ = (id) => document.getElementById(id);

  const dom = {
    btnModeV4: $('btnModeV4'),
    btnModeV6: $('btnModeV6'),
    btnShareLink: $('btnShareLink'),
    btnCopyReport: $('btnCopyReport'),
    btnThemeToggle: $('btnThemeToggle'),
    iconSun: $('iconSun'),
    iconMoon: $('iconMoon'),

    inputLabelText: $('inputLabelText'),
    scopeBadges: $('scopeBadges'),
    ipInputBox: $('ipInputBox'),
    ipInput: $('ipInput'),
    inputError: $('inputError'),
    btnNormalize: $('btnNormalize'),
    btnRandomIp: $('btnRandomIp'),
    btnPrevSubnet: $('btnPrevSubnet'),
    btnNextSubnet: $('btnNextSubnet'),

    controlsV4: $('controlsV4'),
    v4PrefixSlider: $('v4PrefixSlider'),
    v4BitsSummary: $('v4BitsSummary'),
    v4CidrPill: $('v4CidrPill'),
    v4MaskSelect: $('v4MaskSelect'),
    v4WildcardInput: $('v4WildcardInput'),
    v4HostsNeeded: $('v4HostsNeeded'),

    controlsV6: $('controlsV6'),
    v6PrefixSlider: $('v6PrefixSlider'),
    v6BitsSummary: $('v6BitsSummary'),
    v6CidrPill: $('v6CidrPill'),
    v6CommonSelect: $('v6CommonSelect'),

    presetsRow: $('presetsRow'),
    specialNotice: $('specialNotice'),
    summaryStrip: $('summaryStrip'),

    bitMapTitle: $('bitMapTitle'),
    bitMapSubtitle: $('bitMapSubtitle'),
    legNetCount: $('legNetCount'),
    legSubWrap: $('legSubWrap'),
    legSubCount: $('legSubCount'),
    legHostCount: $('legHostCount'),
    bitMapContainer: $('bitMapContainer'),

    detailsGrid: $('detailsGrid'),
    btnCopyJson: $('btnCopyJson'),
    btnCopyMarkdown: $('btnCopyMarkdown'),

    tabBtnVlsm: $('tabBtnVlsm'),
    tabBtnMath: $('tabBtnMath'),

    splitTargetSelect: $('splitTargetSelect'),
    splitCountSelect: $('splitCountSelect'),
    splitFilterInput: $('splitFilterInput'),
    btnExportSplitCsv: $('btnExportSplitCsv'),
    splitSummaryLine: $('splitSummaryLine'),
    splitTableHead: $('splitTableHead'),
    splitTableBody: $('splitTableBody'),
    splitPagination: $('splitPagination'),

    btnVlsmAdd: $('btnVlsmAdd'),
    vlsmBaseLabel: $('vlsmBaseLabel'),
    vlsmReqList: $('vlsmReqList'),
    vlsmAllow31: $('vlsmAllow31'),
    btnVlsmPreset: $('btnVlsmPreset'),
    btnVlsmClear: $('btnVlsmClear'),
    vlsmOutput: $('vlsmOutput'),

    checkerInput: $('checkerInput'),
    btnCheckerSamples: $('btnCheckerSamples'),
    btnCheckerClear: $('btnCheckerClear'),
    checkerSummary: $('checkerSummary'),
    checkerTableBody: $('checkerTableBody'),

    cheatHead: $('cheatHead'),
    cheatBody: $('cheatBody'),

    mathContainer: $('mathContainer'),
    toast: $('toast'),
  };

  // =========================================================================
  // UTILITIES
  // =========================================================================
  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  let toastTimer = null;
  function showToast(msg) {
    dom.toast.textContent = msg;
    dom.toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => dom.toast.classList.remove('visible'), 1900);
  }

  async function copyText(text, label = 'Copied to clipboard') {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      showToast(label);
    } catch {
      showToast('Unable to copy automatically');
    }
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function copyIconSvg() {
    return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
  }

  function badgeClassForScope(badge) {
    switch (badge) {
      case 'private': return 'badge-host';
      case 'public': return 'badge-net';
      case 'loopback': return 'badge-sub';
      case 'linklocal': return 'badge-warn';
      case 'multicast': return 'badge-sub';
      case 'doc': return 'badge-warn';
      case 'shared': return 'badge-warn';
      default: return 'badge-muted';
    }
  }

  // =========================================================================
  // THEME
  // =========================================================================
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    if (theme === 'dark') {
      dom.iconSun.classList.remove('hidden');
      dom.iconMoon.classList.add('hidden');
      dom.btnThemeToggle.title = 'Switch to light theme';
    } else {
      dom.iconSun.classList.add('hidden');
      dom.iconMoon.classList.remove('hidden');
      dom.btnThemeToggle.title = 'Switch to dark theme';
    }
    try {
      localStorage.setItem('subnetcraft-theme', theme);
    } catch {}
  }

  function initTheme() {
    let saved = null;
    try { saved = localStorage.getItem('subnetcraft-theme'); } catch {}
    if (saved === 'dark' || saved === 'light') {
      applyTheme(saved);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      applyTheme('dark');
    } else {
      applyTheme('light');
    }
  }

  // =========================================================================
  // URL HASH STATE
  // =========================================================================
  function loadFromHash() {
    const hash = window.location.hash.replace(/^#/, '');
    if (!hash) return;
    const params = new URLSearchParams(hash);
    const v = params.get('v');
    const ip = params.get('ip');
    const cidr = params.get('cidr');

    if (v === '6' && ip) {
      const p = E.parseIPv6Input(cidr ? `${ip}/${cidr}` : ip, 64);
      if (p.ok) {
        state.version = 6;
        state.v6Big = p.valueBig;
        state.v6Prefix = p.prefix;
        state.v6Zone = p.zone;
        state.splitTargetPrefix = Math.min(128, p.prefix + 4);
      }
    } else if (ip) {
      const p = E.parseIPv4Input(cidr ? `${ip}/${cidr}` : ip, 24);
      if (p.ok) {
        state.version = 4;
        state.v4IpInt = p.ipInt;
        state.v4Prefix = p.prefix;
        state.splitTargetPrefix = Math.min(32, p.prefix + 2);
      }
    }
  }

  function syncUrlHash() {
    const params = new URLSearchParams();
    params.set('v', String(state.version));
    if (state.version === 4) {
      params.set('ip', E.formatIPv4(state.v4IpInt));
      params.set('cidr', String(state.v4Prefix));
    } else {
      params.set('ip', E.formatIPv6Compressed(state.v6Big));
      params.set('cidr', String(state.v6Prefix));
    }
    const newHash = '#' + params.toString();
    if (window.location.hash !== newHash) {
      try {
        window.history.replaceState(null, '', newHash);
      } catch {}
    }
  }

  // =========================================================================
  // INITIALIZE SELECT OPTIONS
  // =========================================================================
  function initMaskSelect() {
    let html = '';
    for (let p = 0; p <= 32; p++) {
      const m = E.formatIPv4(E.ipv4MaskFromPrefix(p));
      html += `<option value="${p}">${m} (/${p})</option>`;
    }
    dom.v4MaskSelect.innerHTML = html;
  }

  function renderPresets() {
    const presets = state.version === 4 ? IPV4_PRESETS : IPV6_PRESETS;
    dom.presetsRow.innerHTML =
      `<span class="presets-label">Presets</span>` +
      presets
        .map(
          (p) =>
            `<button type="button" class="chip" data-preset="${esc(p.value)}">${esc(p.label)} <span class="mono">${esc(p.value)}</span></button>`
        )
        .join('');

    dom.presetsRow.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.getAttribute('data-preset');
        applyRawInput(val, true);
      });
    });
  }

  // =========================================================================
  // ERROR / VALIDATION UI
  // =========================================================================
  function setError(msg) {
    if (msg) {
      dom.inputError.textContent = msg;
      dom.inputError.classList.add('visible');
      dom.ipInputBox.classList.add('has-error');
    } else {
      dom.inputError.textContent = '';
      dom.inputError.classList.remove('visible');
      dom.ipInputBox.classList.remove('has-error');
    }
  }

  function applyRawInput(raw, forceUpdateText = false) {
    if (state.version === 4) {
      const res = E.parseIPv4Input(raw, state.v4Prefix);
      if (!res.ok) {
        setError(res.error);
        return false;
      }
      setError('');
      state.v4IpInt = res.ipInt;
      state.v4Prefix = res.prefix;
      if (state.splitTargetPrefix < state.v4Prefix) {
        state.splitTargetPrefix = Math.min(32, state.v4Prefix + 2);
      }
      state.splitOffset = 0;
      if (forceUpdateText) {
        dom.ipInput.value = `${E.formatIPv4(state.v4IpInt)}/${state.v4Prefix}`;
      }
      renderAll();
      return true;
    } else {
      const res = E.parseIPv6Input(raw, state.v6Prefix);
      if (!res.ok) {
        setError(res.error);
        return false;
      }
      setError('');
      state.v6Big = res.valueBig;
      state.v6Prefix = res.prefix;
      state.v6Zone = res.zone;
      if (state.splitTargetPrefix < state.v6Prefix) {
        state.splitTargetPrefix = Math.min(128, state.v6Prefix + 4);
      }
      state.splitOffset = 0;
      if (forceUpdateText) {
        dom.ipInput.value = `${E.formatIPv6Compressed(state.v6Big)}/${state.v6Prefix}`;
      }
      renderAll();
      return true;
    }
  }

  function updateInputTextFromState() {
    if (state.version === 4) {
      dom.ipInput.value = `${E.formatIPv4(state.v4IpInt)}/${state.v4Prefix}`;
    } else {
      dom.ipInput.value = `${E.formatIPv6Compressed(state.v6Big)}/${state.v6Prefix}`;
    }
    setError('');
  }

  // =========================================================================
  // RENDERERS
  // =========================================================================
  function renderModeChrome() {
    const isV4 = state.version === 4;
    dom.btnModeV4.classList.toggle('active', isV4);
    dom.btnModeV4.setAttribute('aria-selected', String(isV4));
    dom.btnModeV6.classList.toggle('active', !isV4);
    dom.btnModeV6.setAttribute('aria-selected', String(!isV4));

    dom.controlsV4.classList.toggle('hidden', !isV4);
    dom.controlsV6.classList.toggle('hidden', isV4);

    dom.inputLabelText.textContent = isV4
      ? 'IPv4 Address & CIDR or Subnet Mask'
      : 'IPv6 Address & Prefix Length';
    dom.ipInput.placeholder = isV4
      ? 'e.g. 192.168.10.42/24 or 10.0.0.1 255.255.240.0'
      : 'e.g. 2001:db8::1/64 or fe80::1/64';

    // Hide IPv4-only tabs when on IPv6
    dom.tabBtnVlsm.classList.toggle('hidden', !isV4);
    dom.tabBtnMath.classList.toggle('hidden', !isV4);
    if (!isV4 && (state.activeTab === 'vlsm' || state.activeTab === 'math')) {
      switchTab('splitter');
    }

    renderPresets();
  }

  function renderSummaryAndNotice(d) {
    // Scope badges
    if (d.version === 4) {
      dom.scopeBadges.innerHTML =
        `<span class="badge ${badgeClassForScope(d.scopeInfo.badge)}">${esc(d.scopeInfo.scope)}</span> ` +
        `<span class="badge badge-muted">${esc(d.classInfo.label)}</span>`;
    } else {
      dom.scopeBadges.innerHTML =
        `<span class="badge ${badgeClassForScope(d.scopeInfo.badge)}">${esc(d.scopeInfo.scope)}</span> ` +
        `<span class="badge badge-muted">${esc(d.scopeInfo.rfc)}</span>`;
    }

    // Notice banner
    if (d.specialNote) {
      dom.specialNotice.textContent = d.specialNote;
      dom.specialNotice.classList.remove('hidden');
      dom.specialNotice.classList.toggle('info', d.version === 6 && d.prefix === 64);
    } else {
      dom.specialNotice.classList.add('hidden');
    }

    // Prev / Next buttons
    if (d.version === 4) {
      dom.btnPrevSubnet.disabled = d.prevNetworkInt === null;
      dom.btnNextSubnet.disabled = d.nextNetworkInt === null;
    } else {
      dom.btnPrevSubnet.disabled = d.prevNetworkBig === null;
      dom.btnNextSubnet.disabled = d.nextNetworkBig === null;
    }

    // Summary strip
    if (d.version === 4) {
      dom.summaryStrip.innerHTML = `
        <div class="stat-card accent-net">
          <div class="stat-label">
            <span>Network (CIDR)</span>
            <button type="button" class="copy-mini" data-copy="${esc(d.cidr)}" title="Copy CIDR">${copyIconSvg()}</button>
          </div>
          <div class="stat-value">${esc(d.cidr)}</div>
          <div class="stat-meta">Mask: <span class="mono">${esc(d.mask)}</span></div>
        </div>
        <div class="stat-card accent-host">
          <div class="stat-label">
            <span>Usable Host Range</span>
            <button type="button" class="copy-mini" data-copy="${esc(d.usableRange)}" title="Copy host range">${copyIconSvg()}</button>
          </div>
          <div class="stat-value" style="font-size:15.5px;">${esc(d.usableRange)}</div>
          <div class="stat-meta">Role of <span class="mono">${esc(d.ip)}</span>: <strong>${esc(d.ipRole)}</strong></div>
        </div>
        <div class="stat-card accent-warn">
          <div class="stat-label">
            <span>Broadcast Address</span>
            <button type="button" class="copy-mini" data-copy="${esc(d.hasBroadcast ? d.broadcast : 'N/A')}" title="Copy broadcast">${copyIconSvg()}</button>
          </div>
          <div class="stat-value">${esc(d.hasBroadcast ? d.broadcast : 'N/A')}</div>
          <div class="stat-meta">${d.hasBroadcast ? `Wildcard: <span class="mono">${esc(d.wildcard)}</span>` : (d.prefix === 31 ? 'RFC 3021 P2P link' : 'Single host route')}</div>
        </div>
        <div class="stat-card accent-sub">
          <div class="stat-label">
            <span>Usable Hosts</span>
            <button type="button" class="copy-mini" data-copy="${esc(String(d.usableHosts))}" title="Copy host count">${copyIconSvg()}</button>
          </div>
          <div class="stat-value">${esc(E.formatNumber(d.usableHosts))}</div>
          <div class="stat-meta">Total IPs: ${esc(E.formatNumber(d.totalAddresses))} (2<sup>${d.hostBits}</sup>)</div>
        </div>
      `;
    } else {
      dom.summaryStrip.innerHTML = `
        <div class="stat-card accent-net">
          <div class="stat-label">
            <span>Network Prefix</span>
            <button type="button" class="copy-mini" data-copy="${esc(d.cidr)}" title="Copy prefix">${copyIconSvg()}</button>
          </div>
          <div class="stat-value" style="font-size:15px;">${esc(d.cidr)}</div>
          <div class="stat-meta">${d.networkBits} prefix bits · ${d.hostBits} interface bits</div>
        </div>
        <div class="stat-card accent-host">
          <div class="stat-label">
            <span>First Address</span>
            <button type="button" class="copy-mini" data-copy="${esc(d.network)}" title="Copy first address">${copyIconSvg()}</button>
          </div>
          <div class="stat-value" style="font-size:15px;">${esc(d.network)}</div>
          <div class="stat-meta">Last: <span class="mono">${esc(d.last)}</span></div>
        </div>
        <div class="stat-card accent-sub">
          <div class="stat-label">
            <span>Total Addresses</span>
            <button type="button" class="copy-mini" data-copy="${esc(d.totalExact)}" title="Copy exact total">${copyIconSvg()}</button>
          </div>
          <div class="stat-value" style="font-size:16px;">${esc(d.totalFormatted)}</div>
          <div class="stat-meta">${esc(d.powerOfTwo)} addresses</div>
        </div>
        <div class="stat-card accent-warn">
          <div class="stat-label">
            <span>/64 Subnets Available</span>
            <button type="button" class="copy-mini" data-copy="${esc(d.subnets64Exact || '0')}" title="Copy /64 count">${copyIconSvg()}</button>
          </div>
          <div class="stat-value" style="font-size:16px;">${d.subnets64Formatted ? esc(d.subnets64Formatted) : 'N/A'}</div>
          <div class="stat-meta">${d.subnets64Formatted ? 'Standard SLAAC subnets' : 'Prefix is longer than /64'}</div>
        </div>
      `;
    }
    bindCopyButtons(dom.summaryStrip);
  }

  function renderBitMap(d) {
    if (d.version === 4) {
      dom.bitMapTitle.textContent = 'Interactive 32-Bit Binary Editor';
      dom.bitMapSubtitle.textContent = 'Click any bit to flip 0 ↔ 1, or click a bit weight label below to move the CIDR mask boundary.';
      dom.legSubWrap.classList.remove('hidden');

      const defaultPrefix = d.classInfo.defaultPrefix;
      const baseNetBits = defaultPrefix !== null ? Math.min(defaultPrefix, d.prefix) : d.prefix;
      const borrowedBits = defaultPrefix !== null && d.prefix > defaultPrefix ? d.prefix - defaultPrefix : 0;

      dom.legNetCount.textContent = String(baseNetBits);
      dom.legSubCount.textContent = String(borrowedBits);
      dom.legHostCount.textContent = String(d.hostBits);

      const octets = d.ipBinaryOctets;
      const decOctets = d.ip.split('.');
      const weights = [128, 64, 32, 16, 8, 4, 2, 1];

      let html = '<div class="bit-octets-grid">';
      for (let o = 0; o < 4; o++) {
        html += `<div class="octet-box">
          <div class="octet-head">
            <span>Octet ${o + 1} · <span class="mono">0x${d.ipHexOctets[o]}</span></span>
            <span class="octet-dec">${decOctets[o]}</span>
          </div>
          <div class="bit-row">`;
        for (let b = 0; b < 8; b++) {
          const bitIdx = o * 8 + b; // 0..31 MSB..LSB
          const bitVal = octets[o][b];
          let role = 'host';
          if (bitIdx < baseNetBits) role = 'net';
          else if (bitIdx < d.prefix) role = 'sub';
          const isOne = bitVal === '1' ? 'is-one' : '';
          html += `<button type="button" class="bit-cell ${role} ${isOne}" data-bit-index="${bitIdx}" title="Bit ${bitIdx + 1} (weight ${weights[b]}) — click to flip">${bitVal}</button>`;
        }
        html += '</div><div class="bit-weights">';
        for (let b = 0; b < 8; b++) {
          const newPrefix = o * 8 + b + 1;
          html += `<span data-set-prefix="${newPrefix}" style="cursor:pointer;" title="Set CIDR prefix to /${newPrefix}">${weights[b]}</span>`;
        }
        html += '</div></div>';
      }
      html += '</div>';

      // Proportional bar
      const netPct = (baseNetBits / 32) * 100;
      const subPct = (borrowedBits / 32) * 100;
      const hostPct = (d.hostBits / 32) * 100;
      html += `
        <div class="bit-footer-bar" title="Network: ${baseNetBits} bits | Subnet: ${borrowedBits} bits | Host: ${d.hostBits} bits">
          <div class="bit-bar-seg net" style="width:${netPct}%"></div>
          <div class="bit-bar-seg sub" style="width:${subPct}%"></div>
          <div class="bit-bar-seg host" style="width:${hostPct}%"></div>
        </div>
        <div class="mask-boundary-hint">
          <span>CIDR Boundary: <strong class="mono">/${d.prefix}</strong> (${esc(d.mask)})</span>
          <span>
            ${d.subnetsFromClass !== null && d.borrowedBits > 0
              ? `Subnets borrowed from ${d.classInfo.label}: <strong>${E.formatNumber(d.subnetsFromClass)}</strong> (2<sup>${d.borrowedBits}</sup>)`
              : d.isSupernet
                ? `Supernet combining <strong>${E.formatNumber(d.supernetBlocks)}</strong> ${d.classInfo.label} blocks`
                : `IP position inside block: <strong>${d.inSubnetPercent.toFixed(1)}%</strong> (offset #${esc(E.formatNumber(Number(d.hostOffset)))})`
            }
          </span>
        </div>
      `;

      dom.bitMapContainer.innerHTML = html;

      // Flip bits
      dom.bitMapContainer.querySelectorAll('[data-bit-index]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-bit-index'));
          const shift = 31 - idx;
          state.v4IpInt = (state.v4IpInt ^ (1 << shift)) >>> 0;
          updateInputTextFromState();
          renderAll();
        });
      });

      // Set prefix by clicking bit weight
      dom.bitMapContainer.querySelectorAll('[data-set-prefix]').forEach((el) => {
        el.addEventListener('click', () => {
          const p = Number(el.getAttribute('data-set-prefix'));
          state.v4Prefix = p;
          if (state.splitTargetPrefix < p) state.splitTargetPrefix = Math.min(32, p + 2);
          state.splitOffset = 0;
          updateInputTextFromState();
          renderAll();
        });
      });
    } else {
      dom.bitMapTitle.textContent = '128-Bit IPv6 Prefix & Hextet Breakdown';
      dom.bitMapSubtitle.textContent = 'Each hextet represents 16 bits (4 hex digits). Blue marks the network prefix; green marks interface/host bits.';
      dom.legSubWrap.classList.add('hidden');
      dom.legNetCount.textContent = String(d.networkBits);
      dom.legHostCount.textContent = String(d.hostBits);

      let html = '<div class="hextet-grid">';
      for (let i = 0; i < 8; i++) {
        const startBit = i * 16;
        const netBitsInHex = Math.max(0, Math.min(16, d.prefix - startBit));
        const hostBitsInHex = 16 - netBitsInHex;
        const netPct = (netBitsInHex / 16) * 100;
        const hostPct = (hostBitsInHex / 16) * 100;
        const colorStyle =
          netBitsInHex === 16
            ? 'color:var(--net);'
            : netBitsInHex === 0
              ? 'color:var(--host);'
              : 'color:var(--sub);';
        html += `
          <div class="hextet-box" title="Bits ${startBit + 1}–${startBit + 16}: ${netBitsInHex} prefix / ${hostBitsInHex} host">
            <span class="hextet-idx">H${i + 1} · ${startBit + 1}–${startBit + 16}</span>
            <span class="hextet-val" style="${colorStyle}">${esc(d.hextets[i])}</span>
            <span class="hextet-idx">${netBitsInHex}/16 net</span>
            <div class="hextet-bar">
              <span style="width:${netPct}%; background:var(--net);"></span>
              <span style="width:${hostPct}%; background:var(--host);"></span>
            </div>
          </div>
        `;
      }
      html += '</div>';

      const overallNetPct = (d.prefix / 128) * 100;
      const overallHostPct = (d.hostBits / 128) * 100;
      html += `
        <div class="bit-footer-bar">
          <div class="bit-bar-seg net" style="width:${overallNetPct}%"></div>
          <div class="bit-bar-seg host" style="width:${overallHostPct}%"></div>
        </div>
        <div class="mask-boundary-hint">
          <span>Prefix: <strong class="mono">/${d.prefix}</strong> (${overallNetPct.toFixed(1)}% of address space)</span>
          <span>Host / Interface ID: <strong>${d.hostBits} bits</strong> (${esc(d.powerOfTwo)} addresses)</span>
        </div>
      `;
      dom.bitMapContainer.innerHTML = html;
    }
  }

  function renderDetailsGrid(d) {
    let rows;
    if (d.version === 4) {
      rows = [
        ['Entered IP Address', d.ip],
        ['IP Role in Subnet', d.ipRole],
        ['Canonical CIDR', d.cidr],
        ['Subnet Mask', d.mask],
        ['Network Address', d.network],
        ['Wildcard (Inverse) Mask', d.wildcard],
        ['Broadcast Address', d.hasBroadcast ? d.broadcast : `N/A (${d.prefix === 31 ? 'RFC 3021 P2P' : 'Host Route'})`],
        ['Usable Host Range', d.usableRange],
        ['First Usable IP', d.firstUsable],
        ['Last Usable IP', d.lastUsable],
        ['Total Addresses', `${E.formatNumber(d.totalAddresses)} (2^${d.hostBits})`],
        ['Usable Hosts', E.formatNumber(d.usableHosts)],
        ['Network Class', `${d.classInfo.label} (Default /${d.classInfo.defaultPrefix ?? '—'})`],
        ['Address Scope', `${d.scopeInfo.scope} (${d.scopeInfo.rfc})`],
        ['IP Hexadecimal', d.ipHex],
        ['Network Hexadecimal', d.networkHex],
        ['IP Decimal (32-bit int)', d.ipDecimal],
        ['Network Decimal', d.networkDecimal],
        ['Reverse DNS (PTR)', d.reversePtr],
        ['Reverse Zone', d.reverseZone],
        ['Binary IP Address', d.ipBinaryOctets.join('.'), true],
        ['Binary Subnet Mask', d.maskBinaryOctets.join('.'), true],
        ['Binary Wildcard Mask', d.wildcardBinaryOctets.join('.'), true],
        ['Binary Network Address', d.networkBinaryOctets.join('.'), true],
        ['Binary Broadcast Address', d.broadcastBinaryOctets.join('.'), true],
      ];
    } else {
      rows = [
        ['Compressed IP (RFC 5952)', d.ip],
        ['CIDR Prefix', d.cidr],
        ['Expanded IP Address', d.ipExpanded, true],
        ['Expanded Network Prefix', d.cidrExpanded, true],
        ['First Address (Network)', d.network],
        ['Last Address', d.last],
        ['Netmask (Expanded)', d.mask, true],
        ['Wildcard Mask (Expanded)', d.wildcard, true],
        ['Total Addresses', `${d.totalFormatted} (${d.powerOfTwo})`],
        ['Exact Address Count', d.totalExact, true],
        ['/64 Subnets Inside', d.subnets64Exact ? `${d.subnets64Formatted} (${d.subnets64Exact})` : 'N/A (prefix > /64)'],
        ['/56 Subnets Inside', d.subnets56Formatted || 'N/A (prefix > /56)'],
        ['Address Scope', `${d.scopeInfo.scope} (${d.scopeInfo.rfc})`],
        ['Zone ID', d.zone || 'None'],
        ['128-bit Hex Integer', d.hexInteger, true],
        ['Reverse DNS (ip6.arpa)', d.reversePtr, true],
        ['Binary (Hextets 1–4)', d.binaryGroups.slice(0, 4).join(' '), true],
        ['Binary (Hextets 5–8)', d.binaryGroups.slice(4, 8).join(' '), true],
      ];
    }

    dom.detailsGrid.innerHTML = rows
      .map(
        ([label, value, full]) => `
        <div class="detail-row ${full ? 'full-width' : ''}">
          <span class="detail-label">${esc(label)}</span>
          <div class="detail-value-wrap">
            <span class="detail-value">${esc(value)}</span>
            <button type="button" class="copy-mini" data-copy="${esc(value)}" title="Copy ${esc(label)}">${copyIconSvg()}</button>
          </div>
        </div>
      `
      )
      .join('');

    bindCopyButtons(dom.detailsGrid);
  }

  function bindCopyButtons(root) {
    root.querySelectorAll('[data-copy]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const val = btn.getAttribute('data-copy');
        copyText(val, `Copied: ${val.length > 36 ? val.slice(0, 36) + '…' : val}`);
      });
    });
  }

  // =========================================================================
  // TAB: SUBNET SPLITTER
  // =========================================================================
  function renderSplitter(d) {
    const maxPrefix = d.version === 4 ? 32 : 128;
    const minTarget = d.prefix;
    const maxTargetOption = d.version === 4 ? 32 : Math.min(128, d.prefix + 32);

    if (state.splitTargetPrefix < minTarget) state.splitTargetPrefix = minTarget;
    if (state.splitTargetPrefix > maxTargetOption) state.splitTargetPrefix = maxTargetOption;

    // Populate target prefix dropdown
    let pHtml = '';
    for (let t = minTarget; t <= maxTargetOption; t++) {
      const diff = t - minTarget;
      const cnt = d.version === 4
        ? E.formatNumber(Math.pow(2, diff))
        : E.formatBigIntReadable(1n << BigInt(diff));
      pHtml += `<option value="${t}" ${t === state.splitTargetPrefix ? 'selected' : ''}>/${t} (${cnt} subnet${diff === 0 ? '' : 's'})</option>`;
    }
    dom.splitTargetSelect.innerHTML = pHtml;

    // Populate count dropdown
    let cHtml = '';
    const maxDiff = Math.min(16, maxTargetOption - minTarget);
    for (let diff = 0; diff <= maxDiff; diff++) {
      const cnt = Math.pow(2, diff);
      cHtml += `<option value="${minTarget + diff}" ${minTarget + diff === state.splitTargetPrefix ? 'selected' : ''}>${E.formatNumber(cnt)} subnet${cnt === 1 ? '' : 's'} (/${minTarget + diff})</option>`;
    }
    dom.splitCountSelect.innerHTML = cHtml;

    // Compute slice
    const slice =
      d.version === 4
        ? E.getIPv4SubnetSlice(d.networkInt, d.prefix, state.splitTargetPrefix, state.splitOffset, SPLIT_PAGE_SIZE)
        : E.getIPv6SubnetSlice(d.networkBig, d.prefix, state.splitTargetPrefix, state.splitOffset, SPLIT_PAGE_SIZE);

    if (d.version === 4) {
      dom.splitSummaryLine.innerHTML =
        `Splitting <strong class="mono">${esc(d.cidr)}</strong> into <strong>${E.formatNumber(slice.totalSubnets)}</strong> equal <strong>/${slice.targetPrefix}</strong> subnets ` +
        `(${E.formatNumber(slice.hostsPerSubnet)} usable host${slice.hostsPerSubnet === 1 ? '' : 's'} / ${E.formatNumber(slice.addressesPerSubnet)} total per subnet). Click any row to inspect it.`;

      dom.splitTableHead.innerHTML = `
        <tr>
          <th>#</th>
          <th>Subnet (CIDR)</th>
          <th>Mask</th>
          <th>Usable Host Range</th>
          <th>Broadcast</th>
          <th>Usable</th>
        </tr>
      `;

      dom.splitTableBody.innerHTML = slice.rows
        .map(
          (r) => `
          <tr class="clickable" data-load-v4="${r.networkInt}" data-load-prefix="${r.prefix}" title="Click to load ${esc(r.cidr)}">
            <td class="mono" style="color:var(--text-muted);">${r.index}</td>
            <td class="mono" style="font-weight:700; color:var(--net);">${esc(r.cidr)}</td>
            <td class="mono">${esc(r.mask)}</td>
            <td class="mono">${esc(r.usableRange)}</td>
            <td class="mono">${esc(r.broadcast)}</td>
            <td class="mono">${E.formatNumber(r.usableHosts)}</td>
          </tr>
        `
        )
        .join('');

      dom.splitTableBody.querySelectorAll('[data-load-v4]').forEach((tr) => {
        tr.addEventListener('click', () => {
          state.v4IpInt = Number(tr.getAttribute('data-load-v4')) >>> 0;
          state.v4Prefix = Number(tr.getAttribute('data-load-prefix'));
          updateInputTextFromState();
          renderAll();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      });

      renderPagination(slice.totalSubnets, slice.offset, slice.rows.length, false);
    } else {
      dom.splitSummaryLine.innerHTML =
        `Splitting <strong class="mono">${esc(d.cidr)}</strong> into <strong>${esc(slice.totalSubnetsFormatted)}</strong> equal <strong>/${slice.targetPrefix}</strong> prefixes ` +
        `(${esc(slice.stepFormatted)} / ${esc(slice.powerOfTwoPerSubnet)} addresses each). Click any row to inspect it.`;

      dom.splitTableHead.innerHTML = `
        <tr>
          <th>#</th>
          <th>Prefix (CIDR)</th>
          <th>First Address</th>
          <th>Last Address</th>
          <th>Size</th>
        </tr>
      `;

      dom.splitTableBody.innerHTML = slice.rows
        .map(
          (r) => `
          <tr class="clickable" data-load-v6="${esc(r.networkBig.toString())}" data-load-prefix="${r.prefix}" title="Click to load ${esc(r.cidr)}">
            <td class="mono" style="color:var(--text-muted);">${esc(r.index)}</td>
            <td class="mono" style="font-weight:700; color:var(--net);">${esc(r.cidr)}</td>
            <td class="mono">${esc(r.firstUsable)}</td>
            <td class="mono">${esc(r.lastUsable)}</td>
            <td class="mono">${esc(r.totalFormatted)}</td>
          </tr>
        `
        )
        .join('');

      dom.splitTableBody.querySelectorAll('[data-load-v6]').forEach((tr) => {
        tr.addEventListener('click', () => {
          state.v6Big = BigInt(tr.getAttribute('data-load-v6'));
          state.v6Prefix = Number(tr.getAttribute('data-load-prefix'));
          updateInputTextFromState();
          renderAll();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      });

      const totalNum = slice.totalSubnetsBig > BigInt(Number.MAX_SAFE_INTEGER) ? Number.MAX_SAFE_INTEGER : Number(slice.totalSubnetsBig);
      renderPagination(totalNum, slice.offset, slice.rows.length, slice.totalSubnetsBig > BigInt(Number.MAX_SAFE_INTEGER), slice.totalSubnetsFormatted);
    }
  }

  function renderPagination(total, offset, shown, isHuge = false, labelTotal = null) {
    const start = offset + 1;
    const end = offset + shown;
    const hasPrev = offset > 0;
    const hasNext = end < total;
    const totalDisplay = labelTotal || E.formatNumber(total);
    dom.splitPagination.innerHTML = `
      <span>Showing ${shown > 0 ? `${E.formatNumber(start)}–${E.formatNumber(end)}` : '0'} of ${esc(totalDisplay)} subnets</span>
      <div style="display:flex; gap:6px;">
        <button type="button" class="btn btn-sm" id="btnSplitPrev" ${hasPrev ? '' : 'disabled'}>&larr; Prev ${SPLIT_PAGE_SIZE}</button>
        <button type="button" class="btn btn-sm" id="btnSplitNext" ${hasNext && !isHuge ? '' : 'disabled'}>Next ${SPLIT_PAGE_SIZE} &rarr;</button>
      </div>
    `;
    const prevBtn = $('btnSplitPrev');
    const nextBtn = $('btnSplitNext');
    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        state.splitOffset = Math.max(0, state.splitOffset - SPLIT_PAGE_SIZE);
        renderSplitter(state.details);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        state.splitOffset += SPLIT_PAGE_SIZE;
        renderSplitter(state.details);
      });
    }
  }

  function exportSplitCsv() {
    const d = state.details;
    const maxExport = 1000;
    if (d.version === 4) {
      const slice = E.getIPv4SubnetSlice(d.networkInt, d.prefix, state.splitTargetPrefix, 0, maxExport);
      const header = ['Index', 'CIDR', 'Network', 'Subnet Mask', 'First Usable', 'Last Usable', 'Broadcast', 'Total Addresses', 'Usable Hosts'];
      const lines = [header.join(',')];
      slice.rows.forEach((r) => {
        lines.push([r.index, r.cidr, r.network, r.mask, r.firstUsable, r.lastUsable, r.broadcast, r.totalAddresses, r.usableHosts].join(','));
      });
      downloadFile(`subnets-${d.network}-slash${state.splitTargetPrefix}.csv`, lines.join('\n'), 'text/csv;charset=utf-8;');
      showToast(`Exported ${slice.rows.length} subnets to CSV${slice.totalSubnets > maxExport ? ' (capped at 1,000)' : ''}`);
    } else {
      const slice = E.getIPv6SubnetSlice(d.networkBig, d.prefix, state.splitTargetPrefix, 0, maxExport);
      const header = ['Index', 'CIDR', 'First Address', 'Last Address', 'Size'];
      const lines = [header.join(',')];
      slice.rows.forEach((r) => {
        lines.push([r.index, r.cidr, r.firstUsable, r.lastUsable, `"${r.totalFormatted}"`].join(','));
      });
      downloadFile(`ipv6-subnets-slash${state.splitTargetPrefix}.csv`, lines.join('\n'), 'text/csv;charset=utf-8;');
      showToast(`Exported ${slice.rows.length} IPv6 prefixes to CSV`);
    }
  }

  // =========================================================================
  // TAB: VLSM PLANNER (IPv4)
  // =========================================================================
  function renderVlsmInputs() {
    dom.vlsmReqList.innerHTML = state.vlsmReqs
      .map(
        (r) => `
        <div class="vlsm-req-item" data-vlsm-id="${r.id}">
          <input type="text" class="vlsm-name" value="${esc(r.name)}" placeholder="Name">
          <input type="number" class="vlsm-hosts" value="${r.hosts}" min="1" placeholder="Hosts">
          <button type="button" class="btn btn-sm btn-ghost vlsm-del" title="Remove">&times;</button>
        </div>
      `
      )
      .join('');

    dom.vlsmReqList.querySelectorAll('.vlsm-req-item').forEach((row) => {
      const id = Number(row.getAttribute('data-vlsm-id'));
      const req = state.vlsmReqs.find((x) => x.id === id);
      if (!req) return;
      row.querySelector('.vlsm-name').addEventListener('input', (e) => {
        req.name = e.target.value;
        renderVlsmOutput();
      });
      row.querySelector('.vlsm-hosts').addEventListener('input', (e) => {
        req.hosts = Math.max(0, Number(e.target.value) || 0);
        renderVlsmOutput();
      });
      row.querySelector('.vlsm-del').addEventListener('click', () => {
        state.vlsmReqs = state.vlsmReqs.filter((x) => x.id !== id);
        renderVlsmInputs();
        renderVlsmOutput();
      });
    });
  }

  function renderVlsmOutput() {
    if (state.version !== 4) return;
    const d = state.details;
    dom.vlsmBaseLabel.textContent = d.cidr;
    const res = E.allocateVLSM(d.networkInt, d.prefix, state.vlsmReqs, state.vlsmAllow31);

    let html = '';
    if (!res.ok) {
      const names = res.overflow.map((o) => `${o.name} (${o.hosts} hosts, needs /${o.neededPrefix})`).join(', ');
      html += `<div class="notice-banner" style="background:var(--danger-bg); border-color:var(--danger-border); color:var(--danger); margin-bottom:12px;">
        Space exhausted in ${esc(res.baseCidr)}! Could not fit: ${esc(names)}.
      </div>`;
    }

    // Proportional bar
    const usedBar = res.allocations
      .map((a, i) => {
        const pct = (a.totalAddresses / res.baseSize) * 100;
        const color = VLSM_COLORS[i % VLSM_COLORS.length];
        return `<div class="vlsm-bar-seg" style="width:${Math.max(pct, 0.8)}%; background:${color};" title="${esc(a.name)}: ${esc(a.cidr)} (${E.formatNumber(a.totalAddresses)} IPs)">${pct >= 11 ? esc(a.name) : ''}</div>`;
      })
      .join('');
    const freePct = Math.max(0, (res.remainingAddresses / res.baseSize) * 100);
    const freeBar = freePct > 0.2 ? `<div class="vlsm-bar-seg free" style="width:${freePct}%" title="Unallocated: ${E.formatNumber(res.remainingAddresses)} IPs">${freePct >= 14 ? 'Free' : ''}</div>` : '';

    html += `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
        <div style="font-size:12.5px; color:var(--text-secondary);">
          Allocated <strong>${E.formatNumber(res.totalAllocatedAddresses)}</strong> / ${E.formatNumber(res.baseSize)} IPs
          (<strong>${res.utilizationPercent.toFixed(1)}%</strong> used · ${E.formatNumber(res.remainingAddresses)} free)
        </div>
        <button type="button" class="btn btn-sm" id="btnVlsmExportCsv">Export VLSM CSV</button>
      </div>
      <div class="vlsm-bar">${usedBar}${freeBar}</div>
    `;

    if (res.allocations.length === 0) {
      html += `<p style="font-size:13px; color:var(--text-muted);">Add one or more subnet requirements on the left to generate a VLSM plan.</p>`;
    } else {
      html += `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Subnet Name</th>
                <th>Needed</th>
                <th>Allocated CIDR</th>
                <th>Mask</th>
                <th>Usable Range</th>
                <th>Broadcast</th>
                <th>Usable</th>
                <th>Efficiency</th>
              </tr>
            </thead>
            <tbody>
              ${res.allocations
                .map((a, i) => {
                  const color = VLSM_COLORS[i % VLSM_COLORS.length];
                  return `
                  <tr class="clickable" data-vlsm-load="${a.networkInt}" data-vlsm-prefix="${a.prefix}" title="Click to inspect ${esc(a.cidr)}">
                    <td><span style="display:inline-block; width:9px; height:9px; border-radius:2px; background:${color}; margin-right:6px;"></span><strong>${esc(a.name)}</strong></td>
                    <td class="mono">${E.formatNumber(a.hosts)}</td>
                    <td class="mono" style="font-weight:700; color:var(--net);">${esc(a.cidr)}</td>
                    <td class="mono">${esc(a.mask)}</td>
                    <td class="mono">${esc(a.usableRange)}</td>
                    <td class="mono">${esc(a.broadcast)}</td>
                    <td class="mono">${E.formatNumber(a.usableHosts)}</td>
                    <td class="mono">${a.efficiency.toFixed(0)}%</td>
                  </tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    if (res.freeBlocks.length > 0 && res.allocations.length > 0) {
      html += `
        <div style="margin-top:12px;">
          <div style="font-size:12px; font-weight:600; color:var(--text-secondary);">Remaining Free Blocks (${res.freeBlocks.length}):</div>
          <div class="free-blocks-list">
            ${res.freeBlocks.slice(0, 16).map((f) => `<span class="badge badge-muted mono">${esc(f.cidr)} (${E.formatNumber(f.totalAddresses)})</span>`).join('')}
            ${res.freeBlocks.length > 16 ? `<span class="badge badge-muted">+${res.freeBlocks.length - 16} more</span>` : ''}
          </div>
        </div>
      `;
    }

    dom.vlsmOutput.innerHTML = html;

    dom.vlsmOutput.querySelectorAll('[data-vlsm-load]').forEach((tr) => {
      tr.addEventListener('click', () => {
        state.v4IpInt = Number(tr.getAttribute('data-vlsm-load')) >>> 0;
        state.v4Prefix = Number(tr.getAttribute('data-vlsm-prefix'));
        updateInputTextFromState();
        renderAll();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    const expBtn = $('btnVlsmExportCsv');
    if (expBtn) {
      expBtn.addEventListener('click', () => {
        const lines = ['Name,Needed Hosts,CIDR,Mask,Wildcard,First Usable,Last Usable,Broadcast,Usable Hosts,Efficiency %'];
        res.allocations.forEach((a) => {
          lines.push([`"${a.name.replace(/"/g, '""')}"`, a.hosts, a.cidr, a.mask, a.wildcard, a.firstUsable, a.lastUsable, a.broadcast, a.usableHosts, a.efficiency.toFixed(1)].join(','));
        });
        downloadFile(`vlsm-plan-${d.network}.csv`, lines.join('\n'), 'text/csv;charset=utf-8;');
        showToast('Exported VLSM plan to CSV');
      });
    }
  }

  // =========================================================================
  // TAB: IP MEMBERSHIP CHECKER
  // =========================================================================
  function renderChecker() {
    const d = state.details;
    const raw = dom.checkerInput.value.trim();
    if (!raw) {
      dom.checkerSummary.textContent = `Enter one or more ${d.version === 4 ? 'IPv4' : 'IPv6'} addresses to check if they belong to ${d.cidr}.`;
      dom.checkerTableBody.innerHTML = `<tr><td colspan="4" style="color:var(--text-muted); text-align:center; padding:18px;">No addresses entered yet.</td></tr>`;
      return;
    }

    const tokens = raw.split(/[\s,;]+/).filter(Boolean).slice(0, 200);
    const results = tokens.map((tok) =>
      d.version === 4
        ? E.checkIPInIPv4Subnet(tok, d.networkInt, d.prefix)
        : E.checkIPInIPv6Subnet(tok, d.networkBig, d.prefix)
    );
    const inCount = results.filter((r) => r.valid && r.inSubnet).length;
    const outCount = results.filter((r) => r.valid && !r.inSubnet).length;
    const errCount = results.filter((r) => !r.valid).length;

    dom.checkerSummary.innerHTML =
      `Checking against <strong class="mono">${esc(d.cidr)}</strong>: ` +
      `<span class="badge badge-host">${inCount} inside</span> ` +
      `<span class="badge badge-danger">${outCount} outside</span>` +
      (errCount ? ` <span class="badge badge-warn">${errCount} invalid</span>` : '');

    dom.checkerTableBody.innerHTML = results
      .map((r) => {
        if (!r.valid) {
          return `<tr>
            <td class="mono">${esc(r.input)}</td>
            <td><span class="badge badge-warn">Invalid</span></td>
            <td style="color:var(--text-muted);">${esc(r.error)}</td>
            <td class="mono">—</td>
          </tr>`;
        }
        return `<tr>
          <td class="mono" style="font-weight:600;">${esc(r.ip)}</td>
          <td><span class="badge ${r.inSubnet ? 'badge-host' : 'badge-danger'}">${r.inSubnet ? 'In Subnet' : 'Outside'}</span></td>
          <td>${esc(r.role)}</td>
          <td class="mono">${r.offset !== null ? '+' + esc(r.offset) : '—'}</td>
        </tr>`;
      })
      .join('');
  }

  // =========================================================================
  // TAB: CIDR CHEAT SHEET
  // =========================================================================
  function renderCheatSheet() {
    const d = state.details;
    if (d.version === 4) {
      dom.cheatHead.innerHTML = `
        <tr>
          <th>CIDR</th>
          <th>Subnet Mask</th>
          <th>Wildcard</th>
          <th>Total IPs</th>
          <th>Usable Hosts</th>
          <th>/24 Blocks</th>
        </tr>
      `;
      let rows = '';
      for (let p = 0; p <= 32; p++) {
        const mask = E.ipv4MaskFromPrefix(p);
        const wild = (~mask) >>> 0;
        const total = Math.pow(2, 32 - p);
        const usable = p === 32 ? 1 : p === 31 ? 2 : total - 2;
        const slash24 = p <= 24 ? E.formatNumber(Math.pow(2, 24 - p)) : `1/${E.formatNumber(Math.pow(2, p - 24))}`;
        rows += `
          <tr class="clickable ${p === d.prefix ? 'active-row' : ''}" data-cheat-prefix="${p}">
            <td class="mono" style="font-weight:700;">/${p}</td>
            <td class="mono">${E.formatIPv4(mask)}</td>
            <td class="mono" style="color:var(--text-muted);">${E.formatIPv4(wild)}</td>
            <td class="mono">${E.formatNumber(total)}</td>
            <td class="mono">${E.formatNumber(usable)}${p === 31 ? ' <span class="badge badge-warn">RFC 3021</span>' : ''}</td>
            <td class="mono" style="color:var(--text-muted);">${slash24}</td>
          </tr>
        `;
      }
      dom.cheatBody.innerHTML = rows;
    } else {
      dom.cheatHead.innerHTML = `
        <tr>
          <th>Prefix</th>
          <th>Host Bits</th>
          <th>Addresses</th>
          <th>/64 Subnets</th>
          <th>Typical Usage</th>
        </tr>
      `;
      dom.cheatBody.innerHTML = IPV6_CHEAT_PREFIXES.map((item) => {
        const total = 1n << BigInt(128 - item.p);
        const s64 = item.p <= 64 ? E.formatBigIntReadable(1n << BigInt(64 - item.p)) : '—';
        return `
          <tr class="clickable ${item.p === d.prefix ? 'active-row' : ''}" data-cheat-prefix="${item.p}">
            <td class="mono" style="font-weight:700;">/${item.p}</td>
            <td class="mono">${128 - item.p}</td>
            <td class="mono">${esc(E.formatBigIntReadable(total))} (2^${128 - item.p})</td>
            <td class="mono">${esc(s64)}</td>
            <td>${esc(item.note)}</td>
          </tr>
        `;
      }).join('');
    }

    dom.cheatBody.querySelectorAll('[data-cheat-prefix]').forEach((tr) => {
      tr.addEventListener('click', () => {
        const p = Number(tr.getAttribute('data-cheat-prefix'));
        if (state.version === 4) {
          state.v4Prefix = p;
          if (state.splitTargetPrefix < p) state.splitTargetPrefix = Math.min(32, p + 2);
        } else {
          state.v6Prefix = p;
          if (state.splitTargetPrefix < p) state.splitTargetPrefix = Math.min(128, p + 4);
        }
        state.splitOffset = 0;
        updateInputTextFromState();
        renderAll();
        showToast(`Applied prefix /${p}`);
      });
    });
  }

  // =========================================================================
  // TAB: BINARY STEP-BY-STEP MATH (IPv4)
  // =========================================================================
  function colorizeBinaryOctets(octets, prefix) {
    let idx = 0;
    return octets
      .map((oct) => {
        let out = '';
        for (let i = 0; i < 8; i++) {
          const cls = idx < prefix ? 'bin-net' : 'bin-host';
          out += `<span class="${cls}">${oct[i]}</span>`;
          idx++;
        }
        return out;
      })
      .join('.');
  }

  function renderMath(d) {
    if (d.version !== 4) {
      dom.mathContainer.innerHTML = '';
      return;
    }

    dom.mathContainer.innerHTML = `
      <div class="math-block">
        <h4>1. Network Address = <span class="badge badge-net">IP AND Mask</span></h4>
        <div class="math-row">
          <span class="label">IP Address</span>
          <span>${colorizeBinaryOctets(d.ipBinaryOctets, d.prefix)}</span>
          <span style="text-align:right;">${esc(d.ip)}</span>
        </div>
        <div class="math-row">
          <span class="label">AND Subnet Mask</span>
          <span>${colorizeBinaryOctets(d.maskBinaryOctets, d.prefix)}</span>
          <span style="text-align:right;">${esc(d.mask)}</span>
        </div>
        <div class="math-row result">
          <span class="label">Network Address</span>
          <span>${colorizeBinaryOctets(d.networkBinaryOctets, d.prefix)}</span>
          <span style="text-align:right; color:var(--net);">${esc(d.network)}</span>
        </div>
      </div>

      <div class="math-block">
        <h4>2. Broadcast Address = <span class="badge badge-warn">Network OR Wildcard</span></h4>
        <div class="math-row">
          <span class="label">Network Address</span>
          <span>${colorizeBinaryOctets(d.networkBinaryOctets, d.prefix)}</span>
          <span style="text-align:right;">${esc(d.network)}</span>
        </div>
        <div class="math-row">
          <span class="label">OR Wildcard Mask</span>
          <span>${colorizeBinaryOctets(d.wildcardBinaryOctets, d.prefix)}</span>
          <span style="text-align:right;">${esc(d.wildcard)}</span>
        </div>
        <div class="math-row result">
          <span class="label">${d.hasBroadcast ? 'Broadcast Address' : 'Last Address'}</span>
          <span>${colorizeBinaryOctets(d.broadcastBinaryOctets, d.prefix)}</span>
          <span style="text-align:right; color:var(--warn);">${esc(d.broadcast)}</span>
        </div>
      </div>

      <div class="math-block">
        <h4>3. Address &amp; Host Count Formula</h4>
        <p style="margin:0; font-size:13px; color:var(--text-secondary); line-height:1.8;">
          • Host bits = <span class="mono">32 - ${d.prefix} = <strong>${d.hostBits}</strong></span><br>
          • Total addresses = <span class="mono">2<sup>${d.hostBits}</sup> = <strong>${E.formatNumber(d.totalAddresses)}</strong></span><br>
          • Usable hosts = ${
            d.prefix === 32
              ? `<span class="mono"><strong>1</strong></span> (single host route /32)`
              : d.prefix === 31
                ? `<span class="mono"><strong>2</strong></span> (RFC 3021 point-to-point link — no broadcast address)`
                : `<span class="mono">2<sup>${d.hostBits}</sup> - 2 = ${E.formatNumber(d.totalAddresses)} - 2 = <strong>${E.formatNumber(d.usableHosts)}</strong></span> (excludes network &amp; broadcast addresses)`
          }
        </p>
      </div>
    `;
  }

  // =========================================================================
  // MAIN RENDER PIPELINE
  // =========================================================================
  function renderAll() {
    const d =
      state.version === 4
        ? E.calculateIPv4(state.v4IpInt, state.v4Prefix)
        : E.calculateIPv6(state.v6Big, state.v6Prefix, state.v6Zone);

    state.details = d;

    // Sync controls
    if (d.version === 4) {
      dom.v4PrefixSlider.value = String(d.prefix);
      dom.v4CidrPill.textContent = `/${d.prefix}`;
      dom.v4BitsSummary.textContent = `${d.prefix} net · ${d.hostBits} host`;
      dom.v4MaskSelect.value = String(d.prefix);
      dom.v4WildcardInput.value = d.wildcard;
    } else {
      dom.v6PrefixSlider.value = String(d.prefix);
      dom.v6CidrPill.textContent = `/${d.prefix}`;
      dom.v6BitsSummary.textContent = `${d.prefix} net · ${d.hostBits} interface`;
      if ([...dom.v6CommonSelect.options].some((o) => Number(o.value) === d.prefix)) {
        dom.v6CommonSelect.value = String(d.prefix);
      }
    }

    renderSummaryAndNotice(d);
    renderBitMap(d);
    renderDetailsGrid(d);
    renderSplitter(d);
    if (d.version === 4) {
      renderVlsmOutput();
      renderMath(d);
    }
    renderChecker();
    renderCheatSheet();
    syncUrlHash();
  }

  function switchTab(tabName) {
    state.activeTab = tabName;
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName);
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === `panel-${tabName}`);
    });
  }

  // =========================================================================
  // EVENT BINDINGS
  // =========================================================================
  function bindEvents() {
    // Version toggle
    dom.btnModeV4.addEventListener('click', () => {
      if (state.version === 4) return;
      state.version = 4;
      state.splitTargetPrefix = Math.min(32, state.v4Prefix + 2);
      state.splitOffset = 0;
      renderModeChrome();
      updateInputTextFromState();
      renderVlsmInputs();
      renderAll();
    });

    dom.btnModeV6.addEventListener('click', () => {
      if (state.version === 6) return;
      state.version = 6;
      state.splitTargetPrefix = Math.min(128, state.v6Prefix + 4);
      state.splitOffset = 0;
      renderModeChrome();
      updateInputTextFromState();
      renderAll();
    });

    // Theme
    dom.btnThemeToggle.addEventListener('click', () => {
      const cur = document.documentElement.getAttribute('data-theme');
      applyTheme(cur === 'dark' ? 'light' : 'dark');
    });

    // Share & Copy All
    dom.btnShareLink.addEventListener('click', () => {
      syncUrlHash();
      copyText(window.location.href, 'Shareable URL copied!');
    });

    dom.btnCopyReport.addEventListener('click', () => {
      copyText(E.buildTextSummary(state.details), 'Full subnet report copied!');
    });

    dom.btnCopyJson.addEventListener('click', () => {
      const d = state.details;
      const obj =
        d.version === 4
          ? {
              version: 4,
              enteredIp: d.ip,
              cidr: d.cidr,
              network: d.network,
              broadcast: d.hasBroadcast ? d.broadcast : null,
              firstUsable: d.firstUsable,
              lastUsable: d.lastUsable,
              mask: d.mask,
              wildcard: d.wildcard,
              prefix: d.prefix,
              totalAddresses: d.totalAddresses,
              usableHosts: d.usableHosts,
              class: d.classInfo.label,
              scope: d.scopeInfo.scope,
              rfc: d.scopeInfo.rfc,
              reversePtr: d.reversePtr,
            }
          : {
              version: 6,
              ip: d.ip,
              ipExpanded: d.ipExpanded,
              cidr: d.cidr,
              firstAddress: d.network,
              lastAddress: d.last,
              netmask: d.mask,
              wildcard: d.wildcard,
              prefix: d.prefix,
              totalAddresses: d.totalBig.toString(),
              subnets64: d.subnets64Exact,
              scope: d.scopeInfo.scope,
              rfc: d.scopeInfo.rfc,
              reversePtr: d.reversePtr,
            };
      copyText(JSON.stringify(obj, null, 2), 'Subnet JSON copied!');
    });

    dom.btnCopyMarkdown.addEventListener('click', () => {
      const d = state.details;
      const pairs =
        d.version === 4
          ? [
              ['CIDR', d.cidr],
              ['Entered IP', `${d.ip} (${d.ipRole})`],
              ['Network Address', d.network],
              ['Broadcast Address', d.hasBroadcast ? d.broadcast : 'N/A'],
              ['Usable Host Range', d.usableRange],
              ['Subnet Mask', d.mask],
              ['Wildcard Mask', d.wildcard],
              ['Total / Usable', `${E.formatNumber(d.totalAddresses)} / ${E.formatNumber(d.usableHosts)}`],
              ['Class / Scope', `${d.classInfo.label} · ${d.scopeInfo.scope}`],
            ]
          : [
              ['CIDR Prefix', d.cidr],
              ['Expanded IP', d.ipExpanded],
              ['First Address', d.network],
              ['Last Address', d.last],
              ['Total Addresses', `${d.totalFormatted} (${d.powerOfTwo})`],
              ['/64 Subnets', d.subnets64Formatted || 'N/A'],
              ['Scope', `${d.scopeInfo.scope} (${d.scopeInfo.rfc})`],
            ];
      const md = ['| Field | Value |', '| --- | --- |', ...pairs.map(([k, v]) => `| ${k} | \`${v}\` |`)].join('\n');
      copyText(md, 'Markdown table copied!');
    });

    // Main IP input
    dom.ipInput.addEventListener('input', () => {
      applyRawInput(dom.ipInput.value, false);
    });

    dom.ipInput.addEventListener('blur', () => {
      if (!dom.inputError.classList.contains('visible')) {
        updateInputTextFromState();
      }
    });

    dom.btnNormalize.addEventListener('click', () => {
      if (state.version === 4) {
        state.v4IpInt = state.details.networkInt;
      } else {
        state.v6Big = state.details.networkBig;
      }
      updateInputTextFromState();
      renderAll();
      showToast('Aligned to network address');
    });

    dom.btnRandomIp.addEventListener('click', () => {
      if (state.version === 4) {
        const templates = [
          () => [10, r(0, 255), r(0, 255), r(1, 254)],
          () => [172, r(16, 31), r(0, 255), r(1, 254)],
          () => [192, 168, r(0, 255), r(1, 254)],
          () => [r(1, 223), r(0, 255), r(0, 255), r(1, 254)],
        ];
        const oct = templates[r(0, templates.length - 1)]();
        state.v4IpInt = E.parseIPv4(oct.join('.'));
        state.v4Prefix = [16, 20, 22, 24, 25, 26, 27, 28, 30][r(0, 8)];
        state.splitTargetPrefix = Math.min(32, state.v4Prefix + 2);
        state.splitOffset = 0;
      } else {
        const h = () => r(0, 0xffff).toString(16);
        state.v6Big = E.parseIPv6(`2001:db8:${h()}:${h()}::${h()}`).value;
        state.v6Prefix = [32, 48, 56, 64, 80, 96, 112][r(0, 6)];
        state.splitTargetPrefix = Math.min(128, state.v6Prefix + 4);
        state.splitOffset = 0;
      }
      updateInputTextFromState();
      renderAll();
    });

    function r(min, max) {
      return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    // Prev / Next Subnet
    dom.btnPrevSubnet.addEventListener('click', () => {
      if (state.version === 4 && state.details.prevNetworkInt !== null) {
        state.v4IpInt = state.details.prevNetworkInt;
        updateInputTextFromState();
        renderAll();
      } else if (state.version === 6 && state.details.prevNetworkBig !== null) {
        state.v6Big = state.details.prevNetworkBig;
        updateInputTextFromState();
        renderAll();
      }
    });

    dom.btnNextSubnet.addEventListener('click', () => {
      if (state.version === 4 && state.details.nextNetworkInt !== null) {
        state.v4IpInt = state.details.nextNetworkInt;
        updateInputTextFromState();
        renderAll();
      } else if (state.version === 6 && state.details.nextNetworkBig !== null) {
        state.v6Big = state.details.nextNetworkBig;
        updateInputTextFromState();
        renderAll();
      }
    });

    // IPv4 controls
    dom.v4PrefixSlider.addEventListener('input', () => {
      state.v4Prefix = Number(dom.v4PrefixSlider.value);
      if (state.splitTargetPrefix < state.v4Prefix) state.splitTargetPrefix = Math.min(32, state.v4Prefix + 2);
      state.splitOffset = 0;
      updateInputTextFromState();
      renderAll();
    });

    dom.v4MaskSelect.addEventListener('change', () => {
      state.v4Prefix = Number(dom.v4MaskSelect.value);
      if (state.splitTargetPrefix < state.v4Prefix) state.splitTargetPrefix = Math.min(32, state.v4Prefix + 2);
      state.splitOffset = 0;
      updateInputTextFromState();
      renderAll();
    });

    dom.v4HostsNeeded.addEventListener('input', () => {
      const val = Number(dom.v4HostsNeeded.value);
      if (!val || val < 1) return;
      const p = E.smallestPrefixForHostsAllow31(val);
      state.v4Prefix = p;
      if (state.splitTargetPrefix < p) state.splitTargetPrefix = Math.min(32, p + 2);
      state.splitOffset = 0;
      updateInputTextFromState();
      renderAll();
    });

    // IPv6 controls
    dom.v6PrefixSlider.addEventListener('input', () => {
      state.v6Prefix = Number(dom.v6PrefixSlider.value);
      if (state.splitTargetPrefix < state.v6Prefix) state.splitTargetPrefix = Math.min(128, state.v6Prefix + 4);
      state.splitOffset = 0;
      updateInputTextFromState();
      renderAll();
    });

    dom.v6CommonSelect.addEventListener('change', () => {
      state.v6Prefix = Number(dom.v6CommonSelect.value);
      if (state.splitTargetPrefix < state.v6Prefix) state.splitTargetPrefix = Math.min(128, state.v6Prefix + 4);
      state.splitOffset = 0;
      updateInputTextFromState();
      renderAll();
    });

    // Tabs
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
    });

    // Splitter controls
    dom.splitTargetSelect.addEventListener('change', () => {
      state.splitTargetPrefix = Number(dom.splitTargetSelect.value);
      state.splitOffset = 0;
      renderSplitter(state.details);
    });

    dom.splitCountSelect.addEventListener('change', () => {
      state.splitTargetPrefix = Number(dom.splitCountSelect.value);
      state.splitOffset = 0;
      renderSplitter(state.details);
    });

    dom.splitFilterInput.addEventListener('input', () => {
      const idx = Math.max(1, Number(dom.splitFilterInput.value) || 1);
      state.splitOffset = Math.floor((idx - 1) / SPLIT_PAGE_SIZE) * SPLIT_PAGE_SIZE;
      renderSplitter(state.details);
    });

    dom.btnExportSplitCsv.addEventListener('click', exportSplitCsv);

    // VLSM controls
    dom.btnVlsmAdd.addEventListener('click', () => {
      state.vlsmReqs.push({ id: state.vlsmNextId++, name: `Subnet ${state.vlsmReqs.length + 1}`, hosts: 14 });
      renderVlsmInputs();
      renderVlsmOutput();
    });

    dom.vlsmAllow31.addEventListener('change', () => {
      state.vlsmAllow31 = dom.vlsmAllow31.checked;
      renderVlsmOutput();
    });

    dom.btnVlsmPreset.addEventListener('click', () => {
      state.vlsmReqs = [
        { id: state.vlsmNextId++, name: 'Guest Wi-Fi', hosts: 60 },
        { id: state.vlsmNextId++, name: 'Office LAN', hosts: 45 },
        { id: state.vlsmNextId++, name: 'Servers / DMZ', hosts: 20 },
        { id: state.vlsmNextId++, name: 'Management', hosts: 10 },
        { id: state.vlsmNextId++, name: 'WAN P2P Link', hosts: 2 },
      ];
      renderVlsmInputs();
      renderVlsmOutput();
    });

    dom.btnVlsmClear.addEventListener('click', () => {
      state.vlsmReqs = [];
      renderVlsmInputs();
      renderVlsmOutput();
    });

    // IP Checker controls
    dom.checkerInput.addEventListener('input', renderChecker);
    dom.btnCheckerSamples.addEventListener('click', () => {
      const d = state.details;
      if (d.version === 4) {
        const nextNet = d.nextNetworkInt !== null ? E.formatIPv4(d.nextNetworkInt) : '203.0.113.99';
        dom.checkerInput.value = [
          d.network,
          d.firstUsable,
          d.lastUsable,
          d.hasBroadcast ? d.broadcast : d.ip,
          nextNet,
          '8.8.8.8',
          '999.1.1.1',
        ].join('\n');
      } else {
        dom.checkerInput.value = [
          d.network,
          d.ip,
          d.last,
          '2001:db8:ffff::1',
          '::1',
          'invalid::ip::addr',
        ].join('\n');
      }
      renderChecker();
    });

    dom.btnCheckerClear.addEventListener('click', () => {
      dom.checkerInput.value = '';
      renderChecker();
    });
  }

  // =========================================================================
  // BOOT
  // =========================================================================
  initTheme();
  initMaskSelect();
  loadFromHash();
  renderModeChrome();
  updateInputTextFromState();
  renderVlsmInputs();
  bindEvents();
  renderAll();
})();
