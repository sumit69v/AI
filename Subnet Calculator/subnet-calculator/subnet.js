/**
 * Pure IPv4 & IPv6 Subnetting Math Engine
 * Zero external dependencies. Safe unsigned 32-bit math for IPv4
 * and exact BigInt 128-bit math for IPv6.
 */
(function (root) {
  'use strict';

  const IPV4_MAX = 0xffffffff;
  const IPV6_BITS = 128n;
  const IPV6_MASK_ALL = (1n << IPV6_BITS) - 1n;

  // =========================================================================
  // IPv4 HELPERS
  // =========================================================================

  function ipv4MaskFromPrefix(prefix) {
    if (prefix <= 0) return 0;
    if (prefix >= 32) return IPV4_MAX;
    return (IPV4_MAX << (32 - prefix)) >>> 0;
  }

  function ipv4PrefixFromMask(maskInt) {
    const m = maskInt >>> 0;
    for (let p = 0; p <= 32; p++) {
      if (ipv4MaskFromPrefix(p) === m) return p;
    }
    return null;
  }

  function parseIPv4(str) {
    if (typeof str !== 'string') return null;
    const trimmed = str.trim();
    const parts = trimmed.split('.');
    if (parts.length !== 4) return null;
    let num = 0;
    for (let i = 0; i < 4; i++) {
      if (!/^\d{1,3}$/.test(parts[i])) return null;
      const octet = Number(parts[i]);
      if (octet < 0 || octet > 255) return null;
      // Reject ambiguous leading zeros like 010 unless it is literally "0"
      if (parts[i].length > 1 && parts[i].startsWith('0')) return null;
      num = ((num << 8) | octet) >>> 0;
    }
    return num >>> 0;
  }

  function formatIPv4(intVal) {
    const u = intVal >>> 0;
    return [
      (u >>> 24) & 0xff,
      (u >>> 16) & 0xff,
      (u >>> 8) & 0xff,
      u & 0xff,
    ].join('.');
  }

  function ipv4ToBinaryOctets(intVal) {
    const u = intVal >>> 0;
    return [
      ((u >>> 24) & 0xff).toString(2).padStart(8, '0'),
      ((u >>> 16) & 0xff).toString(2).padStart(8, '0'),
      ((u >>> 8) & 0xff).toString(2).padStart(8, '0'),
      (u & 0xff).toString(2).padStart(8, '0'),
    ];
  }

  function ipv4ToHex(intVal) {
    return '0x' + (intVal >>> 0).toString(16).toUpperCase().padStart(8, '0');
  }

  function ipv4ToHexOctets(intVal) {
    const u = intVal >>> 0;
    return [
      ((u >>> 24) & 0xff).toString(16).toUpperCase().padStart(2, '0'),
      ((u >>> 16) & 0xff).toString(16).toUpperCase().padStart(2, '0'),
      ((u >>> 8) & 0xff).toString(16).toUpperCase().padStart(2, '0'),
      (u & 0xff).toString(16).toUpperCase().padStart(2, '0'),
    ];
  }

  function ipv4ReversePtr(intVal) {
    const parts = formatIPv4(intVal).split('.').reverse();
    return parts.join('.') + '.in-addr.arpa';
  }

  function ipv4ReverseZone(networkInt, prefix) {
    const octets = formatIPv4(networkInt).split('.');
    if (prefix >= 24) return octets.slice(0, 3).reverse().join('.') + '.in-addr.arpa';
    if (prefix >= 16) return octets.slice(0, 2).reverse().join('.') + '.in-addr.arpa';
    if (prefix >= 8) return octets.slice(0, 1).join('.') + '.in-addr.arpa';
    return 'in-addr.arpa';
  }

  function getIPv4ClassInfo(intVal) {
    const first = (intVal >>> 24) & 0xff;
    if (first <= 127) {
      return {
        letter: 'A',
        label: 'Class A',
        defaultPrefix: 8,
        defaultMask: '255.0.0.0',
        range: '0.0.0.0 – 127.255.255.255',
      };
    }
    if (first <= 191) {
      return {
        letter: 'B',
        label: 'Class B',
        defaultPrefix: 16,
        defaultMask: '255.255.0.0',
        range: '128.0.0.0 – 191.255.255.255',
      };
    }
    if (first <= 223) {
      return {
        letter: 'C',
        label: 'Class C',
        defaultPrefix: 24,
        defaultMask: '255.255.255.0',
        range: '192.0.0.0 – 223.255.255.255',
      };
    }
    if (first <= 239) {
      return {
        letter: 'D',
        label: 'Class D (Multicast)',
        defaultPrefix: null,
        defaultMask: 'N/A',
        range: '224.0.0.0 – 239.255.255.255',
      };
    }
    return {
      letter: 'E',
      label: 'Class E (Reserved)',
      defaultPrefix: null,
      defaultMask: 'N/A',
      range: '240.0.0.0 – 255.255.255.255',
    };
  }

  const IPV4_SPECIAL_RANGES = [
    { net: '0.0.0.0', prefix: 8, scope: 'Unspecified / This Network', rfc: 'RFC 1122', badge: 'reserved', private: false },
    { net: '10.0.0.0', prefix: 8, scope: 'Private Network', rfc: 'RFC 1918', badge: 'private', private: true },
    { net: '100.64.0.0', prefix: 10, scope: 'Carrier-Grade NAT (Shared)', rfc: 'RFC 6598', badge: 'shared', private: true },
    { net: '127.0.0.0', prefix: 8, scope: 'Loopback', rfc: 'RFC 1122', badge: 'loopback', private: false },
    { net: '169.254.0.0', prefix: 16, scope: 'Link-Local (APIPA)', rfc: 'RFC 3927', badge: 'linklocal', private: false },
    { net: '172.16.0.0', prefix: 12, scope: 'Private Network', rfc: 'RFC 1918', badge: 'private', private: true },
    { net: '192.0.0.0', prefix: 24, scope: 'IETF Protocol Assignments', rfc: 'RFC 6890', badge: 'reserved', private: false },
    { net: '192.0.2.0', prefix: 24, scope: 'Documentation (TEST-NET-1)', rfc: 'RFC 5737', badge: 'doc', private: false },
    { net: '192.88.99.0', prefix: 24, scope: '6to4 Relay Anycast (Deprecated)', rfc: 'RFC 7526', badge: 'reserved', private: false },
    { net: '192.168.0.0', prefix: 16, scope: 'Private Network', rfc: 'RFC 1918', badge: 'private', private: true },
    { net: '198.18.0.0', prefix: 15, scope: 'Benchmarking', rfc: 'RFC 2544', badge: 'reserved', private: false },
    { net: '198.51.100.0', prefix: 24, scope: 'Documentation (TEST-NET-2)', rfc: 'RFC 5737', badge: 'doc', private: false },
    { net: '203.0.113.0', prefix: 24, scope: 'Documentation (TEST-NET-3)', rfc: 'RFC 5737', badge: 'doc', private: false },
    { net: '224.0.0.0', prefix: 4, scope: 'Multicast', rfc: 'RFC 5771', badge: 'multicast', private: false },
    { net: '255.255.255.255', prefix: 32, scope: 'Limited Broadcast', rfc: 'RFC 919', badge: 'reserved', private: false },
    { net: '240.0.0.0', prefix: 4, scope: 'Reserved (Future Use)', rfc: 'RFC 1112', badge: 'reserved', private: false },
  ].map((r) => ({
    ...r,
    netInt: parseIPv4(r.net),
    maskInt: ipv4MaskFromPrefix(r.prefix),
  }));

  function getIPv4Scope(intVal) {
    const u = intVal >>> 0;
    for (const r of IPV4_SPECIAL_RANGES) {
      if (((u & r.maskInt) >>> 0) === r.netInt) {
        return { scope: r.scope, rfc: r.rfc, badge: r.badge, isPrivate: r.private };
      }
    }
    return { scope: 'Public (Globally Routable)', rfc: 'Global Unicast', badge: 'public', isPrivate: false };
  }

  /**
   * Parses flexible IPv4 input:
   *  - "192.168.1.10/24"
   *  - "192.168.1.10/255.255.255.0"
   *  - "192.168.1.10 255.255.255.0"
   *  - "192.168.1.10" (uses fallbackPrefix)
   */
  function parseIPv4Input(raw, fallbackPrefix = 24) {
    if (typeof raw !== 'string') return { ok: false, error: 'Enter an IPv4 address.' };
    const clean = raw.trim().replace(/\s+/g, ' ');
    if (!clean) return { ok: false, error: 'Enter an IPv4 address.' };

    let ipPart = clean;
    let maskPart = null;

    if (clean.includes('/')) {
      const idx = clean.indexOf('/');
      ipPart = clean.slice(0, idx).trim();
      maskPart = clean.slice(idx + 1).trim();
      if (maskPart === '') return { ok: false, error: 'Missing prefix length or mask after "/".' };
    } else if (clean.includes(' ')) {
      const parts = clean.split(' ');
      if (parts.length !== 2) return { ok: false, error: 'Invalid format. Try 192.168.1.0/24 or 192.168.1.0 255.255.255.0.' };
      ipPart = parts[0];
      maskPart = parts[1];
    }

    const ipInt = parseIPv4(ipPart);
    if (ipInt === null) {
      return { ok: false, error: `"${ipPart}" is not a valid IPv4 address (4 octets, 0–255).` };
    }

    let prefix = fallbackPrefix;
    if (maskPart !== null) {
      if (/^\d{1,2}$/.test(maskPart)) {
        const p = Number(maskPart);
        if (p < 0 || p > 32) {
          return { ok: false, error: 'IPv4 CIDR prefix must be between /0 and /32.' };
        }
        prefix = p;
      } else {
        const mInt = parseIPv4(maskPart);
        if (mInt === null) {
          return { ok: false, error: `"${maskPart}" is not a valid CIDR prefix (/0–/32) or subnet mask.` };
        }
        const p = ipv4PrefixFromMask(mInt);
        if (p === null) {
          return { ok: false, error: `"${maskPart}" is not a contiguous subnet mask.` };
        }
        prefix = p;
      }
    }

    return { ok: true, ipInt, prefix };
  }

  function smallestPrefixForHosts(requiredHosts) {
    const n = Math.max(1, Math.floor(Number(requiredHosts) || 1));
    if (n === 1) return 32;
    if (n === 2) return 30; // Default traditional usable hosts (/31 is special RFC 3021 P2P)
    for (let p = 30; p >= 0; p--) {
      const usable = Math.pow(2, 32 - p) - 2;
      if (usable >= n) return p;
    }
    return 0;
  }

  function smallestPrefixForHostsAllow31(requiredHosts) {
    const n = Math.max(1, Math.floor(Number(requiredHosts) || 1));
    if (n === 1) return 32;
    if (n === 2) return 31;
    return smallestPrefixForHosts(n);
  }

  function calculateIPv4(ipInt, prefix) {
    const ip = ipInt >>> 0;
    const p = Math.max(0, Math.min(32, Math.floor(prefix)));
    const mask = ipv4MaskFromPrefix(p);
    const wildcard = (~mask) >>> 0;
    const network = (ip & mask) >>> 0;
    const broadcast = (network | wildcard) >>> 0;
    const hostBits = 32 - p;
    const totalAddresses = Math.pow(2, hostBits);

    let usableHosts;
    let firstUsableInt;
    let lastUsableInt;
    let specialNote = null;
    let hasBroadcast = true;

    if (p === 32) {
      usableHosts = 1;
      firstUsableInt = network;
      lastUsableInt = network;
      hasBroadcast = false;
      specialNote = 'Single host route (/32). Network, usable host, and target address are identical.';
    } else if (p === 31) {
      usableHosts = 2;
      firstUsableInt = network;
      lastUsableInt = broadcast;
      hasBroadcast = false;
      specialNote = 'Point-to-point link (RFC 3021). Both addresses are usable with no dedicated broadcast address.';
    } else {
      usableHosts = totalAddresses - 2;
      firstUsableInt = (network + 1) >>> 0;
      lastUsableInt = (broadcast - 1) >>> 0;
    }

    const classInfo = getIPv4ClassInfo(ip);
    const scopeInfo = getIPv4Scope(ip);
    const borrowedBits =
      classInfo.defaultPrefix !== null && p > classInfo.defaultPrefix
        ? p - classInfo.defaultPrefix
        : 0;
    const subnetsFromClass =
      classInfo.defaultPrefix !== null && p >= classInfo.defaultPrefix
        ? Math.pow(2, p - classInfo.defaultPrefix)
        : null;
    const supernetBlocks =
      classInfo.defaultPrefix !== null && p < classInfo.defaultPrefix
        ? Math.pow(2, classInfo.defaultPrefix - p)
        : null;

    // Role of entered IP inside the subnet
    let ipRole = 'Usable Host';
    if (p === 32) ipRole = 'Host Route';
    else if (p === 31) ipRole = ip === network ? 'P2P Endpoint A' : 'P2P Endpoint B';
    else if (ip === network) ipRole = 'Network Address';
    else if (ip === broadcast) ipRole = 'Broadcast Address';

    const hostOffset = BigInt(ip) - BigInt(network);

    // Neighbor subnets
    const blockSize = totalAddresses;
    const prevNetworkInt = network >= blockSize ? (network - blockSize) >>> 0 : null;
    const nextNetworkInt = network + blockSize <= IPV4_MAX ? (network + blockSize) >>> 0 : null;

    return {
      version: 4,
      ipInt: ip,
      ip: formatIPv4(ip),
      prefix: p,
      cidr: `${formatIPv4(network)}/${p}`,
      enteredCidr: `${formatIPv4(ip)}/${p}`,
      ipRole,
      hostOffset: hostOffset.toString(),
      maskInt: mask,
      mask: formatIPv4(mask),
      wildcardInt: wildcard,
      wildcard: formatIPv4(wildcard),
      networkInt: network,
      network: formatIPv4(network),
      broadcastInt: broadcast,
      broadcast: hasBroadcast ? formatIPv4(broadcast) : formatIPv4(broadcast),
      hasBroadcast,
      firstUsableInt,
      firstUsable: formatIPv4(firstUsableInt),
      lastUsableInt,
      lastUsable: formatIPv4(lastUsableInt),
      usableRange: p === 32 ? formatIPv4(firstUsableInt) : `${formatIPv4(firstUsableInt)} – ${formatIPv4(lastUsableInt)}`,
      networkBits: p,
      hostBits,
      borrowedBits,
      totalAddresses,
      usableHosts,
      specialNote,
      classInfo,
      scopeInfo,
      subnetsFromClass,
      supernetBlocks,
      ipBinaryOctets: ipv4ToBinaryOctets(ip),
      maskBinaryOctets: ipv4ToBinaryOctets(mask),
      wildcardBinaryOctets: ipv4ToBinaryOctets(wildcard),
      networkBinaryOctets: ipv4ToBinaryOctets(network),
      broadcastBinaryOctets: ipv4ToBinaryOctets(broadcast),
      ipHex: ipv4ToHex(ip),
      ipHexOctets: ipv4ToHexOctets(ip),
      networkHex: ipv4ToHex(network),
      broadcastHex: ipv4ToHex(broadcast),
      ipDecimal: ip.toString(10),
      networkDecimal: network.toString(10),
      reversePtr: ipv4ReversePtr(ip),
      reverseZone: ipv4ReverseZone(network, p),
      prevNetworkInt,
      nextNetworkInt,
      isCanonicalNetwork: ip === network,
      isSupernet: supernetBlocks !== null,
      inSubnetPercent:
        totalAddresses > 1 ? ((Number(hostOffset) / (totalAddresses - 1)) * 100) : 100,
    };
  }

  /**
   * Generate a slice (page) of child subnets when splitting an IPv4 network.
   * Runs in O(limit) even if total subnets is millions.
   */
  function getIPv4SubnetSlice(networkInt, parentPrefix, targetPrefix, offset = 0, limit = 50) {
    const p = Math.max(0, Math.min(32, parentPrefix));
    const t = Math.max(p, Math.min(32, targetPrefix));
    const count = Math.pow(2, t - p);
    const step = Math.pow(2, 32 - t);
    const baseNet = (networkInt & ipv4MaskFromPrefix(p)) >>> 0;
    const start = Math.max(0, Math.min(offset, count));
    const end = Math.min(count, start + limit);
    const rows = [];

    for (let i = start; i < end; i++) {
      const subNet = (baseNet + i * step) >>> 0;
      const d = calculateIPv4(subNet, t);
      rows.push({
        index: i + 1,
        cidr: d.cidr,
        network: d.network,
        networkInt: d.networkInt,
        mask: d.mask,
        prefix: t,
        firstUsable: d.firstUsable,
        lastUsable: d.lastUsable,
        usableRange: d.usableRange,
        broadcast: d.hasBroadcast ? d.broadcast : 'N/A',
        broadcastRaw: d.broadcast,
        totalAddresses: d.totalAddresses,
        usableHosts: d.usableHosts,
      });
    }

    return {
      totalSubnets: count,
      parentPrefix: p,
      targetPrefix: t,
      hostsPerSubnet: t === 32 ? 1 : t === 31 ? 2 : step - 2,
      addressesPerSubnet: step,
      offset: start,
      limit,
      rows,
    };
  }

  /**
   * VLSM (Variable Length Subnet Mask) Allocator for IPv4.
   * Sorts requests largest-first, allocates tightly aligned CIDR blocks,
   * and returns remaining unallocated free blocks.
   */
  function allocateVLSM(baseNetworkInt, basePrefix, requirements, allow31 = true) {
    const mask = ipv4MaskFromPrefix(basePrefix);
    const baseStart = (baseNetworkInt & mask) >>> 0;
    const baseSize = Math.pow(2, 32 - basePrefix);
    const baseEnd = baseStart + baseSize; // exclusive

    const cleanReqs = requirements
      .map((r, idx) => ({
        id: r.id ?? idx,
        name: (r.name || `Subnet ${idx + 1}`).trim(),
        hosts: Math.max(1, Math.floor(Number(r.hosts) || 0)),
        originalIndex: idx,
      }))
      .filter((r) => r.hosts > 0);

    // Sort descending by required hosts so larger blocks align naturally
    const sorted = [...cleanReqs].sort((a, b) => b.hosts - a.hosts || a.originalIndex - b.originalIndex);

    let cursor = baseStart;
    const allocations = [];
    const overflow = [];

    for (const req of sorted) {
      const prefix = allow31
        ? smallestPrefixForHostsAllow31(req.hosts)
        : smallestPrefixForHosts(req.hosts);
      const blockSize = Math.pow(2, 32 - prefix);

      // Align cursor upward to multiple of blockSize
      const remainder = cursor % blockSize;
      if (remainder !== 0) {
        cursor += blockSize - remainder;
      }

      if (cursor + blockSize > baseEnd) {
        overflow.push({
          ...req,
          neededPrefix: prefix,
          neededSize: blockSize,
        });
        continue;
      }

      const d = calculateIPv4(cursor >>> 0, prefix);
      const efficiency = req.hosts > 0 ? Math.min(100, (req.hosts / d.usableHosts) * 100) : 0;

      allocations.push({
        ...req,
        cidr: d.cidr,
        network: d.network,
        networkInt: d.networkInt,
        prefix,
        mask: d.mask,
        wildcard: d.wildcard,
        firstUsable: d.firstUsable,
        lastUsable: d.lastUsable,
        usableRange: d.usableRange,
        broadcast: d.hasBroadcast ? d.broadcast : 'N/A',
        totalAddresses: d.totalAddresses,
        usableHosts: d.usableHosts,
        wastedUsable: Math.max(0, d.usableHosts - req.hosts),
        efficiency,
        blockStart: cursor,
        blockEnd: cursor + blockSize,
      });

      cursor += blockSize;
    }

    // Compute remaining free CIDR blocks (exact binary decomposition of [cursor, baseEnd))
    const freeBlocks = [];
    let fCursor = cursor;
    while (fCursor < baseEnd) {
      let maxSize = 1;
      while (maxSize * 2 <= baseEnd - fCursor && (fCursor % (maxSize * 2)) === 0) {
        maxSize *= 2;
      }
      const p = 32 - Math.round(Math.log2(maxSize));
      const d = calculateIPv4(fCursor >>> 0, p);
      freeBlocks.push({
        cidr: d.cidr,
        network: d.network,
        networkInt: d.networkInt,
        prefix: p,
        totalAddresses: maxSize,
        usableHosts: d.usableHosts,
      });
      fCursor += maxSize;
    }

    const totalAllocatedAddresses = allocations.reduce((s, a) => s + a.totalAddresses, 0);
    const totalRequestedHosts = cleanReqs.reduce((s, r) => s + r.hosts, 0);
    const totalUsableAllocated = allocations.reduce((s, a) => s + a.usableHosts, 0);

    return {
      baseCidr: `${formatIPv4(baseStart)}/${basePrefix}`,
      baseSize,
      totalRequestedHosts,
      totalAllocatedAddresses,
      totalUsableAllocated,
      remainingAddresses: baseSize - totalAllocatedAddresses,
      utilizationPercent: baseSize > 0 ? (totalAllocatedAddresses / baseSize) * 100 : 0,
      allocations,
      overflow,
      freeBlocks,
      ok: overflow.length === 0,
    };
  }

  // =========================================================================
  // IPv6 HELPERS (Exact 128-bit BigInt)
  // =========================================================================

  function ipv6MaskFromPrefix(prefix) {
    if (prefix <= 0) return 0n;
    if (prefix >= 128) return IPV6_MASK_ALL;
    const hostBits = BigInt(128 - prefix);
    return (IPV6_MASK_ALL << hostBits) & IPV6_MASK_ALL;
  }

  function parseIPv6(raw) {
    if (typeof raw !== 'string') return null;
    let s = raw.trim().toLowerCase();
    if (!s) return null;

    // Strip optional zone ID (e.g., %eth0)
    let zone = null;
    const zoneIdx = s.indexOf('%');
    if (zoneIdx !== -1) {
      zone = s.slice(zoneIdx + 1);
      s = s.slice(0, zoneIdx);
    }

    // Handle embedded IPv4 tail (e.g., ::ffff:192.0.2.128)
    if (s.includes('.')) {
      const lastColon = s.lastIndexOf(':');
      if (lastColon === -1) return null;
      const v4Part = s.slice(lastColon + 1);
      const v4Int = parseIPv4(v4Part);
      if (v4Int === null) return null;
      const hi = ((v4Int >>> 16) & 0xffff).toString(16);
      const lo = (v4Int & 0xffff).toString(16);
      s = s.slice(0, lastColon + 1) + `${hi}:${lo}`;
    }

    if (!/^[0-9a-f:]+$/.test(s)) return null;
    const doubleColonCount = (s.match(/::/g) || []).length;
    if (doubleColonCount > 1) return null;
    if (s.includes(':::')) return null;

    let groups;
    if (doubleColonCount === 1) {
      const [leftStr, rightStr] = s.split('::');
      const left = leftStr ? leftStr.split(':') : [];
      const right = rightStr ? rightStr.split(':') : [];
      const missing = 8 - (left.length + right.length);
      if (missing < 1) return null;
      groups = [...left, ...Array(missing).fill('0'), ...right];
    } else {
      groups = s.split(':');
      if (groups.length !== 8) return null;
    }

    let val = 0n;
    for (const g of groups) {
      if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
      val = (val << 16n) | BigInt('0x' + g);
    }

    return { value: val, zone };
  }

  function ipv6ToGroups(valBig) {
    const groups = [];
    for (let i = 7; i >= 0; i--) {
      groups.push(Number((valBig >> BigInt(i * 16)) & 0xffffn));
    }
    return groups;
  }

  function formatIPv6Expanded(valBig) {
    return ipv6ToGroups(valBig)
      .map((g) => g.toString(16).padStart(4, '0'))
      .join(':');
  }

  /** RFC 5952 canonical compressed IPv6 representation */
  function formatIPv6Compressed(valBig) {
    const groups = ipv6ToGroups(valBig);
    let bestStart = -1;
    let bestLen = 0;
    let curStart = -1;
    let curLen = 0;

    for (let i = 0; i < 8; i++) {
      if (groups[i] === 0) {
        if (curStart === -1) curStart = i;
        curLen++;
        if (curLen > bestLen) {
          bestStart = curStart;
          bestLen = curLen;
        }
      } else {
        curStart = -1;
        curLen = 0;
      }
    }

    const hex = groups.map((g) => g.toString(16));
    if (bestLen >= 2) {
      const left = hex.slice(0, bestStart).join(':');
      const right = hex.slice(bestStart + bestLen).join(':');
      return `${left}::${right}`;
    }
    return hex.join(':');
  }

  function ipv6ToBinaryGroups(valBig) {
    return ipv6ToGroups(valBig).map((g) => g.toString(2).padStart(16, '0'));
  }

  function ipv6ReversePtr(valBig) {
    const nibbles = ipv6ToGroups(valBig)
      .map((g) => g.toString(16).padStart(4, '0'))
      .join('')
      .split('')
      .reverse();
    return nibbles.join('.') + '.ip6.arpa';
  }

  const IPV6_SPECIAL_RANGES = [
    { net: '::', prefix: 128, scope: 'Unspecified Address', rfc: 'RFC 4291', badge: 'reserved' },
    { net: '::1', prefix: 128, scope: 'Loopback Address', rfc: 'RFC 4291', badge: 'loopback' },
    { net: '::ffff:0:0', prefix: 96, scope: 'IPv4-Mapped IPv6', rfc: 'RFC 4291', badge: 'shared' },
    { net: '64:ff9b::', prefix: 96, scope: 'IPv4/IPv6 Translation (NAT64)', rfc: 'RFC 6052', badge: 'shared' },
    { net: '100::', prefix: 64, scope: 'Discard-Only Address Block', rfc: 'RFC 6666', badge: 'reserved' },
    { net: '2001:db8::', prefix: 32, scope: 'Documentation', rfc: 'RFC 3849', badge: 'doc' },
    { net: '2001:2::', prefix: 48, scope: 'Benchmarking', rfc: 'RFC 5180', badge: 'reserved' },
    { net: '2002::', prefix: 16, scope: '6to4 (Deprecated)', rfc: 'RFC 3056', badge: 'reserved' },
    { net: 'fc00::', prefix: 7, scope: 'Unique Local Address (ULA)', rfc: 'RFC 4193', badge: 'private' },
    { net: 'fe80::', prefix: 10, scope: 'Link-Local Unicast', rfc: 'RFC 4291', badge: 'linklocal' },
    { net: 'ff00::', prefix: 8, scope: 'Multicast', rfc: 'RFC 4291', badge: 'multicast' },
    { net: '2000::', prefix: 3, scope: 'Global Unicast', rfc: 'RFC 4291', badge: 'public' },
  ].map((r) => ({
    ...r,
    netBig: parseIPv6(r.net).value,
    maskBig: ipv6MaskFromPrefix(r.prefix),
  }));

  function getIPv6Scope(valBig) {
    for (const r of IPV6_SPECIAL_RANGES) {
      if ((valBig & r.maskBig) === r.netBig) {
        return { scope: r.scope, rfc: r.rfc, badge: r.badge };
      }
    }
    return { scope: 'Reserved / Unassigned', rfc: 'IANA', badge: 'reserved' };
  }

  function formatBigIntReadable(n) {
    const s = n.toString();
    if (s.length <= 15) {
      return s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }
    const lead = s.slice(0, 1) + '.' + s.slice(1, 4);
    return `${lead} × 10^${s.length - 1}`;
  }

  function parseIPv6Input(raw, fallbackPrefix = 64) {
    if (typeof raw !== 'string') return { ok: false, error: 'Enter an IPv6 address.' };
    const clean = raw.trim();
    if (!clean) return { ok: false, error: 'Enter an IPv6 address.' };

    let ipPart = clean;
    let prefix = fallbackPrefix;
    if (clean.includes('/')) {
      const idx = clean.indexOf('/');
      ipPart = clean.slice(0, idx).trim();
      const pPart = clean.slice(idx + 1).trim();
      if (!/^\d{1,3}$/.test(pPart)) {
        return { ok: false, error: 'IPv6 CIDR prefix must be a number between /0 and /128.' };
      }
      prefix = Number(pPart);
      if (prefix < 0 || prefix > 128) {
        return { ok: false, error: 'IPv6 CIDR prefix must be between /0 and /128.' };
      }
    }

    const parsed = parseIPv6(ipPart);
    if (!parsed) {
      return { ok: false, error: `"${ipPart}" is not a valid IPv6 address.` };
    }

    return { ok: true, valueBig: parsed.value, zone: parsed.zone, prefix };
  }

  function calculateIPv6(valBig, prefix, zone = null) {
    const p = Math.max(0, Math.min(128, Math.floor(prefix)));
    const maskBig = ipv6MaskFromPrefix(p);
    const wildcardBig = (~maskBig) & IPV6_MASK_ALL;
    const networkBig = valBig & maskBig;
    const lastBig = networkBig | wildcardBig;
    const hostBits = 128 - p;
    const totalBig = 1n << BigInt(hostBits);
    const subnets64 = p <= 64 ? 1n << BigInt(64 - p) : null;
    const subnets56 = p <= 56 ? 1n << BigInt(56 - p) : null;

    const blockSize = totalBig;
    const prevNetworkBig = networkBig >= blockSize ? networkBig - blockSize : null;
    const nextNetworkBig = networkBig + blockSize <= IPV6_MASK_ALL ? networkBig + blockSize : null;

    const scopeInfo = getIPv6Scope(valBig);

    let specialNote = null;
    if (p === 128) {
      specialNote = 'Single host prefix (/128). Identifies a single interface.';
    } else if (p === 127) {
      specialNote = 'Point-to-point link prefix (RFC 6164). Both addresses are usable.';
    } else if (p === 64) {
      specialNote = 'Standard IPv6 LAN subnet size (/64) supporting SLAAC auto-configuration.';
    }

    return {
      version: 6,
      valueBig: valBig,
      zone,
      prefix: p,
      ip: formatIPv6Compressed(valBig),
      ipExpanded: formatIPv6Expanded(valBig),
      cidr: `${formatIPv6Compressed(networkBig)}/${p}`,
      cidrExpanded: `${formatIPv6Expanded(networkBig)}/${p}`,
      networkBig,
      network: formatIPv6Compressed(networkBig),
      networkExpanded: formatIPv6Expanded(networkBig),
      lastBig,
      last: formatIPv6Compressed(lastBig),
      lastExpanded: formatIPv6Expanded(lastBig),
      maskBig,
      mask: formatIPv6Expanded(maskBig),
      maskCompressed: formatIPv6Compressed(maskBig),
      wildcardBig,
      wildcard: formatIPv6Expanded(wildcardBig),
      networkBits: p,
      hostBits,
      totalBig,
      totalExact: totalBig.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','),
      totalFormatted: formatBigIntReadable(totalBig),
      powerOfTwo: `2^${hostBits}`,
      subnets64Exact: subnets64 !== null ? subnets64.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',') : null,
      subnets64Formatted: subnets64 !== null ? formatBigIntReadable(subnets64) : null,
      subnets56Formatted: subnets56 !== null ? formatBigIntReadable(subnets56) : null,
      hexInteger: '0x' + valBig.toString(16).toUpperCase().padStart(32, '0'),
      decimalInteger: valBig.toString(10),
      binaryGroups: ipv6ToBinaryGroups(valBig),
      hextets: ipv6ToGroups(valBig).map((g) => g.toString(16).padStart(4, '0')),
      networkHextets: ipv6ToGroups(networkBig).map((g) => g.toString(16).padStart(4, '0')),
      reversePtr: ipv6ReversePtr(valBig),
      scopeInfo,
      specialNote,
      prevNetworkBig,
      nextNetworkBig,
      isCanonicalNetwork: valBig === networkBig,
    };
  }

  function getIPv6SubnetSlice(networkBig, parentPrefix, targetPrefix, offset = 0, limit = 50) {
    const p = Math.max(0, Math.min(128, parentPrefix));
    const t = Math.max(p, Math.min(128, targetPrefix));
    const totalSubnetsBig = 1n << BigInt(t - p);
    const stepBig = 1n << BigInt(128 - t);
    const baseNet = networkBig & ipv6MaskFromPrefix(p);
    const startBig = BigInt(Math.max(0, offset));
    const limitBig = BigInt(limit);
    const endBig = startBig + limitBig > totalSubnetsBig ? totalSubnetsBig : startBig + limitBig;
    const rows = [];

    for (let i = startBig; i < endBig; i++) {
      const subNet = baseNet + i * stepBig;
      const last = subNet | (stepBig - 1n);
      rows.push({
        index: (i + 1n).toString(),
        cidr: `${formatIPv6Compressed(subNet)}/${t}`,
        network: formatIPv6Compressed(subNet),
        networkBig: subNet,
        prefix: t,
        firstUsable: formatIPv6Compressed(subNet),
        lastUsable: formatIPv6Compressed(last),
        usableRange: t === 128 ? formatIPv6Compressed(subNet) : `${formatIPv6Compressed(subNet)} – ${formatIPv6Compressed(last)}`,
        totalFormatted: formatBigIntReadable(stepBig),
        powerOfTwo: `2^${128 - t}`,
      });
    }

    return {
      totalSubnetsBig,
      totalSubnetsFormatted: formatBigIntReadable(totalSubnetsBig),
      parentPrefix: p,
      targetPrefix: t,
      stepFormatted: formatBigIntReadable(stepBig),
      powerOfTwoPerSubnet: `2^${128 - t}`,
      offset,
      limit,
      rows,
    };
  }

  function checkIPInIPv4Subnet(candidateStr, networkInt, prefix) {
    const parsed = parseIPv4(candidateStr);
    if (parsed === null) {
      return { valid: false, input: candidateStr, error: 'Invalid IPv4 address' };
    }
    const mask = ipv4MaskFromPrefix(prefix);
    const net = (networkInt & mask) >>> 0;
    const bcast = (net | ((~mask) >>> 0)) >>> 0;
    const inSubnet = ((parsed & mask) >>> 0) === net;
    let role = 'Outside subnet';
    if (inSubnet) {
      if (prefix === 32) role = 'Host Route (Exact Match)';
      else if (prefix === 31) role = parsed === net ? 'P2P Endpoint A' : 'P2P Endpoint B';
      else if (parsed === net) role = 'Network Address';
      else if (parsed === bcast) role = 'Broadcast Address';
      else role = 'Usable Host';
    }
    return {
      valid: true,
      input: candidateStr.trim(),
      ip: formatIPv4(parsed),
      inSubnet,
      role,
      offset: inSubnet ? (BigInt(parsed) - BigInt(net)).toString() : null,
      cidr: `${formatIPv4(net)}/${prefix}`,
    };
  }

  function checkIPInIPv6Subnet(candidateStr, networkBig, prefix) {
    const parsed = parseIPv6(candidateStr);
    if (!parsed) {
      return { valid: false, input: candidateStr, error: 'Invalid IPv6 address' };
    }
    const mask = ipv6MaskFromPrefix(prefix);
    const net = networkBig & mask;
    const last = net | ((~mask) & IPV6_MASK_ALL);
    const inSubnet = (parsed.value & mask) === net;
    let role = 'Outside prefix';
    if (inSubnet) {
      if (prefix === 128) role = 'Exact Match (/128)';
      else if (parsed.value === net) role = 'Prefix / First Address';
      else if (parsed.value === last) role = 'Last Address in Prefix';
      else role = 'Within Prefix';
    }
    return {
      valid: true,
      input: candidateStr.trim(),
      ip: formatIPv6Compressed(parsed.value),
      inSubnet,
      role,
      offset: inSubnet ? formatBigIntReadable(parsed.value - net) : null,
      cidr: `${formatIPv6Compressed(net)}/${prefix}`,
    };
  }

  function formatNumber(n) {
    if (typeof n === 'bigint') return formatBigIntReadable(n);
    return Number(n).toLocaleString('en-US');
  }

  function buildTextSummary(details) {
    if (details.version === 4) {
      return [
        `IPv4 Subnet Details — ${details.cidr}`,
        `────────────────────────────────────────`,
        `Entered IP:         ${details.ip} (${details.ipRole})`,
        `CIDR Notation:      ${details.cidr}`,
        `Network Address:    ${details.network}`,
        `Broadcast Address:  ${details.hasBroadcast ? details.broadcast : 'N/A (' + (details.prefix === 31 ? 'RFC 3021' : 'Host Route') + ')'}`,
        `Usable Host Range:  ${details.usableRange}`,
        `Total Addresses:    ${formatNumber(details.totalAddresses)}`,
        `Usable Hosts:       ${formatNumber(details.usableHosts)}`,
        `Subnet Mask:        ${details.mask} (/${details.prefix})`,
        `Wildcard Mask:      ${details.wildcard}`,
        `Network Class:      ${details.classInfo.label} (Default: ${details.classInfo.defaultMask})`,
        `Address Scope:      ${details.scopeInfo.scope} (${details.scopeInfo.rfc})`,
        `Binary IP:          ${details.ipBinaryOctets.join('.')}`,
        `Binary Netmask:     ${details.maskBinaryOctets.join('.')}`,
        `Binary Network:     ${details.networkBinaryOctets.join('.')}`,
        `Binary Broadcast:   ${details.broadcastBinaryOctets.join('.')}`,
        `Hex IP / Network:   ${details.ipHex} / ${details.networkHex}`,
        `Decimal Integer:    ${details.ipDecimal}`,
        `Reverse DNS (PTR):  ${details.reversePtr}`,
      ].join('\n');
    } else {
      return [
        `IPv6 Subnet Details — ${details.cidr}`,
        `────────────────────────────────────────`,
        `Entered IP:         ${details.ip}`,
        `Expanded IP:        ${details.ipExpanded}`,
        `CIDR Prefix:        ${details.cidr}`,
        `First Address:      ${details.network}`,
        `Last Address:       ${details.last}`,
        `Netmask (Expanded): ${details.mask}`,
        `Wildcard Mask:      ${details.wildcard}`,
        `Total Addresses:    ${details.totalFormatted} (${details.powerOfTwo})`,
        details.subnets64Formatted ? `/64 Subnets:        ${details.subnets64Formatted}` : `/64 Subnets:        N/A (prefix > /64)`,
        `Address Scope:      ${details.scopeInfo.scope} (${details.scopeInfo.rfc})`,
        `Hex Integer:        ${details.hexInteger}`,
        `Reverse DNS (PTR):  ${details.reversePtr}`,
      ].join('\n');
    }
  }

  const SubnetEngine = {
    // IPv4
    ipv4MaskFromPrefix,
    ipv4PrefixFromMask,
    parseIPv4,
    formatIPv4,
    ipv4ToBinaryOctets,
    ipv4ToHex,
    ipv4ToHexOctets,
    parseIPv4Input,
    smallestPrefixForHosts,
    smallestPrefixForHostsAllow31,
    calculateIPv4,
    getIPv4SubnetSlice,
    allocateVLSM,
    checkIPInIPv4Subnet,
    // IPv6
    ipv6MaskFromPrefix,
    parseIPv6,
    formatIPv6Compressed,
    formatIPv6Expanded,
    parseIPv6Input,
    calculateIPv6,
    getIPv6SubnetSlice,
    checkIPInIPv6Subnet,
    // Shared
    formatBigIntReadable,
    formatNumber,
    buildTextSummary,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SubnetEngine;
  } else {
    root.SubnetEngine = SubnetEngine;
  }
})(typeof window !== 'undefined' ? window : globalThis);
