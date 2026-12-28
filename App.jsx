import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Html5Qrcode } from 'html5-qrcode';
import { create } from 'zustand';
import {
  LayoutDashboard, Package, MapPin, ArrowLeftRight, Receipt, ClipboardCheck,
  BookOpen, History, Settings, Plus, Search, Menu, X, Download, Upload,
  Edit3, Trash2, AlertTriangle, IndianRupee, Layers, MessageCircle, Printer,
  FileSpreadsheet, ShieldCheck, Sun, Moon, LayoutGrid, List, Minus, Check,
  ScanBarcode, Truck, ShoppingCart, PackageCheck, Boxes, Shield, Lock,
  TrendingUp, CalendarClock, Tag, Warehouse, RefreshCw, FileCheck2,
  Link2, Camera, WifiOff, Barcode, Building2, CheckCircle2,
  QrCode, LogOut, Mail, Copy, UserCheck
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell
} from 'recharts';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import {
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell
} from '@/components/ui/table';

/* ============================================================================
   1. CONSTANTS, THEMES (60-30-10 RULE + WCAG >= 4.5:1) & PURE UTILITIES
   ============================================================================ */

const STORAGE_KEY = 'vyaparstock_local_v2';

const DEFAULT_CATEGORIES = [
  'Cooker', 'Infra Cooktop', 'Mixer', 'Gas Stove', 'Iron', 'Fan',
  'Electric Kettle', 'Kadai', 'Tava', 'Dinner Set', 'Thermos/Flask',
  'Geyser', 'Immersion Rod', 'Heater', 'Puja/Brassware', 'Hotpot',
  'Sandwich Griller', '2-Piece Set', 'Other'
];

const THEMES = {
  warmstone: {
    name: 'Warm Stone + Forest Teal',
    subtitle: 'Soft beige neutral with deep forest teal',
    primary: '#115e59',
    primaryHover: '#0d4a46',
    tint: '#dcebe9',
    ink: '#0b3d3a',
    bg: '#f4f1ec',
    surface: '#fcfbf8',
    sidebar: '#ebe6de',
    border: '#d8d2c7',
    chart: ['#115e59', '#1e7670', '#3d8f89', '#66a7a2', '#95c1be', '#c2dcdb']
  },
  neutral: {
    name: 'Neutral Slate + Blue',
    subtitle: 'Crisp Google Cloud workspace palette',
    primary: '#1d4ed8',
    primaryHover: '#1e40af',
    tint: '#e0e9fb',
    ink: '#1e3a8a',
    bg: '#f5f6f8',
    surface: '#ffffff',
    sidebar: '#eceef2',
    border: '#d7dbe2',
    chart: ['#1d4ed8', '#3b6fe0', '#608ee8', '#85abef', '#adc7f5', '#d3e1fa']
  },
  graphite: {
    name: 'Graphite Monochrome',
    subtitle: 'Minimalist studio slate & ink',
    primary: '#18181b',
    primaryHover: '#27272a',
    tint: '#e4e4e7',
    ink: '#18181b',
    bg: '#f4f4f5',
    surface: '#fafafa',
    sidebar: '#e8e8eb',
    border: '#d4d4d8',
    chart: ['#18181b', '#3f3f46', '#52525b', '#71717a', '#a1a1aa', '#d4d4d8']
  }
};

const todayISO = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

const uid = (p) => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

const formatINR = (n) => {
  const val = Number(n) || 0;
  return '₹' + val.toLocaleString('en-IN', {
    maximumFractionDigits: 2,
    minimumFractionDigits: val % 1 === 0 ? 0 : 2
  });
};

const REASON_CODES = [
  'Cycle Count', 'Damaged', 'Expired', 'Shrinkage / Lost', 'Supplier Return', 'Found Stock', 'Assembly / Kit'
];

const defaultData = () => ({
  business: { name: '', gstin: '', phone: '', address: '', state: '' },
  categories: [...DEFAULT_CATEGORIES],
  locations: [{ id: 'loc_main', name: 'Main Shop', type: 'Retail Showroom', address: '', phone: '', zones: ['Main Floor', 'Counter'] }],
  items: [],
  transfers: [],
  shipments: [],
  bills: [],
  ledger: [],
  parties: [],
  suppliers: [],
  purchaseOrders: [],
  kits: [],
  scanQueue: [],
  security: { activeRole: 'admin', activeUser: 'Owner', pin: '' },
  auth: { loggedIn: false, email: '', userId16: '', role: 'admin', name: '', linkedAdminId: '', linkedAdminEmail: '', linkedWorkspace: '' },
  integrations: { webhookUrl: '', posFormat: 'tally', autoSync: false },
  nextInvSeq: 1001,
  nextPoSeq: 5001
});

function loadPersistedData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (p && Array.isArray(p.items) && Array.isArray(p.locations)) {
        return {
          ...defaultData(),
          ...p,
          parties: Array.isArray(p.parties) ? p.parties : [],
          categories: Array.isArray(p.categories) && p.categories.length ? p.categories : [...DEFAULT_CATEGORIES],
          transfers: Array.isArray(p.transfers) ? p.transfers : [],
          shipments: Array.isArray(p.shipments) ? p.shipments : [],
          bills: Array.isArray(p.bills) ? p.bills : [],
          ledger: Array.isArray(p.ledger) ? p.ledger : [],
          suppliers: Array.isArray(p.suppliers) ? p.suppliers : [],
          purchaseOrders: Array.isArray(p.purchaseOrders) ? p.purchaseOrders : [],
          kits: Array.isArray(p.kits) ? p.kits : [],
          scanQueue: Array.isArray(p.scanQueue) ? p.scanQueue : [],
          security: { ...defaultData().security, ...(p.security || {}) },
          auth: { ...defaultData().auth, ...(p.auth || {}) },
          integrations: { ...defaultData().integrations, ...(p.integrations || {}) },
          business: { ...defaultData().business, ...(p.business || {}) }
        };
      }
    }
  } catch {}
  return defaultData();
}

function getExpiryState(expiryDate) {
  if (!expiryDate) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const exp = new Date(expiryDate);
  if (Number.isNaN(exp.getTime())) return null;
  const diffDays = Math.ceil((exp.getTime() - now.getTime()) / 86400000);
  if (diffDays < 0) return { state: 'expired', days: diffDays };
  if (diffDays <= 30) return { state: 'soon', days: diffDays };
  return { state: 'ok', days: diffDays };
}

function generate16DigitUserId(email) {
  const norm = String(email || '').trim().toLowerCase();
  if (!norm || !norm.includes('@')) return '';
  let h1 = 2166136261 >>> 0;
  let h2 = 3735928559 >>> 0;
  for (let i = 0; i < norm.length; i++) {
    const c = norm.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 16777619) >>> 0;
    h2 = Math.imul(h2 ^ (c + i * 31), 2246822519) >>> 0;
  }
  const partA = String(h1).padStart(10, '0').slice(-8);
  const partB = String(h2).padStart(10, '0').slice(-8);
  const raw = (partA + partB).slice(0, 16);
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}-${raw.slice(12, 16)}`;
}

function buildPairingPayload(userId16, email, workspaceName) {
  const cleanId = String(userId16 || '').replace(/[^0-9]/g, '');
  return `AVIER-PAIR|${cleanId}|${String(email || '').trim().toLowerCase()}|${(workspaceName || 'Avier Workspace').replace(/\|/g, '')}`;
}

function parsePairingPayload(input) {
  const raw = String(input || '').trim();
  if (!raw) return null;
  if (raw.startsWith('AVIER-PAIR|')) {
    const [, idDigits = '', email = '', ws = ''] = raw.split('|');
    const d = idDigits.replace(/[^0-9]/g, '');
    if (d.length !== 16) return null;
    const formatted = `${d.slice(0, 4)}-${d.slice(4, 8)}-${d.slice(8, 12)}-${d.slice(12, 16)}`;
    return { adminId16: formatted, adminEmail: email, workspaceName: ws || 'Avier Workspace' };
  }
  const digits = raw.replace(/[^0-9]/g, '');
  if (digits.length === 16) {
    const formatted = `${digits.slice(0, 4)}-${digits.slice(4, 8)}-${digits.slice(8, 12)}-${digits.slice(12, 16)}`;
    return { adminId16: formatted, adminEmail: '', workspaceName: 'Avier Workspace' };
  }
  return null;
}

function QrMatrixSvg({ value, size = 168, fg = '#111827', bg = '#ffffff' }) {
  const N = 25;
  const grid = Array.from({ length: N }, () => Array(N).fill(false));
  const reserved = Array.from({ length: N }, () => Array(N).fill(false));

  const placeFinder = (r0, c0) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = r0 + r, cc = c0 + c;
        if (rr < 0 || rr >= N || cc < 0 || cc >= N) continue;
        reserved[rr][cc] = true;
        const border = r === 0 || r === 6 || c === 0 || c === 6;
        const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        const inBox = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        grid[rr][cc] = inBox && (border || inner);
      }
    }
  };
  placeFinder(0, 0);
  placeFinder(0, N - 7);
  placeFinder(N - 7, 0);

  // Alignment pattern at (18, 18)
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      reserved[18 + r][18 + c] = true;
      grid[18 + r][18 + c] = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0);
    }
  }
  // Timing patterns
  for (let i = 8; i < N - 8; i++) {
    reserved[6][i] = true; grid[6][i] = i % 2 === 0;
    reserved[i][6] = true; grid[i][6] = i % 2 === 0;
  }

  // Deterministic bit stream from payload
  const str = String(value || 'AVIER-WORKSPACE');
  let seed = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) seed = Math.imul(seed ^ str.charCodeAt(i), 16777619) >>> 0;
  const nextBit = (idx) => {
    const ch = str.charCodeAt(idx % str.length);
    seed = (Math.imul(seed ^ ch ^ idx, 1103515245) + 12345) >>> 0;
    return ((seed >>> 16) & 1) === 1;
  };
  let bitIdx = 0;
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (!reserved[r][c]) grid[r][c] = nextBit(bitIdx++);
    }
  }

  return (
    <svg width={size} height={size} viewBox={`0 0 ${N + 4} ${N + 4}`} className="rounded-lg border shadow-sm" style={{ backgroundColor: bg }}>
      <rect x="0" y="0" width={N + 4} height={N + 4} fill={bg} />
      {grid.map((row, r) => row.map((on, c) => on ? (
        <rect key={`${r}-${c}`} x={c + 2} y={r + 2} width="1" height="1" rx="0.18" fill={fg} />
      ) : null))}
    </svg>
  );
}

function buildBarcodeBars(code) {
  const str = String(code || 'SKU000').toUpperCase();
  const bars = [];
  let x = 8;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    for (let b = 0; b < 5; b++) {
      const w = ((c >> b) & 1) ? 2.5 : 1.2;
      if (b % 2 === 0) bars.push({ x, w });
      x += w + 1.1;
    }
  }
  return { bars, width: Math.max(160, x + 8) };
}

async function downloadFile(content, filename, mime) {
  if (Capacitor.isNativePlatform()) {
    try {
      const saved = await Filesystem.writeFile({
        path: filename,
        data: typeof content === 'string' ? content : String(content),
        directory: Directory.Cache,
        encoding: Encoding.UTF8
      });
      await Share.share({
        title: filename,
        text: `Exported from Avier Stock Manager (${filename})`,
        url: saved.uri,
        dialogTitle: `Share or Save ${filename}`
      });
      return;
    } catch (err) {
      console.error('Native Capacitor export failed, falling back to browser download:', err);
    }
  }
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 100);
}

function parseCsvLine(line) {
  const res = [];
  let cur = '', inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
      else inQ = !inQ;
    } else if (ch === ',' && !inQ) {
      res.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  res.push(cur.trim());
  return res;
}

// Offline Binary BIFF8 (.xls OLE2) parser
function parseBiff8Xls(arrayBuffer) {
  const u8 = new Uint8Array(arrayBuffer);
  const dv = new DataView(arrayBuffer);
  if (u8.length < 512 || !(u8[0] === 0xD0 && u8[1] === 0xCF && u8[2] === 0x11 && u8[3] === 0xE0)) return null;
  const sectorSize = 1 << dv.getUint16(30, true);
  const miniSectorSize = 1 << dv.getUint16(32, true);
  const numFatSectors = dv.getInt32(44, true);
  const firstDirSector = dv.getInt32(48, true);
  const miniCutoff = dv.getUint32(56, true);
  const firstMiniFat = dv.getInt32(60, true);
  const numMiniFat = dv.getInt32(64, true);
  const firstDifat = dv.getInt32(68, true);
  const numDifat = dv.getInt32(72, true);
  const sectorOffset = (sec) => (sec + 1) * sectorSize;

  const difat = [];
  for (let i = 0; i < 109 && i < numFatSectors; i++) {
    const s = dv.getInt32(76 + i * 4, true);
    if (s >= 0) difat.push(s);
  }
  let nextDifat = firstDifat;
  for (let d = 0; d < numDifat && nextDifat >= 0; d++) {
    const off = sectorOffset(nextDifat);
    for (let i = 0; i < (sectorSize / 4) - 1; i++) {
      const s = dv.getInt32(off + i * 4, true);
      if (s >= 0) difat.push(s);
    }
    nextDifat = dv.getInt32(off + sectorSize - 4, true);
  }
  const fat = [];
  for (const s of difat) {
    const off = sectorOffset(s);
    for (let i = 0; i < sectorSize / 4; i++) fat.push(dv.getInt32(off + i * 4, true));
  }
  const readChain = (startSec, limit = -1) => {
    const chunks = [];
    let s = startSec, total = 0, guard = 0;
    while (s >= 0 && s < fat.length && guard++ < 50000) {
      const off = sectorOffset(s);
      if (off + sectorSize <= u8.length) {
        chunks.push(u8.subarray(off, off + sectorSize));
        total += sectorSize;
        if (limit >= 0 && total >= limit) break;
      }
      s = fat[s];
    }
    const len = limit >= 0 ? Math.min(limit, total) : total;
    const out = new Uint8Array(len);
    let pos = 0;
    for (const c of chunks) {
      const take = Math.min(c.length, len - pos);
      out.set(c.subarray(0, take), pos);
      pos += take;
      if (pos >= len) break;
    }
    return out;
  };

  const dirBytes = readChain(firstDirSector);
  const dirDv = new DataView(dirBytes.buffer, dirBytes.byteOffset, dirBytes.byteLength);
  let wbEntry = null, rootEntry = null;
  for (let off = 0; off + 128 <= dirBytes.length; off += 128) {
    const nameLen = dirDv.getUint16(off + 64, true);
    if (nameLen < 2) continue;
    let name = '';
    for (let i = 0; i < nameLen - 2; i += 2) name += String.fromCharCode(dirDv.getUint16(off + i, true));
    const startSec = dirDv.getInt32(off + 116, true);
    const size = dirDv.getUint32(off + 120, true);
    const low = name.toLowerCase();
    if (low === 'root entry') rootEntry = { startSec, size };
    if (low === 'workbook' || low === 'book') wbEntry = { startSec, size };
  }
  if (!wbEntry) return null;

  let wbBytes;
  if (wbEntry.size < miniCutoff && rootEntry && firstMiniFat >= 0) {
    const miniStream = readChain(rootEntry.startSec, rootEntry.size);
    const mfBytes = readChain(firstMiniFat, numMiniFat * sectorSize);
    const mfDv = new DataView(mfBytes.buffer, mfBytes.byteOffset, mfBytes.byteLength);
    const miniFat = [];
    for (let i = 0; i < mfBytes.length / 4; i++) miniFat.push(mfDv.getInt32(i * 4, true));
    const out = new Uint8Array(wbEntry.size);
    let s = wbEntry.startSec, pos = 0, guard = 0;
    while (s >= 0 && pos < wbEntry.size && guard++ < 50000) {
      const off = s * miniSectorSize;
      const take = Math.min(miniSectorSize, wbEntry.size - pos);
      if (off + take <= miniStream.length) out.set(miniStream.subarray(off, off + take), pos);
      pos += take;
      s = miniFat[s];
    }
    wbBytes = out;
  } else wbBytes = readChain(wbEntry.startSec, wbEntry.size);

  const wdv = new DataView(wbBytes.buffer, wbBytes.byteOffset, wbBytes.byteLength);
  const sst = [], cells = {}, recs = [];
  let maxRow = -1, maxCol = -1, bofCount = 0, pos = 0;
  while (pos + 4 <= wbBytes.length) {
    const type = wdv.getUint16(pos, true), len = wdv.getUint16(pos + 2, true), start = pos + 4;
    if (start + len > wbBytes.length) break;
    recs.push({ type, len, start });
    pos = start + len;
  }
  const decodeRk = (rk) => {
    const div100 = (rk & 1) !== 0, isInt = (rk & 2) !== 0;
    let val;
    if (isInt) val = rk >> 2;
    else {
      const buf = new ArrayBuffer(8), bv = new DataView(buf);
      bv.setUint32(0, 0, true); bv.setUint32(4, rk & 0xFFFFFFFC, true);
      val = bv.getFloat64(0, true);
    }
    return div100 ? val / 100 : val;
  };
  for (let ri = 0; ri < recs.length; ri++) {
    const r = recs[ri];
    if (r.type === 0x00FC) {
      const parts = [{ start: r.start, len: r.len }];
      while (ri + 1 < recs.length && recs[ri + 1].type === 0x003C) { ri++; parts.push({ start: recs[ri].start, len: recs[ri].len }); }
      let pi = 0, po = 8;
      const readByte = () => { while (pi < parts.length && po >= parts[pi].len) { pi++; po = 0; } return pi >= parts.length ? 0 : wbBytes[parts[pi].start + po++]; };
      const readU16 = () => readByte() | (readByte() << 8);
      const readU32 = () => (readByte() | (readByte() << 8) | (readByte() << 16) | (readByte() << 24)) >>> 0;
      const uniqueCount = new DataView(wbBytes.buffer, wbBytes.byteOffset + r.start, r.len).getUint32(4, true);
      for (let si = 0; si < uniqueCount && pi < parts.length; si++) {
        const cch = readU16(), flags = readByte();
        let is16 = (flags & 1) !== 0;
        const rtRuns = (flags & 8) ? readU16() : 0, extSize = (flags & 4) ? readU32() : 0;
        let str = '';
        for (let ci = 0; ci < cch; ci++) {
          if (pi < parts.length && po >= parts[pi].len) { pi++; po = 0; if (pi < parts.length) is16 = (wbBytes[parts[pi].start + po++] & 1) !== 0; }
          str += String.fromCharCode(is16 ? readU16() : readByte());
        }
        for (let k = 0; k < rtRuns * 4 + extSize; k++) readByte();
        sst.push(str);
      }
    } else if (r.type === 0x0809) bofCount++;
    else if (bofCount === 2) {
      const off = r.start;
      if (r.type === 0x00FD && r.len >= 10) {
        const row = wdv.getUint16(off, true), col = wdv.getUint16(off + 2, true);
        cells[`${row},${col}`] = sst[wdv.getUint32(off + 6, true)] ?? '';
        if (row > maxRow) maxRow = row; if (col > maxCol) maxCol = col;
      } else if (r.type === 0x0204 && r.len >= 8) {
        const row = wdv.getUint16(off, true), col = wdv.getUint16(off + 2, true), cch = wdv.getUint16(off + 6, true), is16 = wbBytes[off + 8] & 1;
        let str = '';
        for (let i = 0; i < cch; i++) str += String.fromCharCode(is16 ? wdv.getUint16(off + 9 + i * 2, true) : wbBytes[off + 9 + i]);
        cells[`${row},${col}`] = str;
        if (row > maxRow) maxRow = row; if (col > maxCol) maxCol = col;
      } else if (r.type === 0x0203 && r.len >= 14) {
        const row = wdv.getUint16(off, true), col = wdv.getUint16(off + 2, true);
        cells[`${row},${col}`] = String(wdv.getFloat64(off + 6, true));
        if (row > maxRow) maxRow = row; if (col > maxCol) maxCol = col;
      } else if (r.type === 0x027E && r.len >= 10) {
        const row = wdv.getUint16(off, true), col = wdv.getUint16(off + 2, true);
        cells[`${row},${col}`] = String(decodeRk(wdv.getInt32(off + 6, true)));
        if (row > maxRow) maxRow = row; if (col > maxCol) maxCol = col;
      } else if (r.type === 0x00BD && r.len >= 10) {
        const row = wdv.getUint16(off, true), firstCol = wdv.getUint16(off + 2, true);
        const count = Math.floor((r.len - 6) / 6);
        for (let k = 0; k < count; k++) {
          const col = firstCol + k;
          cells[`${row},${col}`] = String(decodeRk(wdv.getInt32(off + 4 + k * 6 + 2, true)));
          if (row > maxRow) maxRow = row; if (col > maxCol) maxCol = col;
        }
      }
    }
  }
  if (maxRow < 0) return null;
  const rows = [];
  for (let r = 0; r <= maxRow; r++) {
    const arr = [];
    let nonEmpty = false;
    for (let c = 0; c <= maxCol; c++) { const v = (cells[`${r},${c}`] ?? '').trim(); if (v) nonEmpty = true; arr.push(v); }
    if (nonEmpty) rows.push(arr);
  }
  return rows;
}

/* ============================================================================
   2. ZUSTAND STORE (CENTRALIZED STATE + PERSISTENCE + TOASTS)
   ============================================================================ */

const useStore = create((set, get) => ({
  data: loadPersistedData(),
  savedLabel: 'Local storage',
  activeView: 'dashboard',
  navLoading: false,
  darkMode: (() => { try { return localStorage.getItem('vyaparstock_theme') === 'dark'; } catch { return false; } })(),
  themeKey: (() => { try { const k = localStorage.getItem('vyaparstock_palette'); return THEMES[k] ? k : 'warmstone'; } catch { return 'warmstone'; } })(),
  toasts: [],

  toast: (msg, type = 'normal') => {
    const id = uid('t');
    set((s) => ({ toasts: [...s.toasts, { id, msg, type }] }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })), 2600);
  },

  updateData: (updater) => {
    set((s) => {
      const next = typeof updater === 'function' ? updater(s.data) : updater;
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
      return {
        data: next,
        savedLabel: 'Saved ' + new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
      };
    });
  },

  setDarkMode: (val) => {
    const next = typeof val === 'function' ? val(get().darkMode) : val;
    try { localStorage.setItem('vyaparstock_theme', next ? 'dark' : 'light'); } catch {}
    set({ darkMode: next });
  },

  setThemeKey: (k) => {
    if (!THEMES[k]) return;
    try { localStorage.setItem('vyaparstock_palette', k); } catch {}
    set({ themeKey: k });
  },

  setActiveViewDirect: (view) => set({ activeView: view }),
  setNavLoading: (v) => set({ navLoading: v })
}));

/* ============================================================================
   3. REUSABLE NATIVE SELECT (MATCHES SHADCN INPUT VISUAL TOKEN)
   ============================================================================ */

const NativeSelect = ({ className = '', children, ...props }) => (
  <select
    {...props}
    className={`h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring ${className}`}
  >
    {children}
  </select>
);

/* ============================================================================
   4. MAIN APPLICATION
   ============================================================================ */

export default function App() {
  const {
    data, savedLabel, activeView, navLoading, darkMode, themeKey, toasts,
    toast, updateData, setDarkMode, setThemeKey, setActiveViewDirect, setNavLoading
  } = useStore();

  const activeTheme = THEMES[themeKey] || THEMES.warmstone;

  const [bootLoading, setBootLoading] = useState(true);
  const [bootFading, setBootFading] = useState(false);
  useEffect(() => { document.title = 'Avier Stock Manager'; }, []);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');

  // Inventory filters
  const [invSearch, setInvSearch] = useState('');
  const [invCat, setInvCat] = useState('all');
  const [invLoc, setInvLoc] = useState('all');
  const [invStatus, setInvStatus] = useState('all');
  const [invPriceMode, setInvPriceMode] = useState('retail');
  const [invLayout, setInvLayout] = useState('table');
  const invSearchRef = useRef(null);

  // Dialogs
  const [itemModal, setItemModal] = useState({ open: false, item: null });
  const [stockModal, setStockModal] = useState({ open: false, itemId: null });
  const [locModal, setLocModal] = useState({ open: false, loc: null });
  const [partyModal, setPartyModal] = useState({ open: false, party: null });
  const [partyTxModal, setPartyTxModal] = useState(false);
  const [invoiceModal, setInvoiceModal] = useState(null);
  const [confirmState, setConfirmState] = useState({ open: false, title: '', message: '', onOk: null });

  // Import state
  const [importState, setImportState] = useState({
    open: false, fileName: '', format: '', rows: [],
    mode: 'merge_replace', targetLoc: '', colName: 0, colQty: 1, colGroup: 2, colNote: -1, skipHeader: true
  });

  // Transfer state
  const [trForm, setTrForm] = useState({ itemId: '', fromId: '', toId: '', qty: '', date: todayISO(), note: '' });

  // Billing state
  const [billMode, setBillMode] = useState('retail');
  const [billLoc, setBillLoc] = useState('');
  const [billCustomer, setBillCustomer] = useState('');
  const [billPartyMeta, setBillPartyMeta] = useState('');
  const [billAddItem, setBillAddItem] = useState('');
  const [billAddQty, setBillAddQty] = useState(1);
  const [billCart, setBillCart] = useState([]);
  const [billTaxType, setBillTaxType] = useState('intra');
  const [billDiscount, setBillDiscount] = useState(0);
  const [billPayment, setBillPayment] = useState('Cash');

  // Audit state
  const [auditLoc, setAuditLoc] = useState('');
  const [auditCat, setAuditCat] = useState('all');
  const [auditSearch, setAuditSearch] = useState('');
  const [auditNote, setAuditNote] = useState('');
  const [auditReason, setAuditReason] = useState('Cycle Count');
  const [dashTab, setDashTab] = useState('overview');
  const [trMode, setTrMode] = useState('transit');
  const [trTracking, setTrTracking] = useState('');
  // Floor Scanner & Labels
  const [scanInput, setScanInput] = useState('');
  const [scanMode, setScanMode] = useState('receive');
  const [scanLoc, setScanLoc] = useState('');
  const [scanOfflineMode, setScanOfflineMode] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [lastScannedItem, setLastScannedItem] = useState(null);
  const [labelModal, setLabelModal] = useState({ open: false, item: null });
  const videoRef = useRef(null);
  const cameraStreamRef = useRef(null);
  const html5ScanRef = useRef(null);
  // Purchasing & Suppliers
  const [purchTab, setPurchTab] = useState('replenish');
  const [supplierModal, setSupplierModal] = useState({ open: false, supplier: null });
  const [poModal, setPoModal] = useState({ open: false, draft: null });
  const [receiveModal, setReceiveModal] = useState({ open: false, po: null });
  // Kits & Assemblies
  const [kitModal, setKitModal] = useState({ open: false, kit: null });
  const [kitLoc, setKitLoc] = useState('');
  // Role PIN Unlock
  const [pinModal, setPinModal] = useState({ open: false, targetRole: 'admin', input: '' });
  // Simple Email + 16-Digit ID Login & Admin/Staff QR Pairing
  const [loginEmail, setLoginEmail] = useState(data.auth?.email || '');
  const [loginName, setLoginName] = useState(data.auth?.name || '');
  const [loginRole, setLoginRole] = useState(data.auth?.role || 'admin');
  const [pairInput, setPairInput] = useState('');
  const [pairedAdmin, setPairedAdmin] = useState(data.auth?.linkedAdminId ? { adminId16: data.auth.linkedAdminId, adminEmail: data.auth.linkedAdminEmail || '', workspaceName: data.auth.linkedWorkspace || 'Avier Workspace' } : null);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrCamActive, setQrCamActive] = useState(false);
  const [qrCamError, setQrCamError] = useState('');
  const qrVideoRef = useRef(null);
  const qrStreamRef = useRef(null);
  const html5QrPairRef = useRef(null);
  const [auditCounts, setAuditCounts] = useState({});

  // Party Khata & Ledger state
  const [khataSearch, setKhataSearch] = useState('');
  const [selectedPartyId, setSelectedPartyId] = useState(null);
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerType, setLedgerType] = useState('all');
  const [ledgerLoc, setLedgerLoc] = useState('all');
  const [newCat, setNewCat] = useState('');

  // History refs for Android Back button
  const viewHistoryRef = useRef(['dashboard']);
  const lastBackRef = useRef(0);
  const uiStateRef = useRef({});

  const navigateTo = (view) => {
    if (view === activeView) { setDrawerOpen(false); return; }
    viewHistoryRef.current.push(view);
    if (viewHistoryRef.current.length > 25) viewHistoryRef.current.shift();
    setNavLoading(true);
    setActiveViewDirect(view);
    setDrawerOpen(false);
    setTimeout(() => setNavLoading(false), 240);
  };

  useEffect(() => {
    const t1 = setTimeout(() => setBootFading(true), 5000);
    const t2 = setTimeout(() => setBootLoading(false), 5350);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  useEffect(() => {
    if (!billLoc && data.locations[0]) setBillLoc(data.locations[0].id);
    if (!auditLoc && data.locations[0]) setAuditLoc(data.locations[0].id);
    if (!trForm.fromId && data.locations[0]) setTrForm((f) => ({ ...f, fromId: data.locations[0].id, toId: data.locations[1]?.id || data.locations[0].id }));
    if (!trForm.itemId && data.items[0]) setTrForm((f) => ({ ...f, itemId: data.items[0].id }));
    if (!billAddItem && data.items[0]) setBillAddItem(data.items[0].id);
  }, [data.locations, data.items]);

  useEffect(() => {
    uiStateRef.current = {
      activeView, drawerOpen, cmdOpen,
      hasModal: Boolean(
        itemModal.open || stockModal.open || locModal.open ||
        partyModal.open || partyTxModal || invoiceModal ||
        importState.open || confirmState.open
      )
    };
  }, [activeView, drawerOpen, cmdOpen, itemModal.open, stockModal.open, locModal.open, partyModal.open, partyTxModal, invoiceModal, importState.open, confirmState.open]);

  // Native-style Android Back button & keyboard shortcuts
  useEffect(() => {
    try { window.history.replaceState({ vsGuard: true }, ''); window.history.pushState({ vsApp: true }, ''); } catch {}
    const onPopState = () => {
      const s = uiStateRef.current;
      if (s.cmdOpen) { setCmdOpen(false); try { window.history.pushState({ vsApp: true }, ''); } catch {} return; }
      if (s.hasModal) {
        setItemModal({ open: false, item: null }); setStockModal({ open: false, itemId: null });
        setLocModal({ open: false, loc: null }); setPartyModal({ open: false, party: null });
        setPartyTxModal(false); setInvoiceModal(null);
        setImportState((p) => ({ ...p, open: false }));
        setConfirmState({ open: false, title: '', message: '', onOk: null });
        try { window.history.pushState({ vsApp: true }, ''); } catch {}
        return;
      }
      if (s.drawerOpen) { setDrawerOpen(false); try { window.history.pushState({ vsApp: true }, ''); } catch {} return; }
      if (viewHistoryRef.current.length > 1) {
        viewHistoryRef.current.pop();
        const prevView = viewHistoryRef.current[viewHistoryRef.current.length - 1] || 'dashboard';
        setNavLoading(true); setActiveViewDirect(prevView); setTimeout(() => setNavLoading(false), 180);
        try { window.history.pushState({ vsApp: true }, ''); } catch {}
        return;
      }
      if (s.activeView !== 'dashboard') {
        viewHistoryRef.current = ['dashboard'];
        setNavLoading(true); setActiveViewDirect('dashboard'); setTimeout(() => setNavLoading(false), 180);
        try { window.history.pushState({ vsApp: true }, ''); } catch {}
        return;
      }
      const now = Date.now();
      if (now - lastBackRef.current < 2200) { try { window.history.back(); } catch {} }
      else { lastBackRef.current = now; toast('Press back again to exit'); try { window.history.pushState({ vsApp: true }, ''); } catch {} }
    };
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCmdOpen((o) => !o); setCmdQuery(''); }
      else if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
        e.preventDefault(); navigateTo('inventory'); setTimeout(() => invSearchRef.current?.focus(), 260);
      }
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('popstate', onPopState); window.removeEventListener('keydown', onKey); };
  }, []);

  // Helpers
  const activeRole = data.security?.activeRole || 'admin';
  const activeUser = data.security?.activeUser || 'Owner';
  const canViewCost = activeRole === 'admin' || activeRole === 'manager';
  const canAdjust = activeRole === 'admin' || activeRole === 'manager';
  const canExport = activeRole === 'admin' || activeRole === 'manager';
  const canWipe = activeRole === 'admin';
  const stampLog = (entry) => ({ actor: activeUser, role: activeRole, reason: entry.reason || '', ...entry });
  const getTotalQty = (it) => Object.values(it.stock || {}).reduce((s, v) => s + (Number(v) || 0), 0);
  const getReservedQty = (it, locId = 'all') => locId === 'all' ? Object.values(it.reserved || {}).reduce((s, v) => s + (Number(v) || 0), 0) : (Number(it.reserved?.[locId]) || 0);
  const getAvailableQty = (it, locId = 'all') => {
    const onHand = locId === 'all' ? getTotalQty(it) : (Number(it.stock?.[locId]) || 0);
    return Math.max(0, onHand - getReservedQty(it, locId));
  };
  const getLocName = (id) => data.locations.find((l) => l.id === id)?.name || 'Unknown';
  const getItemStatus = (item, locFilter = 'all') => {
    const q = locFilter === 'all' ? getTotalQty(item) : (Number(item.stock?.[locFilter]) || 0);
    if (q <= 0) return 'out';
    if (locFilter === 'all' && q <= (Number(item.minStock) || 0)) return 'low';
    if (locFilter !== 'all' && q <= Math.max(1, Math.ceil((Number(item.minStock) || 0) / Math.max(1, data.locations.length)))) return 'low';
    return 'in';
  };
  const getPartyBalance = (p) => {
    let bal = Number(p?.openingBalance) || 0;
    (p?.txs || []).forEach((tx) => { bal += tx.type === 'credit' ? (Number(tx.amount) || 0) : -(Number(tx.amount) || 0); });
    return Math.round(bal * 100) / 100;
  };
  const findExistingItem = (name) => {
    const key = String(name || '').trim().toLowerCase();
    return data.items.find((it) => (it.name || '').trim().toLowerCase() === key || (it.sku || '').trim().toLowerCase() === key);
  };

  const quickAdjustOne = (item, locId, delta) => {
    const cur = Number(item.stock?.[locId]) || 0;
    if (cur + delta < 0) return;
    updateData((prev) => ({
      ...prev,
      items: prev.items.map((it) => it.id !== item.id ? it : { ...it, stock: { ...it.stock, [locId]: cur + delta } }),
      ledger: [{ id: uid('lg'), date: todayISO(), type: delta > 0 ? 'in' : 'out', itemId: item.id, itemName: item.name, locName: getLocName(locId), qty: delta, note: 'Quick stepper' }, ...prev.ledger]
    }));
  };

  const lowCountAll = useMemo(() => data.items.filter((it) => getItemStatus(it) !== 'in').length, [data.items, data.locations]);

  const dashStats = useMemo(() => {
    let totalUnits = 0, costVal = 0, retailVal = 0, lowCount = 0, outCount = 0;
    data.items.forEach((it) => {
      const q = getTotalQty(it);
      totalUnits += q;
      costVal += q * (Number(it.cost) || 0);
      retailVal += q * (Number(it.retail) || 0);
      const st = getItemStatus(it);
      if (st === 'out') outCount++; else if (st === 'low') lowCount++;
    });
    const today = todayISO();
    const todayBills = data.bills.filter((b) => b.date === today);
    const todaySales = todayBills.reduce((s, b) => s + b.grandTotal, 0);
    const marginPct = retailVal > 0 ? Math.round(((retailVal - costVal) / retailVal) * 100) : 0;
    const locChart = data.locations.map((loc) => ({
      name: loc.name.length > 14 ? loc.name.slice(0, 14) + '…' : loc.name,
      value: Math.round(data.items.reduce((s, it) => s + (Number(it.stock?.[loc.id]) || 0) * (Number(it.cost) || 0), 0))
    }));
    const catMap = {};
    data.items.forEach((it) => { catMap[it.group] = (catMap[it.group] || 0) + getTotalQty(it) * (Number(it.cost) || 0); });
    const catChart = Object.entries(catMap).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, value]) => ({ name, value: Math.round(value) }));
    return { totalUnits, costVal, retailVal, marginPct, lowCount, outCount, todaySales, todayBillCount: todayBills.length, locChart, catChart };
  }, [data]);

  const filteredInventory = useMemo(() => {
    const q = invSearch.trim().toLowerCase();
    return data.items.filter((it) => {
      if (invCat !== 'all' && it.group !== invCat) return false;
      const st = getItemStatus(it, invLoc);
      if (invStatus === 'in' && st !== 'in') return false;
      if (invStatus === 'low' && st !== 'low') return false;
      if (invStatus === 'out' && st !== 'out') return false;
      if (invStatus === 'notes' && !(it.note && it.note.trim())) return false;
      if (q && !`${it.name} ${it.sku} ${it.hsn} ${it.group} ${it.note || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [data.items, data.locations, invSearch, invCat, invLoc, invStatus]);

  const billTotals = useMemo(() => {
    const discPct = Math.max(0, Math.min(50, Number(billDiscount) || 0));
    let subTotal = 0, totalGst = 0;
    const lines = billCart.map((c) => {
      const base = c.rate * c.qty;
      const discountedBase = base * (1 - discPct / 100);
      const gstAmt = discountedBase * (c.gst / 100);
      subTotal += base; totalGst += gstAmt;
      return { ...c, base, discountedBase, gstAmt, lineTotal: discountedBase + gstAmt };
    });
    const discountAmt = subTotal * (discPct / 100);
    const taxable = subTotal - discountAmt;
    const grandTotal = Math.round(taxable + totalGst);
    return { lines, subTotal, discPct, discountAmt, taxable, totalGst, roundOff: grandTotal - (taxable + totalGst), grandTotal };
  }, [billCart, billDiscount]);

  // Export & Import
  const exportCsv = () => {
    const locH = data.locations.map((l) => `"${l.name.replace(/"/g, '""')} Qty"`);
    const headers = ['"Item Name"', '"Quantity"', '"Group"', '"SKU"', '"HSN"', '"Unit"', '"Cost"', '"MRP"', '"Retail Price"', '"Wholesale Price"', '"MOQ"', '"GST %"', '"Note"', ...locH];
    const rows = data.items.map((it) => [
      `"${(it.name || '').replace(/"/g, '""')}"`, getTotalQty(it), `"${(it.group || '').replace(/"/g, '""')}"`,
      `"${(it.sku || '').replace(/"/g, '""')}"`, `"${(it.hsn || '').replace(/"/g, '""')}"`, `"${(it.unit || 'pcs').replace(/"/g, '""')}"`,
      it.cost || 0, it.mrp || 0, it.retail || 0, it.wholesale || 0, it.moq || 1, it.gst || 0,
      `"${(it.note || '').replace(/"/g, '""')}"`, ...data.locations.map((l) => Number(it.stock?.[l.id]) || 0)
    ].join(','));
    downloadFile([headers.join(','), ...rows].join('\n'), `avier_stock_manager_inventory_${todayISO()}.csv`, 'text/csv;charset=utf-8;');
    toast('Inventory CSV exported', 'success');
  };

  const exportXls = () => {
    const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const locCols = data.locations.map((l) => `<th>${esc(l.name)} Qty</th>`).join('');
    const rows = data.items.map((it) => `<tr><td>${esc(it.name)}</td><td>${getTotalQty(it)}</td><td>${esc(it.group)}</td><td>${esc(it.sku)}</td><td>${esc(it.hsn)}</td><td>${esc(it.unit)}</td><td>${it.cost || 0}</td><td>${it.mrp || 0}</td><td>${it.retail || 0}</td><td>${it.wholesale || 0}</td><td>${it.moq || 1}</td><td>${it.gst || 0}</td><td>${esc(it.note || '')}</td>${data.locations.map((l) => `<td>${Number(it.stock?.[l.id]) || 0}</td>`).join('')}</tr>`).join('');
    const doc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body><table border="1"><thead><tr><th>Item Name</th><th>Quantity</th><th>Group</th><th>SKU</th><th>HSN</th><th>Unit</th><th>Cost</th><th>MRP</th><th>Retail Price</th><th>Wholesale Price</th><th>MOQ</th><th>GST %</th><th>Note</th>${locCols}</tr></thead><tbody>${rows}</tbody></table></body></html>`;
    downloadFile(doc, `avier_stock_manager_inventory_${todayISO()}.xls`, 'application/vnd.ms-excel;charset=utf-8;');
    toast('Inventory .xls exported', 'success');
  };

  const handleImportFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const buf = reader.result;
      const u8 = new Uint8Array(buf);
      let rows = null, fmt = '';
      if (u8.length >= 8 && u8[0] === 0xD0 && u8[1] === 0xCF && u8[2] === 0x11 && u8[3] === 0xE0) {
        try { rows = parseBiff8Xls(buf); fmt = 'Binary Excel (.xls BIFF8)'; } catch { rows = null; }
      }
      if (!rows) {
        const text = new TextDecoder('utf-8').decode(u8);
        const low = text.toLowerCase();
        if (low.includes('<table') && low.includes('<tr')) {
          const doc = new DOMParser().parseFromString(text, 'text/html');
          rows = Array.from(doc.querySelectorAll('table tr')).map((tr) => Array.from(tr.querySelectorAll('th,td')).map((td) => td.textContent.trim())).filter((r) => r.some(Boolean));
          fmt = 'Excel HTML Table (.xls)';
        } else if (low.includes('<workbook') && low.includes('<row')) {
          const doc = new DOMParser().parseFromString(text, 'text/xml');
          rows = Array.from(doc.getElementsByTagName('Row')).map((xr) => Array.from(xr.getElementsByTagName('Data')).map((d) => d.textContent.trim())).filter((r) => r.some(Boolean));
          fmt = 'Excel XML 2003 (.xls)';
        } else {
          const lines = text.split(/\r?\n/).filter((l) => l.trim());
          const useTab = lines.length && lines[0].split('\t').length > lines[0].split(',').length;
          rows = lines.map((l) => useTab ? l.split('\t').map((s) => s.trim()) : parseCsvLine(l)).filter((r) => r.some(Boolean));
          fmt = useTab ? 'Tab-Separated (.tsv/.xls)' : 'CSV';
        }
      }
      if (!rows || !rows.length) { toast('Could not read rows. Use .xls or .csv.', 'error'); return; }
      const header = rows[0] || [];
      const findCol = (kws) => header.findIndex((h) => kws.some((k) => String(h || '').toLowerCase().includes(k)));
      const maxCols = Math.max(...rows.map((r) => r.length));
      setImportState({
        open: true, fileName: file.name, format: fmt, rows,
        mode: 'merge_replace', targetLoc: data.locations[0]?.id || '',
        colName: Math.max(0, findCol(['item', 'name', 'product', 'particular'])),
        colQty: findCol(['qty', 'quantity', 'stock', 'count']) >= 0 ? findCol(['qty', 'quantity', 'stock', 'count']) : (maxCols > 1 ? 1 : -1),
        colGroup: findCol(['group', 'category', 'cat', 'type']) >= 0 ? findCol(['group', 'category', 'cat', 'type']) : (maxCols > 2 ? 2 : -1),
        colNote: findCol(['note', 'remark', 'status', 'comment']),
        skipHeader: true
      });
    };
    reader.readAsArrayBuffer(file);
  };

  const confirmImport = () => {
    const { rows, skipHeader, mode, targetLoc, colName, colQty, colGroup, colNote, format } = importState;
    const dataRows = skipHeader ? rows.slice(1) : rows;
    const today = todayISO();
    let created = 0, updated = 0;

    updateData((prev) => {
      const nextItems = prev.items.map((it) => ({ ...it, stock: { ...(it.stock || {}) } }));
      const nextCats = [...prev.categories];
      const nextLedger = [...prev.ledger];
      dataRows.forEach((cols, idx) => {
        const name = (cols[colName] || '').trim();
        if (!name) return;
        const qtyRaw = colQty >= 0 ? String(cols[colQty] || '0').replace(/[^0-9.-]/g, '') : '0';
        const qty = Math.max(0, Math.round(Number(qtyRaw) || 0));
        const group = colGroup >= 0 ? (cols[colGroup] || '').trim() : '';
        const note = colNote >= 0 ? (cols[colNote] || '').trim() : '';
        if (group && !nextCats.includes(group)) nextCats.push(group);

        const exIdx = mode !== 'create_only'
          ? nextItems.findIndex((it) => (it.name || '').trim().toLowerCase() === name.toLowerCase() || (it.sku || '').trim().toLowerCase() === name.toLowerCase())
          : -1;

        if (exIdx >= 0) {
          const ex = nextItems[exIdx];
          if (group) ex.group = group;
          if (note) ex.note = note;
          const targets = targetLoc === '__all__' ? prev.locations.map((l) => l.id) : [targetLoc];
          targets.forEach((lid) => {
            const oldQ = Number(ex.stock[lid]) || 0;
            const newQ = mode === 'merge_add' ? oldQ + qty : qty;
            if (newQ !== oldQ) {
              ex.stock[lid] = newQ;
              nextLedger.unshift({
                id: uid('lg'), date: today, type: 'adjust', itemId: ex.id, itemName: ex.name,
                locName: prev.locations.find((l) => l.id === lid)?.name || 'Unknown',
                qty: newQ - oldQ, note: `Smart Merge (${mode === 'merge_add' ? 'Added' : 'Replaced'})`
              });
            }
          });
          updated++;
        } else {
          const stock = {};
          prev.locations.forEach((l) => { stock[l.id] = (targetLoc === '__all__' || targetLoc === l.id) ? qty : 0; });
          const newId = uid('it');
          nextItems.push({
            id: newId, name, group: group || 'Other',
            sku: `IMP-${idx + 1}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
            hsn: '', unit: 'pcs', gst: 18, mrp: 0, retail: 0, wholesale: 0, cost: 0, moq: 1, minStock: 5, note, stock
          });
          if (qty > 0) {
            nextLedger.unshift({
              id: uid('lg'), date: today, type: 'in', itemId: newId, itemName: name,
              locName: targetLoc === '__all__' ? 'All Locations' : (prev.locations.find((l) => l.id === targetLoc)?.name || 'Unknown'),
              qty: targetLoc === '__all__' ? qty * prev.locations.length : qty, note: `Imported (${format})`
            });
          }
          created++;
        }
      });
      return { ...prev, items: nextItems, categories: nextCats, ledger: nextLedger };
    });

    setImportState((s) => ({ ...s, open: false, rows: [] }));
    toast(`Import complete: ${created} new, ${updated} updated`, 'success');
  };

  const completeBill = () => {
    if (!billCart.length) { toast('Add at least one item to the bill', 'error'); return; }
    for (const c of billCart) {
      const it = data.items.find((i) => i.id === c.itemId);
      const avail = it ? (Number(it.stock?.[billLoc]) || 0) : 0;
      if (c.qty > avail) { toast(`Only ${avail} ${it?.unit || ''} available for "${c.name}"`, 'error'); return; }
    }
    const invNo = (billMode === 'wholesale' ? 'WS-' : 'RT-') + data.nextInvSeq;
    const date = todayISO();
    const customer = billCustomer.trim() || (billMode === 'wholesale' ? 'Wholesale Party' : 'Walk-in Customer');
    const bill = {
      id: uid('bill'), invoiceNo: invNo, date, mode: billMode,
      customer, partyMeta: billPartyMeta.trim(), locationId: billLoc, locationName: getLocName(billLoc),
      taxType: billTaxType, payment: billPayment, ...billTotals
    };
    updateData((prev) => {
      const nextItems = prev.items.map((it) => {
        const line = billCart.find((c) => c.itemId === it.id);
        return line ? { ...it, stock: { ...it.stock, [billLoc]: Math.max(0, (Number(it.stock?.[billLoc]) || 0) - line.qty) } } : it;
      });
      const newLogs = billCart.map((c) => ({
        id: uid('lg'), date, type: 'out', itemId: c.itemId, itemName: c.name,
        locName: getLocName(billLoc), qty: -c.qty, note: `${invNo} (${customer})`
      }));
      let nextParties = [...prev.parties];
      if (billPayment === 'Credit (Udhar)') {
        const pIdx = nextParties.findIndex((p) => (p.name || '').trim().toLowerCase() === customer.toLowerCase());
        if (pIdx >= 0) {
          nextParties[pIdx] = { ...nextParties[pIdx], txs: [{ id: uid('ptx'), date, type: 'credit', amount: bill.grandTotal, mode: 'Bill', note: invNo }, ...(nextParties[pIdx].txs || [])] };
        } else {
          nextParties.unshift({
            id: uid('pt'), name: customer, type: billMode === 'wholesale' ? 'Wholesale Buyer' : 'Retail Customer',
            phone: billPartyMeta.trim(), gstin: '', openingBalance: 0, note: 'Auto-created from credit bill',
            txs: [{ id: uid('ptx'), date, type: 'credit', amount: bill.grandTotal, mode: 'Bill', note: invNo }]
          });
        }
      }
      return { ...prev, items: nextItems, ledger: [...newLogs, ...prev.ledger], bills: [bill, ...prev.bills], parties: nextParties, nextInvSeq: prev.nextInvSeq + 1 };
    });
    setBillCart([]); setBillCustomer(''); setBillPartyMeta(''); setBillDiscount(0);
    setInvoiceModal(bill);
    toast(`Bill ${invNo} generated`, 'success');
  };

  const stopCamera = () => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((t) => t.stop());
      cameraStreamRef.current = null;
    }
    if (html5ScanRef.current) {
      const inst = html5ScanRef.current;
      html5ScanRef.current = null;
      inst.stop().then(() => inst.clear()).catch(() => {});
    }
    setCameraActive(false);
  };

  const stopQrCamera = () => {
    if (qrStreamRef.current) {
      qrStreamRef.current.getTracks().forEach((t) => t.stop());
      qrStreamRef.current = null;
    }
    if (html5QrPairRef.current) {
      const inst = html5QrPairRef.current;
      html5QrPairRef.current = null;
      inst.stop().then(() => inst.clear()).catch(() => {});
    }
    setQrCamActive(false);
  };

  useEffect(() => () => { stopCamera(); stopQrCamera(); }, []);

  const applyPairingString = (raw, saveImmediately = false) => {
    const parsed = parsePairingPayload(raw);
    if (!parsed) {
      toast('Enter a valid Admin 16-digit ID or pairing QR code', 'error');
      return false;
    }
    setPairedAdmin(parsed);
    setPairInput('');
    if (saveImmediately) {
      updateData((p) => ({
        ...p,
        auth: { ...(p.auth || {}), linkedAdminId: parsed.adminId16, linkedAdminEmail: parsed.adminEmail, linkedWorkspace: parsed.workspaceName }
      }));
    }
    toast(`Paired with Admin ${parsed.adminId16}`, 'success');
    return true;
  };

  const startQrPairCamera = async (saveImmediately = false) => {
    setQrCamError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setQrCamError('Camera unavailable in this browser. Paste the Admin 16-digit ID or pairing code below.');
      return;
    }
    if ('BarcodeDetector' in window) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        qrStreamRef.current = stream;
        setQrCamActive(true);
        setTimeout(() => {
          if (qrVideoRef.current) {
            qrVideoRef.current.srcObject = stream;
            qrVideoRef.current.play().catch(() => {});
          }
        }, 80);
        const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        const loop = async () => {
          if (!qrStreamRef.current || !qrVideoRef.current) return;
          try {
            const codes = await detector.detect(qrVideoRef.current);
            if (codes && codes.length > 0 && codes[0].rawValue) {
              if (applyPairingString(codes[0].rawValue, saveImmediately)) {
                stopQrCamera();
                return;
              }
            }
          } catch {}
          if (qrStreamRef.current) requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
        return;
      } catch {
        setQrCamError('Camera permission denied. Paste the Admin 16-digit ID or pairing code below.');
        return;
      }
    }
    // Fallback for iOS Safari / WKWebView using html5-qrcode
    setQrCamActive(true);
    setTimeout(async () => {
      try {
        const reader = new Html5Qrcode('avier-pair-html5qr');
        html5QrPairRef.current = reader;
        await reader.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 200, height: 200 } },
          (decodedText) => {
            if (applyPairingString(decodedText, saveImmediately)) {
              stopQrCamera();
              if (saveImmediately) setQrModalOpen(false);
            }
          },
          () => {}
        );
      } catch {
        setQrCamActive(false);
        setQrCamError('Unable to start QR camera (html5-qrcode). Paste the Admin 16-digit ID below.');
      }
    }, 100);
  };

  const handleSimpleLogin = (e) => {
    e.preventDefault();
    const email = loginEmail.trim().toLowerCase();
    const id16 = generate16DigitUserId(email);
    if (!id16) {
      toast('Enter a valid email address to generate your 16-digit User ID', 'error');
      return;
    }
    const displayName = loginName.trim() || email.split('@')[0];
    stopQrCamera();
    updateData((p) => ({
      ...p,
      auth: {
        loggedIn: true,
        email,
        userId16: id16,
        role: loginRole,
        name: displayName,
        linkedAdminId: loginRole === 'admin' ? '' : (pairedAdmin?.adminId16 || ''),
        linkedAdminEmail: loginRole === 'admin' ? '' : (pairedAdmin?.adminEmail || ''),
        linkedWorkspace: loginRole === 'admin' ? '' : (pairedAdmin?.workspaceName || '')
      },
      security: {
        ...(p.security || {}),
        activeRole: loginRole,
        activeUser: displayName
      }
    }));
    toast(`Signed in as ${displayName} (${loginRole.toUpperCase()})`, 'success');
  };

  const handleSignOut = () => {
    stopQrCamera();
    setLoginEmail(data.auth?.email || '');
    setLoginName(data.auth?.name || '');
    setLoginRole(data.auth?.role || 'admin');
    updateData((p) => ({ ...p, auth: { ...(p.auth || {}), loggedIn: false } }));
    toast('Signed out to login screen');
  };

  const startCameraScanner = async () => {
    setCameraError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera API unavailable in this browser. Use the USB/Bluetooth handheld scanner input below.');
      return;
    }
    if ('BarcodeDetector' in window) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        cameraStreamRef.current = stream;
        setCameraActive(true);
        setTimeout(() => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play().catch(() => {});
          }
        }, 80);
        const detector = new window.BarcodeDetector({ formats: ['code_128', 'ean_13', 'ean_8', 'qr_code', 'upc_a'] });
        const scanLoop = async () => {
          if (!cameraStreamRef.current || !videoRef.current) return;
          try {
            const found = await detector.detect(videoRef.current);
            if (found && found.length > 0 && found[0].rawValue) {
              handleBarcodeSubmit(found[0].rawValue);
              stopCamera();
              return;
            }
          } catch {}
          if (cameraStreamRef.current) requestAnimationFrame(scanLoop);
        };
        requestAnimationFrame(scanLoop);
        return;
      } catch {
        setCameraError('Camera permission denied or no camera detected. Use the handheld scanner input below.');
        return;
      }
    }
    // Fallback for iOS Safari / WKWebView / Firefox using html5-qrcode
    setCameraActive(true);
    setTimeout(async () => {
      try {
        const reader = new Html5Qrcode('avier-floor-html5qr');
        html5ScanRef.current = reader;
        await reader.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 240, height: 150 } },
          (decodedText) => {
            handleBarcodeSubmit(decodedText);
            stopCamera();
          },
          () => {}
        );
      } catch {
        setCameraActive(false);
        setCameraError('Unable to start camera scanner (html5-qrcode). Check camera permission or use handheld input.');
      }
    }, 100);
  };

  const handleBarcodeSubmit = (rawCode) => {
    const code = String(rawCode || scanInput).trim();
    if (!code) return;
    const locId = scanLoc || data.locations[0]?.id;
    const q = code.toLowerCase();
    const matched = data.items.find((it) =>
      (it.sku || '').toLowerCase() === q ||
      (it.batchNo || '').toLowerCase() === q ||
      (it.serialNumbers || '').toLowerCase().includes(q) ||
      (it.name || '').toLowerCase() === q
    );
    setScanInput('');
    if (!matched) {
      toast(`No SKU/Lot/Serial matched "${code}"`, 'error');
      return;
    }
    setLastScannedItem(matched);
    if (scanMode === 'lookup') {
      toast(`Found: ${matched.name} (${getAvailableQty(matched, locId)} avail)`, 'success');
      return;
    }
    if (scanOfflineMode) {
      const dedupKey = `${matched.id}__${locId}__${scanMode}__${Math.floor(Date.now() / 3000)}`;
      if ((data.scanQueue || []).some((sq) => sq.dedupKey === dedupKey && !sq.synced)) {
        toast('Duplicate scan ignored (dedup active)', 'normal');
        return;
      }
      updateData((prev) => ({
        ...prev,
        scanQueue: [{
          id: uid('sq'), dedupKey, ts: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          code, itemId: matched.id, itemName: matched.name, sku: matched.sku, locId, mode: scanMode, qty: 1, synced: false
        }, ...(prev.scanQueue || [])]
      }));
      toast(`Queued offline: ${scanMode.toUpperCase()} 1 × ${matched.name}`, 'success');
      return;
    }
    const cur = Number(matched.stock?.[locId]) || 0;
    const curRes = Number(matched.reserved?.[locId]) || 0;
    if (scanMode === 'pick' && getAvailableQty(matched, locId) < 1) {
      toast(`No available stock for ${matched.name} at ${getLocName(locId)}`, 'error');
      return;
    }
    if (scanMode === 'reserve' && getAvailableQty(matched, locId) < 1) {
      toast(`No available stock to reserve at ${getLocName(locId)}`, 'error');
      return;
    }
    updateData((prev) => ({
      ...prev,
      items: prev.items.map((it) => {
        if (it.id !== matched.id) return it;
        if (scanMode === 'receive') return { ...it, stock: { ...it.stock, [locId]: cur + 1 } };
        if (scanMode === 'pick') return { ...it, stock: { ...it.stock, [locId]: Math.max(0, cur - 1) } };
        return { ...it, reserved: { ...(it.reserved || {}), [locId]: curRes + 1 } };
      }),
      ledger: [stampLog({
        id: uid('lg'), date: todayISO(),
        type: scanMode === 'receive' ? 'in' : scanMode === 'pick' ? 'out' : 'adjust',
        itemId: matched.id, itemName: matched.name, locName: getLocName(locId),
        qty: scanMode === 'receive' ? 1 : scanMode === 'pick' ? -1 : 0,
        reason: 'Floor Scan',
        note: `Barcode ${scanMode} (${code})`
      }), ...prev.ledger]
    }));
    toast(`Scanned ${scanMode}: ${matched.name}`, 'success');
  };

  const syncOfflineScanQueue = () => {
    const pending = (data.scanQueue || []).filter((q) => !q.synced);
    if (!pending.length) { toast('Offline queue is already synced'); return; }
    updateData((prev) => {
      const nextItems = prev.items.map((it) => ({ ...it, stock: { ...(it.stock || {}) }, reserved: { ...(it.reserved || {}) } }));
      const newLogs = [];
      pending.forEach((sq) => {
        const target = nextItems.find((i) => i.id === sq.itemId);
        if (!target) return;
        const cur = Number(target.stock[sq.locId]) || 0;
        const curRes = Number(target.reserved[sq.locId]) || 0;
        if (sq.mode === 'receive') target.stock[sq.locId] = cur + sq.qty;
        else if (sq.mode === 'pick') target.stock[sq.locId] = Math.max(0, cur - sq.qty);
        else if (sq.mode === 'reserve') target.reserved[sq.locId] = curRes + sq.qty;
        newLogs.push(stampLog({
          id: uid('lg'), date: todayISO(),
          type: sq.mode === 'receive' ? 'in' : sq.mode === 'pick' ? 'out' : 'adjust',
          itemId: target.id, itemName: target.name, locName: getLocName(sq.locId),
          qty: sq.mode === 'receive' ? sq.qty : sq.mode === 'pick' ? -sq.qty : 0,
          reason: 'Offline Sync',
          note: `Synced scan ${sq.code} (${sq.ts})`
        }));
      });
      return {
        ...prev,
        items: nextItems,
        scanQueue: (prev.scanQueue || []).map((q) => ({ ...q, synced: true })),
        ledger: [...newLogs, ...prev.ledger]
      };
    });
    toast(`Synced ${pending.length} offline scan${pending.length > 1 ? 's' : ''} safely`, 'success');
  };

  const requestRoleChange = (targetRole) => {
    const pin = (data.security?.pin || '').trim();
    if (pin && (targetRole === 'admin' || targetRole === 'manager') && activeRole === 'staff') {
      setPinModal({ open: true, targetRole, input: '' });
      return;
    }
    updateData((p) => ({ ...p, security: { ...(p.security || {}), activeRole: targetRole } }));
    toast(`Switched role to ${targetRole.toUpperCase()}`, 'success');
  };

  const exportAccountingCsv = (preset) => {
    if (!canExport) { toast('Exports are restricted to Manager/Admin roles', 'error'); return; }
    if (preset === 'tally') {
      const headers = ['Date', 'Voucher Type', 'Invoice No', 'Party Name', 'Taxable Value', 'GST Amount', 'Grand Total', 'Payment Mode'];
      const rows = data.bills.map((b) => [b.date, b.mode === 'wholesale' ? 'B2B Sales' : 'B2C Sales', b.invoiceNo, b.customer, b.taxable.toFixed(2), b.totalGst.toFixed(2), b.grandTotal.toFixed(2), b.payMode].map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','));
      downloadFile([headers.join(','), ...rows].join('\n'), `avier_tally_quickbooks_sales_${todayISO()}.csv`, 'text/csv;charset=utf-8;');
      toast('Tally / QuickBooks Sales CSV exported', 'success');
    } else {
      const headers = ['Handle', 'Title', 'Variant SKU', 'Variant Price', 'Variant Inventory Qty', 'Bin Location', 'Batch No', 'Status'];
      const rows = data.items.map((it) => [it.sku.toLowerCase(), it.name, it.sku, it.retail, getAvailableQty(it), it.binLocation || '', it.batchNo || '', getAvailableQty(it) > 0 ? 'active' : 'draft'].map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','));
      downloadFile([headers.join(','), ...rows].join('\n'), `avier_pos_ecommerce_sync_${todayISO()}.csv`, 'text/csv;charset=utf-8;');
      toast('POS / E-Commerce Stock Sync CSV exported', 'success');
    }
  };

  const inTransitCount = (data.shipments || []).filter((s) => s.status === 'in_transit').length;
  const pendingScanCount = (data.scanQueue || []).filter((q) => !q.synced).length;
  const openPoCount = (data.purchaseOrders || []).filter((po) => po.status === 'draft' || po.status === 'ordered').length;

  const navItems = [
    { id: 'dashboard', label: 'Dashboard & Analytics', icon: LayoutDashboard },
    { id: 'inventory', label: 'Inventory', icon: Package, badge: lowCountAll },
    { id: 'scanner', label: 'Floor Scanner', icon: ScanBarcode, badge: pendingScanCount },
    { id: 'locations', label: 'Locations & Bins', icon: Warehouse },
    { id: 'transfers', label: 'Transfers & Transit', icon: Truck, badge: inTransitCount },
    { id: 'purchasing', label: 'Purchasing & POs', icon: ShoppingCart, badge: openPoCount },
    { id: 'kits', label: 'Kits & Assemblies', icon: Boxes },
    { id: 'billing', label: 'Billing & Challan', icon: Receipt },
    { id: 'audit', label: 'Cycle Count & Audit', icon: ClipboardCheck },
    { id: 'khata', label: 'Party Khata', icon: BookOpen },
    { id: 'ledger', label: 'Audit Trail', icon: History },
    { id: 'settings', label: 'Roles, Sync & Backup', icon: Settings }
  ];

  const pageTitles = {
    dashboard: 'Dashboard & Analytics', inventory: 'Inventory', scanner: 'Floor Scanner & Labels',
    locations: 'Locations & Bins', transfers: 'Transfers & Transit', purchasing: 'Purchasing & Replenishment',
    kits: 'Kits & Assemblies', billing: 'Billing & Challan', audit: 'Cycle Count & Audit',
    khata: 'Party Khata', ledger: 'Immutable Audit Trail', settings: 'Roles, Sync & Backup'
  };

  const selectedParty = data.parties.find((p) => p.id === selectedPartyId) || null;

  // Semantic stock status badge helper (strictly reserved for stock health)
  const StatusBadge = ({ status }) => {
    if (status === 'out') return <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-[#fef2f2] text-[#b91c1c] dark:bg-red-500/20 dark:text-red-300">Out of stock</span>;
    if (status === 'low') return <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-[#fef3c7] text-[#92400e] dark:bg-amber-500/20 dark:text-amber-300">Low stock</span>;
    return <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-[#f0fdf4] text-[#166534] dark:bg-emerald-500/20 dark:text-emerald-300">Healthy</span>;
  };

  return (
    <div
      style={{
        '--vs-primary': activeTheme.primary,
        '--vs-primary-hover': activeTheme.primaryHover,
        '--vs-tint': darkMode ? `${activeTheme.primary}33` : activeTheme.tint,
        '--vs-ink': darkMode ? '#f5f5f4' : activeTheme.ink,
        '--vs-bg': darkMode ? '#0b0f14' : activeTheme.bg,
        '--vs-surface': darkMode ? '#121821' : activeTheme.surface,
        '--vs-sidebar': darkMode ? '#0f151d' : activeTheme.sidebar,
        '--vs-border': darkMode ? '#243040' : activeTheme.border,
        backgroundColor: 'var(--vs-bg)'
      }}
      className={`vs-app min-h-screen flex font-sans antialiased transition-colors duration-200 ${darkMode ? 'dark vs-dark text-[#e6edf3]' : 'text-[#1c1917]'}`}
    >
      <style>{`
        @keyframes vsIndeterminate {
          0% { left: -35%; right: 100%; }
          60% { left: 100%; right: -90%; }
          100% { left: 100%; right: -90%; }
        }
        @keyframes vsShimmer {
          0% { background-position: -400px 0; }
          100% { background-position: 400px 0; }
        }
        @keyframes avierFadeUp {
          0% { opacity: 0; transform: translateY(14px) scale(0.98); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes avierPulseRing {
          0% { transform: scale(0.94); opacity: 0.55; }
          50% { transform: scale(1.16); opacity: 0.14; }
          100% { transform: scale(0.94); opacity: 0.55; }
        }
        @keyframes avierTilePop {
          0% { opacity: 0.25; transform: scale(0.84); }
          50% { opacity: 1; transform: scale(1.04); }
          100% { opacity: 0.85; transform: scale(1); }
        }
        @keyframes avierSweep {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(220%); }
        }
        .avier-fade-up { animation: avierFadeUp 0.55s cubic-bezier(0.16, 1, 0.3, 1) both; }
        .avier-fade-up-d1 { animation: avierFadeUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) 0.12s both; }
        .avier-fade-up-d2 { animation: avierFadeUp 0.65s cubic-bezier(0.16, 1, 0.3, 1) 0.24s both; }
        .avier-pulse-ring { animation: avierPulseRing 2.2s ease-in-out infinite; }
        .avier-sweep { animation: avierSweep 1.6s ease-in-out infinite; }
        .vs-bar { position: relative; height: 3px; width: 100%; overflow: hidden; background: var(--vs-tint); }
        .vs-bar::before { content: ''; position: absolute; top: 0; bottom: 0; background: var(--vs-primary); animation: vsIndeterminate 1.2s cubic-bezier(0.65,0.815,0.735,0.395) infinite; }
        .vs-skel { background: linear-gradient(90deg, rgba(140,134,125,0.14) 25%, rgba(140,134,125,0.24) 50%, rgba(140,134,125,0.14) 75%); background-size: 800px 100%; animation: vsShimmer 1.3s ease-in-out infinite; border-radius: 6px; }
        .vs-surface { background-color: var(--vs-surface) !important; border-color: var(--vs-border) !important; }
        .vs-sidebar { background-color: var(--vs-sidebar) !important; border-color: var(--vs-border) !important; }
        .vs-btn-primary { background-color: var(--vs-primary) !important; color: #ffffff !important; }
        .vs-btn-primary:hover { background-color: var(--vs-primary-hover) !important; }
        .vs-muted { color: #4b4640; }
        .vs-dark .vs-muted { color: #9aa6b5; }
        .vs-dark input, .vs-dark select, .vs-dark textarea { background-color: #0e141c !important; border-color: #2b384a !important; color: #e6edf3 !important; }
        .vs-dark [role="dialog"] { background-color: #121821 !important; border-color: #243040 !important; color: #e6edf3 !important; }
        .vs-dark .recharts-cartesian-grid-horizontal line, .vs-dark .recharts-cartesian-grid-vertical line { stroke: #243040 !important; }
        .vs-dark .recharts-default-tooltip { background-color: #161e29 !important; border-color: #2b384a !important; color: #e6edf3 !important; }
      `}</style>

      {/* Google-Minimal 5-Second Avier Workspace Splash Screen */}
      {bootLoading && (
        <div
          className={`fixed inset-0 z-[100] flex flex-col items-center justify-between px-6 py-12 transition-opacity duration-300 ${bootFading ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
          style={{ backgroundColor: 'var(--vs-bg)' }}
        >
          <div className="h-6" />

          <div className="flex flex-col items-center gap-6 avier-fade-up">
            <div className="relative flex items-center justify-center">
              <div
                className="absolute w-20 h-20 rounded-2xl avier-pulse-ring"
                style={{ backgroundColor: 'var(--vs-tint)' }}
              />
              <div
                className="relative w-16 h-16 rounded-2xl flex items-center justify-center shadow-sm"
                style={{ backgroundColor: activeTheme.primary }}
              >
                <Package className="w-8 h-8 text-white" />
              </div>
            </div>
            <div className="text-center space-y-1">
              <div className="text-xl font-semibold tracking-tight">Avier Stock Manager</div>
            </div>
            <div className="w-44">
              <div className="vs-bar rounded-full" />
            </div>
          </div>

          <div className="flex items-center gap-2 pb-2 avier-fade-up-d2">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="2" y="2" width="9" height="9" rx="2.2" fill={activeTheme.primary} style={{ animation: 'avierTilePop 2.2s ease-in-out 0s infinite' }} />
              <rect x="13" y="2" width="9" height="9" rx="2.2" fill={activeTheme.primary} fillOpacity="0.55" style={{ animation: 'avierTilePop 2.2s ease-in-out 0.3s infinite' }} />
              <rect x="2" y="13" width="9" height="9" rx="2.2" fill={activeTheme.primary} fillOpacity="0.55" style={{ animation: 'avierTilePop 2.2s ease-in-out 0.6s infinite' }} />
              <rect x="13" y="13" width="9" height="9" rx="2.2" fill={activeTheme.primary} fillOpacity="0.28" style={{ animation: 'avierTilePop 2.2s ease-in-out 0.9s infinite' }} />
            </svg>
            <span className="text-base tracking-tight">
              <span className="font-semibold" style={{ color: 'var(--vs-ink)' }}>Avier</span>{' '}
              <span className="font-normal vs-muted">Workspace</span>
            </span>
          </div>
        </div>
      )}

      {/* Simple Zero-Password Email -> 16-Digit ID Login Page */}
      {!bootLoading && !data.auth?.loggedIn && (() => {
        const previewId16 = generate16DigitUserId(loginEmail);
        const adminPairingStr = previewId16 ? buildPairingPayload(previewId16, loginEmail, data.business?.name || 'Avier Stock Manager') : '';
        return (
          <div
            className="fixed inset-0 z-[90] overflow-y-auto flex flex-col items-center justify-center px-4 py-8"
            style={{ backgroundColor: 'var(--vs-bg)' }}
          >
            <div className="w-full max-w-lg space-y-5 avier-fade-up">
              <div className="flex flex-col items-center text-center gap-2.5">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center shadow-sm" style={{ backgroundColor: activeTheme.primary }}>
                  <Package className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold tracking-tight">Avier Stock Manager</h1>
                  <p className="text-xs vs-muted mt-0.5">Instant workspace access · No password or verification needed</p>
                </div>
              </div>

              <Card className="vs-surface border shadow-md">
                <CardContent className="p-5 sm:p-6">
                  <form onSubmit={handleSimpleLogin} className="space-y-4">
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" /> Email Address *</Label>
                        <Input
                          type="email"
                          required
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          placeholder="name@shop.com"
                          className="h-9"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Display Name (Optional)</Label>
                        <Input
                          value={loginName}
                          onChange={(e) => setLoginName(e.target.value)}
                          placeholder="Auto from email"
                          className="h-9"
                        />
                      </div>
                    </div>

                    {/* Auto-Generated 16-Digit User ID */}
                    <div className="rounded-md border p-3 flex items-center justify-between gap-2" style={{ borderColor: 'var(--vs-border)', backgroundColor: 'var(--vs-tint)' }}>
                      <div className="min-w-0">
                        <div className="text-[10.5px] font-semibold uppercase tracking-wider vs-muted">Your 16-Digit User ID</div>
                        <div className="font-mono text-sm sm:text-base font-bold tracking-wider tabular-nums mt-0.5" style={{ color: 'var(--vs-ink)' }}>
                          {previewId16 || '••••-••••-••••-••••'}
                        </div>
                      </div>
                      {previewId16 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs gap-1 shrink-0 vs-surface"
                          onClick={() => { navigator.clipboard?.writeText(previewId16); toast('16-digit User ID copied', 'success'); }}
                        >
                          <Copy className="w-3.5 h-3.5" /> Copy
                        </Button>
                      )}
                    </div>

                    {/* Role Selection */}
                    <div className="space-y-1.5">
                      <Label className="text-xs">Choose Your Role</Label>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: 'admin', label: 'Admin', desc: 'Full control + QR host' },
                          { id: 'manager', label: 'Manager', desc: 'Cost, POs & audits' },
                          { id: 'staff', label: 'Staff', desc: 'Scan, pick & bill' }
                        ].map((r) => (
                          <button
                            type="button"
                            key={r.id}
                            onClick={() => { setLoginRole(r.id); stopQrCamera(); }}
                            className="p-2.5 rounded-md border text-left transition"
                            style={{ borderColor: loginRole === r.id ? activeTheme.primary : 'var(--vs-border)', borderWidth: loginRole === r.id ? '2px' : '1px' }}
                          >
                            <div className="text-xs font-semibold flex items-center justify-between">
                              <span>{r.label}</span>
                              {loginRole === r.id && <Check className="w-3.5 h-3.5" style={{ color: activeTheme.primary }} />}
                            </div>
                            <div className="text-[10.5px] vs-muted mt-0.5">{r.desc}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Admin QR Display OR Staff QR Scanner */}
                    {loginRole === 'admin' ? (
                      previewId16 && (
                        <div className="rounded-md border p-3.5 flex flex-col sm:flex-row items-center gap-4" style={{ borderColor: 'var(--vs-border)' }}>
                          <QrMatrixSvg value={adminPairingStr} size={124} fg={activeTheme.primary} />
                          <div className="space-y-1.5 text-center sm:text-left flex-1">
                            <div className="text-xs font-semibold flex items-center justify-center sm:justify-start gap-1.5">
                              <QrCode className="w-4 h-4" style={{ color: activeTheme.primary }} /> Admin Pairing QR
                            </div>
                            <p className="text-[11.5px] vs-muted leading-relaxed">
                              Staff members can scan this QR from their device to pair with your Admin ID (<strong>{previewId16}</strong>). You can also open this QR anytime from the sidebar.
                            </p>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 text-[11px] gap-1"
                              onClick={() => { navigator.clipboard?.writeText(adminPairingStr); toast('Admin pairing code copied', 'success'); }}
                            >
                              <Copy className="w-3 h-3" /> Copy Pairing Code
                            </Button>
                          </div>
                        </div>
                      )
                    ) : (
                      <div className="rounded-md border p-3.5 space-y-2.5" style={{ borderColor: 'var(--vs-border)' }}>
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-xs font-semibold flex items-center gap-1.5">
                            <QrCode className="w-4 h-4" style={{ color: activeTheme.primary }} /> Pair with Admin (QR Scan)
                          </div>
                          {!qrCamActive ? (
                            <Button type="button" variant="outline" size="sm" className="h-7 text-[11px] gap-1" onClick={() => startQrPairCamera(false)}>
                              <Camera className="w-3.5 h-3.5" /> Scan Admin QR
                            </Button>
                          ) : (
                            <Button type="button" variant="destructive" size="sm" className="h-7 text-[11px] gap-1" onClick={stopQrCamera}>
                              <X className="w-3.5 h-3.5" /> Stop Camera
                            </Button>
                          )}
                        </div>

                        {qrCamActive && (
                          <div className="relative rounded-md overflow-hidden border bg-black min-h-[200px] max-h-60">
                            {'BarcodeDetector' in window ? (
                              <>
                                <video ref={qrVideoRef} playsInline muted className="w-full h-full object-cover" />
                                <div className="absolute inset-8 border-2 border-white/75 rounded-lg pointer-events-none" />
                              </>
                            ) : (
                              <div id="avier-pair-html5qr" className="w-full" />
                            )}
                          </div>
                        )}
                        {qrCamError && <div className="text-[11px] vs-muted">{qrCamError}</div>}

                        {pairedAdmin ? (
                          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-[#f0fdf4] text-[#166534] dark:bg-emerald-500/15 dark:text-emerald-300 text-xs">
                            <span className="flex items-center gap-1.5 font-medium truncate">
                              <UserCheck className="w-4 h-4 shrink-0" />
                              Linked to Admin {pairedAdmin.adminId16}{pairedAdmin.adminEmail ? ` (${pairedAdmin.adminEmail})` : ''}
                            </span>
                            <button type="button" className="text-[11px] underline shrink-0" onClick={() => setPairedAdmin(null)}>Unlink</button>
                          </div>
                        ) : (
                          <div className="flex gap-2">
                            <Input
                              value={pairInput}
                              onChange={(e) => setPairInput(e.target.value)}
                              placeholder="Or paste Admin 16-digit ID / pairing code..."
                              className="h-8 text-xs font-mono"
                            />
                            <Button type="button" variant="outline" size="sm" className="h-8 text-xs shrink-0" onClick={() => applyPairingString(pairInput, false)}>Link</Button>
                          </div>
                        )}
                      </div>
                    )}

                    <Button type="submit" className="w-full h-10 vs-btn-primary font-semibold">
                      Continue as {loginRole.charAt(0).toUpperCase() + loginRole.slice(1)}
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <div className="flex items-center justify-center gap-2 text-xs vs-muted">
                <span>Part of</span>
                <span className="font-semibold" style={{ color: 'var(--vs-ink)' }}>Avier Workspace</span>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Mobile Drawer Backdrop */}
      {drawerOpen && <div className="fixed inset-0 bg-black/45 z-30 md:hidden" onClick={() => setDrawerOpen(false)} />}

      {/* Sidebar (30% structural tier) */}
      <aside className={`vs-sidebar fixed top-0 left-0 bottom-0 w-60 border-r z-40 flex flex-col transition-transform duration-200 md:translate-x-0 ${drawerOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="px-4 py-4 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-md flex items-center justify-center shrink-0" style={{ backgroundColor: activeTheme.primary }}>
            <Package className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold tracking-tight leading-tight truncate">Avier Stock Manager</div>
            <div className="text-[11px] vs-muted truncate">Retail &amp; Wholesale</div>
          </div>
        </div>
        <Separator className="opacity-60" />

        <nav className="flex-1 overflow-y-auto p-2.5 space-y-0.5">
          {navItems.map(({ id, label, icon: Icon, badge }) => {
            const active = activeView === id;
            return (
              <button
                key={id}
                onClick={() => navigateTo(id)}
                style={active ? { backgroundColor: 'var(--vs-tint)', color: 'var(--vs-ink)' } : undefined}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-[13px] transition text-left ${active ? 'font-semibold' : 'font-medium hover:bg-black/5 dark:hover:bg-white/5'}`}
              >
                <Icon className="w-4 h-4 shrink-0 opacity-85" />
                <span className="truncate">{label}</span>
                {badge > 0 && (
                  <span className="ml-auto px-1.5 py-0.5 rounded text-[10.5px] font-bold bg-[#b91c1c] text-white">{badge}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t space-y-2" style={{ borderColor: 'var(--vs-border)' }}>
          <div className="rounded-md border p-2 space-y-1.5" style={{ borderColor: 'var(--vs-border)' }}>
            <div className="flex items-center justify-between gap-1.5 text-[11px]">
              <span className="flex items-center gap-1.5 font-semibold truncate">
                <Shield className="w-3.5 h-3.5 shrink-0" style={{ color: activeTheme.primary }} />
                <span className="truncate">{activeUser}</span>
              </span>
              <Badge variant="secondary" className="text-[10px] uppercase px-1.5 py-0">{activeRole}</Badge>
            </div>
            {data.auth?.userId16 && (
              <div className="font-mono text-[10px] vs-muted truncate" title={data.auth.userId16}>ID: {data.auth.userId16}</div>
            )}
            {data.auth?.linkedAdminId && activeRole !== 'admin' && (
              <div className="text-[10px] text-[#166534] dark:text-emerald-400 truncate">Linked: {data.auth.linkedAdminId}</div>
            )}
            <div className="flex gap-1 pt-0.5">
              <Button variant="outline" size="sm" className="flex-1 h-7 text-[10.5px] gap-1 px-2" onClick={() => setQrModalOpen(true)}>
                <QrCode className="w-3 h-3" /> {activeRole === 'admin' ? 'Team QR' : 'Pair QR'}
              </Button>
              <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" title="Switch Account / Sign Out" onClick={handleSignOut}>
                <LogOut className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
          <div className="text-[11px] vs-muted flex items-center gap-2 px-1">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" style={{ color: activeTheme.primary }} />
            <span className="truncate">{savedLabel}</span>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 md:ml-60 min-w-0 flex flex-col">
        {/* Top AppBar */}
        <header className="sticky top-0 z-20 h-14 border-b px-3 md:px-6 flex items-center justify-between gap-2 backdrop-blur-md" style={{ backgroundColor: darkMode ? 'rgba(15,21,29,0.92)' : 'rgba(244,241,236,0.92)', borderColor: 'var(--vs-border)' }}>
          <div className="flex items-center gap-2 min-w-0">
            <Button variant="ghost" size="icon" className="md:hidden h-9 w-9" onClick={() => setDrawerOpen(true)} aria-label="Menu">
              <Menu className="w-5 h-5" />
            </Button>
            <h1 className="text-[16px] md:text-[17px] font-semibold tracking-tight truncate">{pageTitles[activeView]}</h1>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => { setCmdOpen(true); setCmdQuery(''); }} className="hidden md:inline-flex gap-2 h-8 text-xs vs-surface">
              <Search className="w-3.5 h-3.5 opacity-70" />
              <span className="vs-muted">Quick jump…</span>
              <kbd className="px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 text-[10px]">⌘K</kbd>
            </Button>
            <Button variant="outline" size="icon" onClick={() => setDarkMode((d) => !d)} className="h-8 w-8 vs-surface" aria-label="Toggle dark mode">
              {darkMode ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4" />}
            </Button>
            <Button variant="outline" size="sm" onClick={() => data.items.length ? setStockModal({ open: true, itemId: null }) : toast('Add an item or import .xls first', 'error')} className="h-8 text-xs vs-surface gap-1.5">
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Stock In / Out</span>
            </Button>
            <Button size="sm" onClick={() => setItemModal({ open: true, item: null })} className="h-8 text-xs vs-btn-primary gap-1">
              <Plus className="w-3.5 h-3.5" /> Add Item
            </Button>
          </div>
        </header>

        {/* Google-style Linear Progress Bar */}
        <div className="h-[3px] w-full shrink-0">{navLoading && <div className="vs-bar" />}</div>

        <main className="p-4 md:p-6 pb-28 md:pb-16 max-w-[1380px] w-full mx-auto">
          {navLoading ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                {[0, 1, 2, 3].map((i) => (
                  <Card key={i} className="vs-surface p-5 space-y-2.5">
                    <div className="vs-skel h-3 w-24" />
                    <div className="vs-skel h-7 w-28" />
                    <div className="vs-skel h-2.5 w-32" />
                  </Card>
                ))}
              </div>
              <Card className="vs-surface p-5 space-y-3">
                <div className="vs-skel h-4 w-44" />
                <div className="vs-skel h-44 w-full" />
              </Card>
            </div>
          ) : (
            <>
              {/* DASHBOARD */}
              {activeView === 'dashboard' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-medium vs-muted">
                      {data.business.name ? `${data.business.name} · ` : ''}{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Tabs value={dashTab} onValueChange={setDashTab}>
                        <TabsList className="h-8">
                          <TabsTrigger value="overview" className="text-xs px-2.5">Overview</TabsTrigger>
                          <TabsTrigger value="analytics" className="text-xs px-2.5 gap-1"><TrendingUp className="w-3 h-3" /> Analytics</TabsTrigger>
                        </TabsList>
                      </Tabs>
                      <Button variant="outline" size="sm" onClick={() => navigateTo('scanner')} className="h-8 text-xs vs-surface gap-1"><ScanBarcode className="w-3.5 h-3.5" /> Scan</Button>
                      <Button variant="outline" size="sm" onClick={() => navigateTo('purchasing')} className="h-8 text-xs vs-surface gap-1"><ShoppingCart className="w-3.5 h-3.5" /> POs</Button>
                      <Button variant="outline" size="sm" onClick={() => navigateTo('billing')} className="h-8 text-xs vs-surface gap-1"><Receipt className="w-3.5 h-3.5" /> Bill</Button>
                    </div>
                  </div>

                  {dashTab === 'analytics' && (() => {
                    const totalReserved = data.items.reduce((s, it) => s + getReservedQty(it), 0);
                    const totalAvailable = data.items.reduce((s, it) => s + getAvailableQty(it), 0);
                    const outByItem = {};
                    const cutoff30 = Date.now() - 30 * 86400000;
                    data.ledger.forEach((l) => {
                      if (l.type === 'out' && l.itemId) {
                        const dt = new Date(l.date).getTime();
                        if (!Number.isNaN(dt) && dt >= cutoff30) outByItem[l.itemId] = (outByItem[l.itemId] || 0) + Math.abs(Number(l.qty) || 0);
                      }
                    });
                    const deadStock = data.items.filter((it) => getTotalQty(it) > 0 && !(outByItem[it.id] > 0));
                    const totalOut30 = Object.values(outByItem).reduce((a, b) => a + b, 0);
                    const turnoverRate = dashStats.totalUnits > 0 ? ((totalOut30 / dashStats.totalUnits) * 12).toFixed(1) : '0.0';
                    const expiringItems = data.items.map((it) => ({ it, exp: getExpiryState(it.expiryDate) })).filter((x) => x.exp && (x.exp.state === 'expired' || x.exp.state === 'soon'));
                    const catMarginMap = {};
                    data.items.forEach((it) => {
                      const q = getTotalQty(it);
                      if (!catMarginMap[it.group]) catMarginMap[it.group] = { name: it.group, cost: 0, retail: 0 };
                      catMarginMap[it.group].cost += q * (Number(it.cost) || 0);
                      catMarginMap[it.group].retail += q * (Number(it.retail) || 0);
                    });
                    const marginChart = Object.values(catMarginMap).map((c) => ({
                      name: c.name,
                      marginPct: c.retail > 0 ? Math.round(((c.retail - c.cost) / c.retail) * 100) : 0,
                      retail: c.retail
                    })).filter((c) => c.retail > 0).sort((a, b) => b.marginPct - a.marginPct).slice(0, 7);

                    return (
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                          <Card className="vs-surface"><CardContent className="p-4"><div className="text-xs vs-muted mb-1">Available / Reserved</div><div className="text-xl font-semibold tabular-nums">{totalAvailable.toLocaleString('en-IN')}</div><div className="text-[11px] vs-muted">{totalReserved} reserved · {inTransitCount} in-transit</div></CardContent></Card>
                          <Card className="vs-surface"><CardContent className="p-4"><div className="text-xs vs-muted mb-1">Annualized Turnover</div><div className="text-xl font-semibold tabular-nums">{turnoverRate}×</div><div className="text-[11px] vs-muted">{totalOut30} units sold (30d)</div></CardContent></Card>
                          <Card className="vs-surface"><CardContent className="p-4"><div className="text-xs vs-muted mb-1">Slow / Dead Stock</div><div className={`text-xl font-semibold tabular-nums ${deadStock.length > 0 ? 'text-[#92400e] dark:text-amber-400' : ''}`}>{deadStock.length} SKUs</div><div className="text-[11px] vs-muted">Zero outbound in 30 days</div></CardContent></Card>
                          <Card className="vs-surface"><CardContent className="p-4"><div className="text-xs vs-muted mb-1">FEFO / Expiry Watch</div><div className={`text-xl font-semibold tabular-nums ${expiringItems.length > 0 ? 'text-[#b91c1c] dark:text-red-400' : ''}`}>{expiringItems.length} Lots</div><div className="text-[11px] vs-muted">Expired or ≤ 30 days</div></CardContent></Card>
                        </div>

                        <div className="grid lg:grid-cols-2 gap-4">
                          <Card className="vs-surface">
                            <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center justify-between"><span>Category Gross Margin (%)</span>{!canViewCost && <Badge variant="outline" className="text-[10px] gap-1"><Lock className="w-3 h-3" /> Restricted</Badge>}</CardTitle></CardHeader>
                            <CardContent>
                              {!canViewCost ? (
                                <div className="h-56 flex flex-col items-center justify-center text-xs vs-muted gap-2"><Lock className="w-5 h-5" /> Cost &amp; margin analytics require Manager or Admin role.</div>
                              ) : marginChart.length > 0 ? (
                                <div className="h-56">
                                  <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={marginChart} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                                      <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
                                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                                      <YAxis tick={{ fontSize: 11 }} unit="%" />
                                      <Tooltip formatter={(v) => [`${v}%`, 'Est. Margin']} />
                                      <Bar dataKey="marginPct" radius={[5, 5, 0, 0]} fill={activeTheme.primary} />
                                    </BarChart>
                                  </ResponsiveContainer>
                                </div>
                              ) : <div className="h-56 flex items-center justify-center text-xs vs-muted">Add cost &amp; retail prices to view margins.</div>}
                            </CardContent>
                          </Card>

                          <Card className="vs-surface">
                            <CardHeader className="pb-2"><CardTitle className="text-sm">Dead / Slow-Moving Stock (30d)</CardTitle></CardHeader>
                            <CardContent className="p-0">
                              <Table>
                                <TableHeader><TableRow><TableHead>Item / SKU</TableHead><TableHead>Bin</TableHead><TableHead className="text-right">On-Hand</TableHead><TableHead className="text-right">Value</TableHead></TableRow></TableHeader>
                                <TableBody>
                                  {!deadStock.length ? <TableRow><TableCell colSpan={4} className="p-6 text-center text-xs vs-muted">No slow-moving stock detected.</TableCell></TableRow> : deadStock.slice(0, 6).map((it) => (
                                    <TableRow key={it.id}>
                                      <TableCell className="text-xs font-medium">{it.name}<div className="text-[11px] vs-muted">{it.sku}</div></TableCell>
                                      <TableCell className="text-xs vs-muted">{it.binLocation || '—'}</TableCell>
                                      <TableCell className="text-right tabular-nums text-xs font-semibold">{getTotalQty(it)} {it.unit}</TableCell>
                                      <TableCell className="text-right tabular-nums text-xs">{canViewCost ? formatINR(getTotalQty(it) * (Number(it.cost) || 0)) : '••••'}</TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            </CardContent>
                          </Card>
                        </div>

                        {expiringItems.length > 0 && (
                          <Card className="vs-surface">
                            <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><CalendarClock className="w-4 h-4 text-[#b91c1c]" /> FEFO Expiring &amp; Expired Lots</CardTitle></CardHeader>
                            <CardContent className="p-0">
                              <Table>
                                <TableHeader><TableRow><TableHead>Item</TableHead><TableHead>Batch / Lot</TableHead><TableHead>Expiry Date</TableHead><TableHead className="text-right">Status</TableHead></TableRow></TableHeader>
                                <TableBody>
                                  {expiringItems.map(({ it, exp }) => (
                                    <TableRow key={it.id}>
                                      <TableCell className="text-xs font-medium">{it.name}</TableCell>
                                      <TableCell className="text-xs vs-muted">{it.batchNo || '—'}</TableCell>
                                      <TableCell className="text-xs tabular-nums">{it.expiryDate}</TableCell>
                                      <TableCell className="text-right">
                                        <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${exp.state === 'expired' ? 'bg-[#fef2f2] text-[#b91c1c]' : 'bg-[#fef3c7] text-[#92400e]'}`}>
                                          {exp.state === 'expired' ? `Expired ${Math.abs(exp.days)}d ago` : `In ${exp.days}d`}
                                        </span>
                                      </TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            </CardContent>
                          </Card>
                        )}
                      </div>
                    );
                  })()}

                  {dashTab === 'overview' && (<>
                  {data.items.length === 0 && (
                    <Card className="vs-surface" style={{ borderLeft: `4px solid ${activeTheme.primary}` }}>
                      <CardHeader className="pb-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <CardTitle className="text-base">Set up your inventory workspace</CardTitle>
                            <CardDescription className="vs-muted mt-0.5">Clean start with zero sample data. All records stay offline on your device.</CardDescription>
                          </div>
                          <div className="flex gap-2">
                            <Button size="sm" onClick={() => setItemModal({ open: true, item: null })} className="vs-btn-primary">Add item</Button>
                            <Button variant="outline" size="sm" onClick={() => navigateTo('inventory')} className="vs-surface">Import .xls / .csv</Button>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="grid sm:grid-cols-3 gap-3 pt-0">
                        {[
                          { step: '01', title: 'Configure locations', desc: 'Add retail showrooms, godowns, or wholesale depots.', fn: () => navigateTo('locations') },
                          { step: '02', title: 'Load stock list', desc: 'Import Excel .xls/.csv sheets with Smart Merge or add SKUs.', fn: () => navigateTo('inventory') },
                          { step: '03', title: 'Track & bill', desc: 'Run multi-location Stock In/Out, GST bills, audits & khata.', fn: () => navigateTo('billing') }
                        ].map((s) => (
                          <button key={s.step} onClick={s.fn} className="text-left p-3 rounded-md border hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition" style={{ borderColor: 'var(--vs-border)' }}>
                            <div className="text-[10.5px] font-semibold tracking-wider vs-muted mb-1">STEP {s.step}</div>
                            <div className="text-xs font-semibold">{s.title}</div>
                            <div className="text-[11.5px] vs-muted mt-0.5">{s.desc}</div>
                          </button>
                        ))}
                      </CardContent>
                    </Card>
                  )}

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                    {[
                      { label: canViewCost ? 'Stock Value (Cost)' : 'Stock Value (Retail)', val: canViewCost ? formatINR(dashStats.costVal) : formatINR(dashStats.retailVal), sub: canViewCost ? `Retail ${formatINR(dashStats.retailVal)} · Est. ${dashStats.marginPct}% margin` : 'Cost & margin restricted to Manager/Admin', icon: canViewCost ? IndianRupee : Lock },
                      { label: 'SKUs / Total Units', val: `${data.items.length}`, sub: `${dashStats.totalUnits.toLocaleString('en-IN')} units · ${data.locations.length} location${data.locations.length === 1 ? '' : 's'}`, icon: Layers },
                      { label: 'Stock Health Alerts', val: `${dashStats.lowCount + dashStats.outCount}`, sub: `${dashStats.outCount} out · ${dashStats.lowCount} low stock`, icon: AlertTriangle, semantic: (dashStats.lowCount + dashStats.outCount) > 0 ? 'danger' : 'healthy' },
                      { label: "Today's Billing", val: formatINR(dashStats.todaySales), sub: `${dashStats.todayBillCount} today · ${data.bills.length} total bills`, icon: Receipt }
                    ].map((k) => {
                      const Icon = k.icon;
                      return (
                        <Card key={k.label} className="vs-surface">
                          <CardContent className="p-4 md:p-5">
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <span className="text-xs font-medium vs-muted">{k.label}</span>
                              <Icon className={`w-4 h-4 ${k.semantic === 'danger' ? 'text-[#b91c1c] dark:text-red-400' : k.semantic === 'healthy' ? 'text-[#166534] dark:text-emerald-400' : 'vs-muted'}`} />
                            </div>
                            <div className={`text-xl md:text-2xl font-semibold tabular-nums ${k.semantic === 'danger' ? 'text-[#b91c1c] dark:text-red-400' : ''}`}>{k.val}</div>
                            <div className="text-[11.5px] vs-muted mt-1">{k.sub}</div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>

                  <div className="grid lg:grid-cols-2 gap-4">
                    <Card className="vs-surface">
                      <CardHeader className="pb-2"><CardTitle className="text-sm">Stock Value by Location (Cost)</CardTitle></CardHeader>
                      <CardContent>
                        <div className="h-60">
                          {dashStats.locChart.some((x) => x.value > 0) ? (
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={dashStats.locChart} margin={{ top: 6, right: 8, left: 0, bottom: 4 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#d8d2c7" />
                                <XAxis dataKey="name" tick={{ fontSize: 11.5, fill: darkMode ? '#9aa6b5' : '#4b4640' }} />
                                <YAxis tick={{ fontSize: 11.5, fill: darkMode ? '#9aa6b5' : '#4b4640' }} />
                                <Tooltip formatter={(v) => [formatINR(v), 'Cost Value']} />
                                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                                  {dashStats.locChart.map((_, i) => <Cell key={i} fill={activeTheme.chart[i % activeTheme.chart.length]} />)}
                                </Bar>
                              </BarChart>
                            </ResponsiveContainer>
                          ) : <div className="h-full flex items-center justify-center text-xs vs-muted">Add items with cost prices to view location breakdown.</div>}
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="vs-surface">
                      <CardHeader className="pb-2"><CardTitle className="text-sm">Top Product Groups by Value</CardTitle></CardHeader>
                      <CardContent>
                        <div className="h-60">
                          {dashStats.catChart.some((x) => x.value > 0) ? (
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={dashStats.catChart} layout="vertical" margin={{ top: 6, right: 14, left: 8, bottom: 4 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#d8d2c7" />
                                <XAxis type="number" tick={{ fontSize: 11, fill: darkMode ? '#9aa6b5' : '#4b4640' }} />
                                <YAxis type="category" dataKey="name" width={92} tick={{ fontSize: 11.5, fill: darkMode ? '#e6edf3' : '#1c1917' }} />
                                <Tooltip formatter={(v) => [formatINR(v), 'Cost Value']} />
                                <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                                  {dashStats.catChart.map((_, i) => <Cell key={i} fill={activeTheme.chart[i % activeTheme.chart.length]} />)}
                                </Bar>
                              </BarChart>
                            </ResponsiveContainer>
                          ) : <div className="h-full flex items-center justify-center text-xs vs-muted">Product group valuation appears once items have cost prices.</div>}
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  <div className="grid lg:grid-cols-2 gap-4">
                    <Card className="vs-surface overflow-hidden">
                      <CardHeader className="py-3.5 flex flex-row items-center justify-between">
                        <CardTitle className="text-sm">Low Stock &amp; Notes Attention</CardTitle>
                        <Button variant="ghost" size="sm" onClick={() => navigateTo('inventory')} className="h-7 text-xs">View All</Button>
                      </CardHeader>
                      <CardContent className="p-0">
                        {data.items.filter((it) => getItemStatus(it) !== 'in' || it.note).length ? (
                          <Table>
                            <TableHeader>
                              <TableRow><TableHead>Item</TableHead><TableHead className="text-right">Qty</TableHead><TableHead>Status</TableHead></TableRow>
                            </TableHeader>
                            <TableBody>
                              {data.items.filter((it) => getItemStatus(it) !== 'in' || it.note).slice(0, 6).map((it) => {
                                const st = getItemStatus(it);
                                return (
                                  <TableRow key={it.id}>
                                    <TableCell className="font-medium text-xs">{it.name}<div className="text-[11px] vs-muted">{it.group}</div></TableCell>
                                    <TableCell className="text-right font-semibold tabular-nums text-xs">{getTotalQty(it)} {it.unit}</TableCell>
                                    <TableCell>
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <StatusBadge status={st} />
                                        {it.note && <Badge variant="secondary" className="text-[10.5px] font-normal">{it.note}</Badge>}
                                        {st !== 'in' && <Button variant="outline" size="sm" onClick={() => setStockModal({ open: true, itemId: it.id })} className="h-6 px-2 text-[10.5px]">+ Stock</Button>}
                                      </div>
                                    </TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                        ) : <div className="p-8 text-center text-xs vs-muted">No low-stock alerts or notes.</div>}
                      </CardContent>
                    </Card>

                    <Card className="vs-surface overflow-hidden">
                      <CardHeader className="py-3.5 flex flex-row items-center justify-between">
                        <CardTitle className="text-sm">Recent Movements</CardTitle>
                        <Button variant="ghost" size="sm" onClick={() => navigateTo('ledger')} className="h-7 text-xs">View Ledger</Button>
                      </CardHeader>
                      <CardContent className="p-0">
                        {data.ledger.length ? (
                          <Table>
                            <TableHeader>
                              <TableRow><TableHead>Type</TableHead><TableHead>Item</TableHead><TableHead className="text-right">Qty</TableHead><TableHead>Date</TableHead></TableRow>
                            </TableHeader>
                            <TableBody>
                              {data.ledger.slice(0, 6).map((l) => (
                                <TableRow key={l.id}>
                                  <TableCell><Badge variant="outline" className="text-[10.5px] capitalize">{l.type}</Badge></TableCell>
                                  <TableCell className="font-medium text-xs">{l.itemName}<div className="text-[11px] vs-muted">{l.locName}</div></TableCell>
                                  <TableCell className="text-right font-semibold tabular-nums text-xs">{l.qty > 0 ? `+${l.qty}` : l.qty}</TableCell>
                                  <TableCell className="text-xs vs-muted">{l.date}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        ) : <div className="p-8 text-center text-xs vs-muted">No stock movements logged yet.</div>}
                      </CardContent>
                    </Card>
                  </div>
                  </>)}
                </div>
              )}

              {/* INVENTORY */}
              {activeView === 'inventory' && (
                <Card className="vs-surface">
                  <CardContent className="p-4 md:p-5 space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative flex-1 min-w-[200px]">
                        <Search className="w-4 h-4 vs-muted absolute left-3 top-1/2 -translate-y-1/2" />
                        <Input ref={invSearchRef} value={invSearch} onChange={(e) => setInvSearch(e.target.value)} placeholder="Search item, SKU, HSN, or note... (Press /)" className="pl-9 h-9" />
                      </div>
                      <NativeSelect value={invCat} onChange={(e) => setInvCat(e.target.value)}>
                        <option value="all">All Groups</option>
                        {data.categories.map((c) => <option key={c} value={c}>{c}</option>)}
                      </NativeSelect>
                      <NativeSelect value={invLoc} onChange={(e) => setInvLoc(e.target.value)}>
                        <option value="all">All Locations</option>
                        {data.locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                      </NativeSelect>
                      <NativeSelect value={invStatus} onChange={(e) => setInvStatus(e.target.value)}>
                        <option value="all">All Status</option><option value="in">Healthy</option><option value="low">Low Stock</option><option value="out">Out of Stock</option><option value="notes">Has Note</option>
                      </NativeSelect>
                      <Tabs value={invPriceMode} onValueChange={setInvPriceMode}>
                        <TabsList className="h-9">
                          <TabsTrigger value="retail" className="text-xs">Retail</TabsTrigger>
                          <TabsTrigger value="wholesale" className="text-xs">Wholesale</TabsTrigger>
                        </TabsList>
                      </Tabs>
                      <label className="cursor-pointer inline-flex items-center gap-1.5 h-9 px-3 rounded-md text-xs font-medium vs-btn-primary transition">
                        <Upload className="w-3.5 h-3.5" /> Import .xls
                        <input type="file" accept=".xls,.csv,.tsv,.xml" className="hidden" onChange={(e) => { handleImportFile(e.target.files?.[0]); e.target.value = ''; }} />
                      </label>
                      <Button variant="outline" size="sm" onClick={exportXls} className="h-9 text-xs gap-1 vs-surface"><FileSpreadsheet className="w-3.5 h-3.5" /> .xls</Button>
                      <Button variant="outline" size="sm" onClick={exportCsv} className="h-9 text-xs gap-1 vs-surface"><Download className="w-3.5 h-3.5" /> CSV</Button>
                      <Tabs value={invLayout} onValueChange={setInvLayout}>
                        <TabsList className="h-9">
                          <TabsTrigger value="table" className="px-2.5" title="Table view"><List className="w-3.5 h-3.5" /></TabsTrigger>
                          <TabsTrigger value="grid" className="px-2.5" title="Card grid"><LayoutGrid className="w-3.5 h-3.5" /></TabsTrigger>
                        </TabsList>
                      </Tabs>
                    </div>

                    {invLayout === 'grid' ? (
                      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                        {!filteredInventory.length ? (
                          <div className="col-span-full p-10 text-center text-sm vs-muted">No matching items. Add an item or import an <code>.xls</code> / <code>.csv</code> file.</div>
                        ) : filteredInventory.map((it) => {
                          const st = getItemStatus(it, invLoc);
                          const dispQty = invLoc === 'all' ? getTotalQty(it) : (Number(it.stock?.[invLoc]) || 0);
                          const pct = Math.min(100, Math.round((dispQty / Math.max(1, (Number(it.minStock) || 5) * 2)) * 100));
                          return (
                            <Card key={it.id} className="vs-surface">
                              <CardContent className="p-4 space-y-3">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="font-semibold text-sm truncate">{it.name}</div>
                                    <div className="text-[11px] vs-muted">{it.group} · {it.sku}</div>
                                  </div>
                                  <StatusBadge status={st} />
                                </div>
                                <div className="flex items-end justify-between">
                                  <div>
                                    <div className="text-[11px] vs-muted">{invPriceMode === 'retail' ? 'Retail' : 'Wholesale'}</div>
                                    <div className="text-base font-bold tabular-nums">{formatINR(invPriceMode === 'retail' ? it.retail : it.wholesale)}</div>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    {invLoc !== 'all' && <Button variant="outline" size="icon" className="h-6 w-6" onClick={() => quickAdjustOne(it, invLoc, -1)}><Minus className="w-3 h-3" /></Button>}
                                    <span className="text-base font-bold tabular-nums">{dispQty} <span className="text-xs font-normal vs-muted">{it.unit}</span></span>
                                    {invLoc !== 'all' && <Button variant="outline" size="icon" className="h-6 w-6" onClick={() => quickAdjustOne(it, invLoc, 1)}><Plus className="w-3 h-3" /></Button>}
                                  </div>
                                </div>
                                <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                                  <div className={`h-full rounded-full ${st === 'out' ? 'bg-[#b91c1c]' : st === 'low' ? 'bg-[#d97706]' : 'bg-[#166534]'}`} style={{ width: `${pct}%` }} />
                                </div>
                                {it.note && <div className="text-[11px] px-2 py-1 rounded bg-black/[0.04] dark:bg-white/[0.05]">{it.note}</div>}
                                <div className="flex gap-2 pt-1">
                                  <Button variant="outline" size="sm" className="flex-1 h-8 text-xs" onClick={() => setStockModal({ open: true, itemId: it.id })}>± Stock</Button>
                                  <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => setItemModal({ open: true, item: it })}>Edit</Button>
                                </div>
                              </CardContent>
                            </Card>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="rounded-md border overflow-x-auto" style={{ borderColor: 'var(--vs-border)' }}>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Item / SKU / HSN</TableHead>
                              <TableHead>Group</TableHead>
                              <TableHead>{invPriceMode === 'retail' ? 'Retail / MRP' : 'Wholesale / MOQ'}</TableHead>
                              <TableHead>Location Stock</TableHead>
                              <TableHead className="text-right">Total Qty</TableHead>
                              <TableHead>Health / Note</TableHead>
                              <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {!filteredInventory.length ? (
                              <TableRow><TableCell colSpan={7} className="p-10 text-center text-sm vs-muted">No items found. Tap <strong>Add Item</strong> or <strong>Import .xls</strong> to begin.</TableCell></TableRow>
                            ) : filteredInventory.map((it) => {
                              const st = getItemStatus(it, invLoc);
                              const dispQty = invLoc === 'all' ? getTotalQty(it) : (Number(it.stock?.[invLoc]) || 0);
                              return (
                                <TableRow key={it.id}>
                                  <TableCell>
                                    <div className="font-semibold text-sm">{it.name}{it.variant ? <span className="font-normal vs-muted"> · {it.variant}</span> : null}</div>
                                    <div className="text-[11px] vs-muted flex flex-wrap gap-x-2 gap-y-0.5 mt-0.5">
                                      <span>{it.sku}</span>
                                      {it.hsn && <span>HSN {it.hsn}</span>}
                                      {it.binLocation && <span>Bin {it.binLocation}</span>}
                                      {it.batchNo && <span>Lot {it.batchNo}</span>}
                                      {it.serialNumbers && <span>{it.serialNumbers.split(/[\n,]+/).filter(Boolean).length} serials</span>}
                                    </div>
                                  </TableCell>
                                  <TableCell><Badge variant="secondary" className="font-normal text-xs">{it.group}</Badge></TableCell>
                                  <TableCell className="tabular-nums text-xs">
                                    {invPriceMode === 'retail' ? (
                                      <><div className="font-semibold text-sm">{formatINR(it.retail)}</div><div className="vs-muted">MRP {formatINR(it.mrp)} · {it.gst}% GST</div></>
                                    ) : (
                                      <><div className="font-semibold text-sm" style={{ color: activeTheme.primary }}>{formatINR(it.wholesale)}</div><div className="vs-muted">MOQ {it.moq || 1} {it.unit} · {it.gst}% GST</div></>
                                    )}
                                  </TableCell>
                                  <TableCell>
                                    <div className="flex flex-wrap gap-1">
                                      {data.locations.map((l) => {
                                        const q = Number(it.stock?.[l.id]) || 0;
                                        return (
                                          <span key={l.id} className={`px-2 py-0.5 rounded text-[11px] tabular-nums border ${q === 0 ? 'opacity-50' : ''}`} style={{ borderColor: 'var(--vs-border)' }}>
                                            {l.name.split(' ')[0]}: <strong>{q}</strong>
                                          </span>
                                        );
                                      })}
                                    </div>
                                  </TableCell>
                                  <TableCell className="text-right tabular-nums">
                                    <div className="font-bold">{dispQty} <span className="font-normal text-xs vs-muted">{it.unit}</span></div>
                                    {getReservedQty(it, invLoc) > 0 && (
                                      <div className="text-[10.5px] vs-muted">{getAvailableQty(it, invLoc)} avail · {getReservedQty(it, invLoc)} res</div>
                                    )}
                                  </TableCell>
                                  <TableCell>
                                    <div className="flex flex-wrap gap-1 items-center">
                                      <StatusBadge status={st} />
                                      {(() => {
                                        const exp = getExpiryState(it.expiryDate);
                                        if (!exp || exp.state === 'ok') return null;
                                        return <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${exp.state === 'expired' ? 'bg-[#fef2f2] text-[#b91c1c]' : 'bg-[#fef3c7] text-[#92400e]'}`}>{exp.state === 'expired' ? 'Expired' : `Exp ${exp.days}d`}</span>;
                                      })()}
                                      {it.note && <Badge variant="outline" className="text-[11px] font-normal">{it.note}</Badge>}
                                    </div>
                                  </TableCell>
                                  <TableCell className="text-right whitespace-nowrap">
                                    <Button variant="outline" size="sm" onClick={() => setStockModal({ open: true, itemId: it.id })} className="h-7 px-2.5 text-xs mr-1">± Stock</Button>
                                    <Button variant="ghost" size="icon" className="h-7 w-7" title="Print Barcode Label" onClick={() => setLabelModal({ open: true, item: it })}><Barcode className="w-3.5 h-3.5" /></Button>
                                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setItemModal({ open: true, item: it })}><Edit3 className="w-3.5 h-3.5" /></Button>
                                    {canAdjust && <Button variant="ghost" size="icon" className="h-7 w-7 text-[#b91c1c]" onClick={() => setConfirmState({ open: true, title: 'Delete Item', message: `Remove "${it.name}" from inventory?`, onOk: () => { updateData((p) => ({ ...p, items: p.items.filter((x) => x.id !== it.id) })); toast('Item deleted'); } })}><Trash2 className="w-3.5 h-3.5" /></Button>}
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* LOCATIONS */}
              {activeView === 'locations' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <p className="text-xs vs-muted">Track retail showrooms, wholesale depots, and godowns independently.</p>
                    <Button size="sm" onClick={() => setLocModal({ open: true, loc: null })} className="vs-btn-primary gap-1"><Plus className="w-3.5 h-3.5" /> Add Location</Button>
                  </div>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {data.locations.map((loc) => {
                      const skus = data.items.filter((it) => (Number(it.stock?.[loc.id]) || 0) > 0).length;
                      const units = data.items.reduce((s, it) => s + (Number(it.stock?.[loc.id]) || 0), 0);
                      const val = data.items.reduce((s, it) => s + (Number(it.stock?.[loc.id]) || 0) * (Number(it.cost) || 0), 0);
                      return (
                        <Card key={loc.id} className="vs-surface">
                          <CardContent className="p-5 space-y-3.5">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="font-semibold text-base">{loc.name}</div>
                                <Badge variant="secondary" className="mt-1 text-[11px] font-normal">{loc.type}</Badge>
                              </div>
                              <div className="flex gap-1">
                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setLocModal({ open: true, loc })}><Edit3 className="w-3.5 h-3.5" /></Button>
                                {data.locations.length > 1 && (
                                  <Button variant="ghost" size="icon" className="h-8 w-8 text-[#b91c1c]" onClick={() => {
                                    if (units > 0) { toast(`Transfer ${units} units out before deleting "${loc.name}"`, 'error'); return; }
                                    setConfirmState({ open: true, title: 'Delete Location', message: `Remove "${loc.name}"?`, onOk: () => { updateData((p) => ({ ...p, locations: p.locations.filter((x) => x.id !== loc.id) })); toast('Location removed'); } });
                                  }}><Trash2 className="w-3.5 h-3.5" /></Button>
                                )}
                              </div>
                            </div>
                            <div className="text-xs vs-muted">{loc.address || 'No address added'}{loc.phone ? ` · ${loc.phone}` : ''}</div>
                            {Array.isArray(loc.zones) && loc.zones.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {loc.zones.map((z) => <Badge key={z} variant="outline" className="text-[10.5px] font-normal gap-1"><Tag className="w-2.5 h-2.5" />{z}</Badge>)}
                              </div>
                            )}
                            <div className="grid grid-cols-3 gap-2 rounded-md border p-3 text-center" style={{ borderColor: 'var(--vs-border)' }}>
                              <div><div className="text-[11px] vs-muted">SKUs</div><div className="font-bold tabular-nums">{skus}</div></div>
                              <div><div className="text-[11px] vs-muted">Units</div><div className="font-bold tabular-nums">{units}</div></div>
                              <div><div className="text-[11px] vs-muted">{canViewCost ? 'Cost Val' : 'Locked'}</div><div className="font-bold text-xs tabular-nums pt-0.5">{canViewCost ? formatINR(val) : '••••'}</div></div>
                            </div>
                            <div className="flex gap-2">
                              <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => { setInvLoc(loc.id); navigateTo('inventory'); }}>View Stock</Button>
                              <Button size="sm" className="flex-1 text-xs vs-btn-primary" onClick={() => { setTrForm((f) => ({ ...f, fromId: loc.id })); navigateTo('transfers'); }}>Transfer Out</Button>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TRANSFERS & IN-TRANSIT SHIPMENTS */}
              {activeView === 'transfers' && (
                <div className="space-y-4">
                  {(data.shipments || []).some((s) => s.status === 'in_transit') && (
                    <Card className="vs-surface" style={{ borderLeft: `4px solid ${activeTheme.primary}` }}>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm flex items-center gap-2"><Truck className="w-4 h-4" style={{ color: activeTheme.primary }} /> Active In-Transit Shipments ({inTransitCount})</CardTitle>
                      </CardHeader>
                      <CardContent className="p-0">
                        <Table>
                          <TableHeader><TableRow><TableHead>Dispatched</TableHead><TableHead>Item</TableHead><TableHead>Route</TableHead><TableHead className="text-right">Qty</TableHead><TableHead>Tracking / Note</TableHead><TableHead className="text-right">Action</TableHead></TableRow></TableHeader>
                          <TableBody>
                            {(data.shipments || []).filter((s) => s.status === 'in_transit').map((sh) => (
                              <TableRow key={sh.id}>
                                <TableCell className="text-xs vs-muted">{sh.date}</TableCell>
                                <TableCell className="text-xs font-medium">{sh.itemName}</TableCell>
                                <TableCell className="text-xs">{getLocName(sh.fromId)} → {getLocName(sh.toId)}</TableCell>
                                <TableCell className="text-right font-bold tabular-nums text-xs">{sh.qty}</TableCell>
                                <TableCell className="text-xs vs-muted">{sh.trackingRef || sh.note || '—'}</TableCell>
                                <TableCell className="text-right">
                                  <Button size="sm" className="h-7 text-xs vs-btn-primary gap-1" onClick={() => {
                                    updateData((prev) => ({
                                      ...prev,
                                      items: prev.items.map((it) => it.id !== sh.itemId ? it : { ...it, stock: { ...it.stock, [sh.toId]: (Number(it.stock?.[sh.toId]) || 0) + sh.qty } }),
                                      shipments: (prev.shipments || []).map((x) => x.id === sh.id ? { ...x, status: 'received', receivedAt: todayISO() } : x),
                                      transfers: [{ id: uid('tr'), date: todayISO(), itemId: sh.itemId, itemName: sh.itemName, fromId: sh.fromId, toId: sh.toId, qty: sh.qty, note: `Received (${sh.trackingRef || sh.note || 'In-Transit'})` }, ...prev.transfers],
                                      ledger: [stampLog({ id: uid('lg'), date: todayISO(), type: 'transfer', itemId: sh.itemId, itemName: sh.itemName, locName: getLocName(sh.toId), qty: sh.qty, reason: 'Shipment Received', note: `Received from ${getLocName(sh.fromId)} ${sh.trackingRef || ''}` }), ...prev.ledger]
                                    }));
                                    toast(`Received ${sh.qty} × ${sh.itemName} at ${getLocName(sh.toId)}`, 'success');
                                  }}><PackageCheck className="w-3.5 h-3.5" /> Receive</Button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </CardContent>
                    </Card>
                  )}

                  <div className="grid lg:grid-cols-[1fr_1.5fr] gap-4 items-start">
                    <Card className="vs-surface">
                      <CardHeader className="pb-3 flex flex-row items-center justify-between gap-2">
                        <CardTitle className="text-sm">New Stock Transfer</CardTitle>
                        <Tabs value={trMode} onValueChange={setTrMode}>
                          <TabsList className="h-8">
                            <TabsTrigger value="transit" className="text-xs">In-Transit</TabsTrigger>
                            <TabsTrigger value="instant" className="text-xs">Instant</TabsTrigger>
                          </TabsList>
                        </Tabs>
                      </CardHeader>
                      <CardContent>
                        <form onSubmit={(e) => {
                          e.preventDefault();
                          const item = data.items.find((i) => i.id === trForm.itemId);
                          const qty = Math.max(1, parseInt(trForm.qty, 10) || 0);
                          if (!item) { toast('Add an item first', 'error'); return; }
                          if (trForm.fromId === trForm.toId) { toast('Choose different source & destination', 'error'); return; }
                          const avail = getAvailableQty(item, trForm.fromId);
                          const onHand = Number(item.stock?.[trForm.fromId]) || 0;
                          if (avail < qty) { toast(`Only ${avail} ${item.unit} available (unreserved) at ${getLocName(trForm.fromId)}`, 'error'); return; }
                          if (trMode === 'transit') {
                            updateData((prev) => ({
                              ...prev,
                              items: prev.items.map((it) => it.id !== item.id ? it : { ...it, stock: { ...it.stock, [trForm.fromId]: onHand - qty } }),
                              shipments: [{ id: uid('sh'), date: trForm.date, itemId: item.id, itemName: item.name, fromId: trForm.fromId, toId: trForm.toId, qty, status: 'in_transit', trackingRef: trTracking.trim(), note: trForm.note }, ...(prev.shipments || [])],
                              ledger: [stampLog({ id: uid('lg'), date: trForm.date, type: 'transfer', itemId: item.id, itemName: item.name, locName: getLocName(trForm.fromId), qty: -qty, reason: 'In-Transit Dispatch', note: `To ${getLocName(trForm.toId)} ${trTracking || trForm.note}` }), ...prev.ledger]
                            }));
                            setTrForm((f) => ({ ...f, qty: '', note: '' })); setTrTracking('');
                            toast(`Dispatched ${qty} ${item.unit} (In-Transit)`, 'success');
                          } else {
                            updateData((prev) => ({
                              ...prev,
                              items: prev.items.map((it) => it.id !== item.id ? it : { ...it, stock: { ...it.stock, [trForm.fromId]: onHand - qty, [trForm.toId]: (Number(it.stock?.[trForm.toId]) || 0) + qty } }),
                              transfers: [{ id: uid('tr'), date: trForm.date, itemId: item.id, itemName: item.name, fromId: trForm.fromId, toId: trForm.toId, qty, note: trForm.note }, ...prev.transfers],
                              ledger: [stampLog({ id: uid('lg'), date: trForm.date, type: 'transfer', itemId: item.id, itemName: item.name, locName: `${getLocName(trForm.fromId)} → ${getLocName(trForm.toId)}`, qty, reason: 'Instant Transfer', note: trForm.note || 'Stock transfer' }), ...prev.ledger]
                            }));
                            setTrForm((f) => ({ ...f, qty: '', note: '' }));
                            toast(`Transferred ${qty} ${item.unit}`, 'success');
                          }
                        }} className="space-y-3">
                          <div className="space-y-1">
                            <Label className="text-xs">Item</Label>
                            <NativeSelect value={trForm.itemId} onChange={(e) => setTrForm({ ...trForm, itemId: e.target.value })} className="w-full" required>
                              {data.items.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.sku})</option>)}
                            </NativeSelect>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1"><Label className="text-xs">From</Label><NativeSelect value={trForm.fromId} onChange={(e) => setTrForm({ ...trForm, fromId: e.target.value })} className="w-full">{data.locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</NativeSelect></div>
                            <div className="space-y-1"><Label className="text-xs">To</Label><NativeSelect value={trForm.toId} onChange={(e) => setTrForm({ ...trForm, toId: e.target.value })} className="w-full">{data.locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</NativeSelect></div>
                          </div>
                          {(() => { const it = data.items.find((i) => i.id === trForm.itemId); return it ? <div className="text-xs font-semibold" style={{ color: activeTheme.primary }}>Available at {getLocName(trForm.fromId)}: {getAvailableQty(it, trForm.fromId)} {it.unit} ({Number(it.stock?.[trForm.fromId]) || 0} on-hand)</div> : null; })()}
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1"><Label className="text-xs">Quantity</Label><Input type="number" min="1" value={trForm.qty} onChange={(e) => setTrForm({ ...trForm, qty: e.target.value })} required placeholder="0" className="tabular-nums h-9" /></div>
                            <div className="space-y-1"><Label className="text-xs">Date</Label><Input type="date" value={trForm.date} onChange={(e) => setTrForm({ ...trForm, date: e.target.value })} required className="h-9" /></div>
                          </div>
                          {trMode === 'transit' && (
                            <div className="space-y-1"><Label className="text-xs">Driver / Vehicle / Tracking Ref</Label><Input value={trTracking} onChange={(e) => setTrTracking(e.target.value)} placeholder="Tempo JH-18 / Driver Raju" className="h-9" /></div>
                          )}
                          <div className="space-y-1"><Label className="text-xs">Note / Challan Ref</Label><Input value={trForm.note} onChange={(e) => setTrForm({ ...trForm, note: e.target.value })} placeholder="Morning showroom refill" className="h-9" /></div>
                          <Button type="submit" className="w-full vs-btn-primary">{trMode === 'transit' ? 'Dispatch In-Transit' : 'Transfer Instantly'}</Button>
                        </form>
                      </CardContent>
                    </Card>

                    <Card className="vs-surface overflow-hidden">
                      <CardHeader className="pb-3"><CardTitle className="text-sm">Completed Transfer History</CardTitle></CardHeader>
                      <CardContent className="p-0">
                        <Table>
                          <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Item</TableHead><TableHead>Route</TableHead><TableHead className="text-right">Qty</TableHead><TableHead>Note</TableHead></TableRow></TableHeader>
                          <TableBody>
                            {!data.transfers.length ? <TableRow><TableCell colSpan={5} className="p-8 text-center text-xs vs-muted">No completed transfers yet.</TableCell></TableRow> : data.transfers.map((t) => (
                              <TableRow key={t.id}><TableCell className="text-xs vs-muted">{t.date}</TableCell><TableCell className="font-medium text-xs">{t.itemName}</TableCell><TableCell className="text-xs">{getLocName(t.fromId)} → {getLocName(t.toId)}</TableCell><TableCell className="text-right font-bold tabular-nums text-xs">{t.qty}</TableCell><TableCell className="text-xs vs-muted">{t.note || '—'}</TableCell></TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              )}

              {/* FLOOR SCANNER & OFFLINE CAPTURE QUEUE */}
              {activeView === 'scanner' && (
                <div className="space-y-4">
                  <div className="grid lg:grid-cols-[1.1fr_1fr] gap-4 items-start">
                    <Card className="vs-surface">
                      <CardHeader className="pb-3 flex flex-row items-center justify-between flex-wrap gap-2">
                        <div>
                          <CardTitle className="text-sm flex items-center gap-2"><ScanBarcode className="w-4 h-4" style={{ color: activeTheme.primary }} /> Barcode / QR &amp; Handheld Scanner</CardTitle>
                          <CardDescription className="text-xs vs-muted">Use phone camera or USB/Bluetooth handheld scanner wedge.</CardDescription>
                        </div>
                        <Button
                          variant={scanOfflineMode ? 'default' : 'outline'}
                          size="sm"
                          className={`h-8 text-xs gap-1.5 ${scanOfflineMode ? 'vs-btn-primary' : 'vs-surface'}`}
                          onClick={() => setScanOfflineMode((v) => !v)}
                        >
                          <WifiOff className="w-3.5 h-3.5" /> {scanOfflineMode ? 'Offline Queue ON' : 'Live Mode'}
                        </Button>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label className="text-xs">Scan Action</Label>
                            <NativeSelect value={scanMode} onChange={(e) => setScanMode(e.target.value)} className="w-full">
                              <option value="receive">Receive Stock (+1)</option>
                              <option value="pick">Pick / Dispatch (-1)</option>
                              <option value="reserve">Allocate / Reserve (+1)</option>
                              <option value="lookup">Quick Lookup Only</option>
                            </NativeSelect>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Active Location</Label>
                            <NativeSelect value={scanLoc || data.locations[0]?.id || ''} onChange={(e) => setScanLoc(e.target.value)} className="w-full">
                              {data.locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                            </NativeSelect>
                          </div>
                        </div>

                        <form onSubmit={(e) => { e.preventDefault(); handleBarcodeSubmit(scanInput); }} className="flex gap-2">
                          <Input
                            value={scanInput}
                            onChange={(e) => setScanInput(e.target.value)}
                            placeholder="Scan SKU, Barcode, Batch/Lot, or Serial # and press Enter..."
                            className="h-10 font-mono text-xs"
                          />
                          <Button type="submit" className="h-10 vs-btn-primary px-4">Scan</Button>
                        </form>

                        <div className="flex flex-wrap gap-2">
                          {!cameraActive ? (
                            <Button variant="outline" size="sm" className="gap-1.5 text-xs vs-surface" onClick={startCameraScanner}><Camera className="w-3.5 h-3.5" /> Open Camera Scanner</Button>
                          ) : (
                            <Button variant="destructive" size="sm" className="gap-1.5 text-xs" onClick={stopCamera}><X className="w-3.5 h-3.5" /> Stop Camera</Button>
                          )}
                          {lastScannedItem && (
                            <Button variant="outline" size="sm" className="gap-1.5 text-xs vs-surface" onClick={() => setLabelModal({ open: true, item: lastScannedItem })}><Barcode className="w-3.5 h-3.5" /> Print Label</Button>
                          )}
                        </div>

                        {cameraError && <div className="text-xs px-3 py-2 rounded-md border vs-muted" style={{ borderColor: 'var(--vs-border)' }}>{cameraError}</div>}

                        {cameraActive && (
                          <div className="relative rounded-lg overflow-hidden border bg-black min-h-[220px] max-h-72">
                            {'BarcodeDetector' in window ? (
                              <>
                                <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
                                <div className="absolute inset-x-10 top-1/2 -translate-y-1/2 h-0.5 bg-white/80 shadow" />
                              </>
                            ) : (
                              <div id="avier-floor-html5qr" className="w-full" />
                            )}
                          </div>
                        )}

                        {lastScannedItem && (
                          <div className="p-3.5 rounded-md border space-y-1.5" style={{ borderColor: 'var(--vs-border)' }}>
                            <div className="flex items-center justify-between gap-2">
                              <div className="font-semibold text-sm">{lastScannedItem.name}</div>
                              <StatusBadge status={getItemStatus(lastScannedItem, scanLoc || data.locations[0]?.id)} />
                            </div>
                            <div className="text-xs vs-muted">
                              SKU: <strong>{lastScannedItem.sku}</strong>{lastScannedItem.binLocation ? ` · Bin ${lastScannedItem.binLocation}` : ''}{lastScannedItem.batchNo ? ` · Lot ${lastScannedItem.batchNo}` : ''}
                            </div>
                            <div className="text-xs tabular-nums">
                              On-Hand: <strong>{Number(lastScannedItem.stock?.[scanLoc || data.locations[0]?.id]) || 0}</strong> · Reserved: <strong>{getReservedQty(lastScannedItem, scanLoc || data.locations[0]?.id)}</strong> · Available: <strong>{getAvailableQty(lastScannedItem, scanLoc || data.locations[0]?.id)}</strong>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    <Card className="vs-surface overflow-hidden">
                      <CardHeader className="pb-3 flex flex-row items-center justify-between gap-2">
                        <div>
                          <CardTitle className="text-sm flex items-center gap-2"><RefreshCw className="w-4 h-4" style={{ color: activeTheme.primary }} /> Offline Capture Queue ({pendingScanCount})</CardTitle>
                          <CardDescription className="text-xs vs-muted">Deduplicated scans ready to commit safely.</CardDescription>
                        </div>
                        <div className="flex gap-1.5">
                          <Button size="sm" className="h-8 text-xs vs-btn-primary gap-1" disabled={!pendingScanCount} onClick={syncOfflineScanQueue}><CheckCircle2 className="w-3.5 h-3.5" /> Sync Queue</Button>
                          {(data.scanQueue || []).length > 0 && (
                            <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => updateData((p) => ({ ...p, scanQueue: [] }))}>Clear</Button>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent className="p-0">
                        <Table>
                          <TableHeader><TableRow><TableHead>Time</TableHead><TableHead>SKU / Item</TableHead><TableHead>Action</TableHead><TableHead className="text-right">Status</TableHead></TableRow></TableHeader>
                          <TableBody>
                            {!(data.scanQueue || []).length ? (
                              <TableRow><TableCell colSpan={4} className="p-8 text-center text-xs vs-muted">Toggle <strong>Offline Queue ON</strong> to batch floor scans without duplicates.</TableCell></TableRow>
                            ) : (data.scanQueue || []).slice(0, 20).map((sq) => (
                              <TableRow key={sq.id}>
                                <TableCell className="text-xs vs-muted tabular-nums">{sq.ts}</TableCell>
                                <TableCell className="text-xs font-medium">{sq.itemName}<div className="text-[10.5px] vs-muted">{sq.sku} · {getLocName(sq.locId)}</div></TableCell>
                                <TableCell><Badge variant="outline" className="text-[10.5px] uppercase">{sq.mode} ×{sq.qty}</Badge></TableCell>
                                <TableCell className="text-right"><Badge variant={sq.synced ? 'secondary' : 'outline'} className="text-[10.5px]">{sq.synced ? 'Synced' : 'Pending'}</Badge></TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              )}

              {/* PURCHASING, REPLENISHMENT & RECEIVING */}
              {activeView === 'purchasing' && (() => {
                const lowItems = data.items.filter((it) => {
                  const avail = getAvailableQty(it);
                  const reorderPt = Math.max(Number(it.minStock) || 0, Number(it.safetyStock) || 0);
                  return avail <= reorderPt;
                });
                return (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Tabs value={purchTab} onValueChange={setPurchTab}>
                        <TabsList className="h-9">
                          <TabsTrigger value="replenish" className="text-xs">Replenishment ({lowItems.length})</TabsTrigger>
                          <TabsTrigger value="pos" className="text-xs">Purchase Orders ({(data.purchaseOrders || []).length})</TabsTrigger>
                          <TabsTrigger value="suppliers" className="text-xs">Suppliers ({(data.suppliers || []).length})</TabsTrigger>
                        </TabsList>
                      </Tabs>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" className="h-8 text-xs gap-1 vs-surface" onClick={() => setSupplierModal({ open: true, supplier: null })}><Building2 className="w-3.5 h-3.5" /> Add Supplier</Button>
                        <Button size="sm" className="h-8 text-xs vs-btn-primary gap-1" onClick={() => setPoModal({ open: true, draft: null })}><Plus className="w-3.5 h-3.5" /> New PO</Button>
                      </div>
                    </div>

                    {purchTab === 'replenish' && (
                      <Card className="vs-surface overflow-hidden">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm">Automated Replenishment &amp; Transfer Suggestions</CardTitle>
                          <CardDescription className="text-xs vs-muted">Items at or below Reorder Point / Safety Stock with suggested order quantities.</CardDescription>
                        </CardHeader>
                        <CardContent className="p-0">
                          <Table>
                            <TableHeader><TableRow><TableHead>Item / SKU</TableHead><TableHead className="text-right">Avail / Min</TableHead><TableHead className="text-right">Lead Time</TableHead><TableHead className="text-right">Suggested Order</TableHead><TableHead className="text-right">Action</TableHead></TableRow></TableHeader>
                            <TableBody>
                              {!lowItems.length ? (
                                <TableRow><TableCell colSpan={5} className="p-8 text-center text-xs vs-muted">All items are above their reorder points and safety stock.</TableCell></TableRow>
                              ) : lowItems.map((it) => {
                                const avail = getAvailableQty(it);
                                const targetMax = Number(it.maxStock) || Math.max(10, (Number(it.minStock) || 5) * 3);
                                const sugQty = Math.max(Number(it.moq) || 1, targetMax - avail);
                                const surplusLoc = data.locations.find((l) => getAvailableQty(it, l.id) > (Number(it.minStock) || 5));
                                return (
                                  <TableRow key={it.id}>
                                    <TableCell className="text-xs font-medium">{it.name}<div className="text-[11px] vs-muted">{it.sku} · Safety {it.safetyStock || 0}</div></TableCell>
                                    <TableCell className="text-right tabular-nums text-xs"><strong className="text-[#b91c1c]">{avail}</strong> / {it.minStock || 5}</TableCell>
                                    <TableCell className="text-right tabular-nums text-xs vs-muted">{it.leadTimeDays || 3}d</TableCell>
                                    <TableCell className="text-right font-bold tabular-nums text-xs">{sugQty} {it.unit}</TableCell>
                                    <TableCell className="text-right whitespace-nowrap space-x-1">
                                      <Button size="sm" className="h-7 text-xs vs-btn-primary" onClick={() => setPoModal({
                                        open: true,
                                        draft: {
                                          supplierId: it.preferredSupplierId || data.suppliers[0]?.id || '',
                                          targetLocId: data.locations[0]?.id || '',
                                          lines: [{ itemId: it.id, itemName: it.name, sku: it.sku, orderedQty: sugQty, unitCost: Number(it.cost) || 0 }]
                                        }
                                      })}>Draft PO</Button>
                                      {surplusLoc && data.locations.length > 1 && (
                                        <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => {
                                          setTrForm((f) => ({ ...f, itemId: it.id, fromId: surplusLoc.id, qty: String(Math.min(sugQty, getAvailableQty(it, surplusLoc.id))) }));
                                          navigateTo('transfers');
                                        }}>Suggest Transfer</Button>
                                      )}
                                    </TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                        </CardContent>
                      </Card>
                    )}

                    {purchTab === 'pos' && (
                      <Card className="vs-surface overflow-hidden">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm">Purchase Orders &amp; Delivery Paperwork Checks</CardTitle>
                          <CardDescription className="text-xs vs-muted">Receive deliveries against POs to flag shortages, damage, or invoice mismatches.</CardDescription>
                        </CardHeader>
                        <CardContent className="p-0">
                          <Table>
                            <TableHeader><TableRow><TableHead>PO #</TableHead><TableHead>Supplier</TableHead><TableHead>Destination</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Expected Value</TableHead><TableHead className="text-right">Action</TableHead></TableRow></TableHeader>
                            <TableBody>
                              {!(data.purchaseOrders || []).length ? (
                                <TableRow><TableCell colSpan={6} className="p-8 text-center text-xs vs-muted">No purchase orders yet. Create a PO or draft one from Replenishment.</TableCell></TableRow>
                              ) : (data.purchaseOrders || []).map((po) => {
                                const poVal = (po.lines || []).reduce((s, l) => s + (Number(l.orderedQty) || 0) * (Number(l.unitCost) || 0), 0);
                                return (
                                  <TableRow key={po.id}>
                                    <TableCell className="text-xs font-semibold">{po.poNo}<div className="text-[10.5px] vs-muted">{po.date}</div></TableCell>
                                    <TableCell className="text-xs">{po.supplierName || 'Direct Vendor'}</TableCell>
                                    <TableCell className="text-xs vs-muted">{getLocName(po.targetLocId)}</TableCell>
                                    <TableCell>
                                      <span className={`px-2 py-0.5 rounded text-[11px] font-semibold capitalize ${po.status === 'received' ? 'bg-[#f0fdf4] text-[#166534]' : po.status === 'discrepancy' ? 'bg-[#fef2f2] text-[#b91c1c]' : 'bg-[#fef3c7] text-[#92400e]'}`}>
                                        {po.status}
                                      </span>
                                    </TableCell>
                                    <TableCell className="text-right tabular-nums text-xs font-semibold">{canViewCost ? formatINR(poVal) : '••••'}</TableCell>
                                    <TableCell className="text-right">
                                      {(po.status === 'draft' || po.status === 'ordered') ? (
                                        <Button size="sm" className="h-7 text-xs vs-btn-primary gap-1" onClick={() => setReceiveModal({ open: true, po })}><FileCheck2 className="w-3.5 h-3.5" /> Receive &amp; Check</Button>
                                      ) : (
                                        <span className="text-[11px] vs-muted">{po.invoiceNo ? `Inv ${po.invoiceNo}` : 'Checked'}</span>
                                      )}
                                    </TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                        </CardContent>
                      </Card>
                    )}

                    {purchTab === 'suppliers' && (
                      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {!(data.suppliers || []).length ? (
                          <Card className="vs-surface col-span-full"><CardContent className="p-8 text-center text-xs vs-muted">No suppliers added yet. Track primary &amp; backup vendors, MOQs, and lead-time accuracy.</CardContent></Card>
                        ) : (data.suppliers || []).map((sup) => (
                          <Card key={sup.id} className="vs-surface">
                            <CardContent className="p-4 space-y-2.5">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="font-semibold text-sm">{sup.name}</div>
                                  <div className="text-[11px] vs-muted">{sup.phone || 'No phone'}{sup.gstin ? ` · ${sup.gstin}` : ''}</div>
                                </div>
                                <Badge variant={sup.isBackup ? 'outline' : 'secondary'} className="text-[10px]">{sup.isBackup ? 'Backup' : 'Primary'}</Badge>
                              </div>
                              <div className="grid grid-cols-3 gap-2 rounded-md border p-2.5 text-center" style={{ borderColor: 'var(--vs-border)' }}>
                                <div><div className="text-[10px] vs-muted">Lead Time</div><div className="text-xs font-bold tabular-nums">{sup.leadTimeDays || 3}d</div></div>
                                <div><div className="text-[10px] vs-muted">MOQ</div><div className="text-xs font-bold tabular-nums">{sup.moq || 1}</div></div>
                                <div><div className="text-[10px] vs-muted">On-Time</div><div className="text-xs font-bold tabular-nums">{sup.accuracyPct ?? 95}%</div></div>
                              </div>
                              <div className="flex justify-end gap-1 pt-1">
                                <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setSupplierModal({ open: true, supplier: sup })}>Edit</Button>
                                {canAdjust && <Button variant="ghost" size="sm" className="h-7 text-xs text-[#b91c1c]" onClick={() => updateData((p) => ({ ...p, suppliers: (p.suppliers || []).filter((x) => x.id !== sup.id) }))}>Remove</Button>}
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* KITS & LIGHT ASSEMBLIES */}
              {activeView === 'kits' && (() => {
                const activeKitLoc = kitLoc || data.locations[0]?.id;
                return (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Label className="text-xs vs-muted">Assembly Location:</Label>
                        <NativeSelect value={activeKitLoc} onChange={(e) => setKitLoc(e.target.value)} className="h-8 text-xs">
                          {data.locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                        </NativeSelect>
                      </div>
                      <Button size="sm" className="h-8 text-xs vs-btn-primary gap-1" onClick={() => setKitModal({ open: true, kit: null })}><Plus className="w-3.5 h-3.5" /> Create Kit / BOM</Button>
                    </div>

                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {!(data.kits || []).length ? (
                        <Card className="vs-surface col-span-full"><CardContent className="p-8 text-center text-xs vs-muted">No kits or assemblies defined yet. Bundle items into gift packs or track light assembly work orders.</CardContent></Card>
                      ) : (data.kits || []).map((kit) => {
                        const finished = data.items.find((i) => i.id === kit.finishedItemId);
                        const buildable = (kit.components || []).length ? Math.min(...(kit.components || []).map((c) => {
                          const comp = data.items.find((i) => i.id === c.itemId);
                          return comp && c.qty > 0 ? Math.floor(getAvailableQty(comp, activeKitLoc) / c.qty) : 0;
                        })) : 0;
                        return (
                          <Card key={kit.id} className="vs-surface">
                            <CardContent className="p-4 space-y-3">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="font-semibold text-sm">{kit.name}</div>
                                  <div className="text-[11px] vs-muted">Output: {finished ? `${finished.name} (${finished.sku})` : 'Unlinked SKU'}</div>
                                </div>
                                <Badge variant="secondary" className="text-[10.5px] tabular-nums">Max: {buildable}</Badge>
                              </div>
                              <div className="space-y-1 rounded-md border p-2.5 text-xs" style={{ borderColor: 'var(--vs-border)' }}>
                                {(kit.components || []).map((c, idx) => {
                                  const comp = data.items.find((i) => i.id === c.itemId);
                                  const avail = comp ? getAvailableQty(comp, activeKitLoc) : 0;
                                  return (
                                    <div key={idx} className="flex justify-between gap-2">
                                      <span className="truncate">{comp?.name || 'Missing item'}</span>
                                      <span className={`tabular-nums font-medium ${avail < c.qty ? 'text-[#b91c1c]' : 'vs-muted'}`}>{c.qty} req ({avail} avail)</span>
                                    </div>
                                  );
                                })}
                              </div>
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  className="flex-1 h-8 text-xs vs-btn-primary gap-1"
                                  disabled={buildable < 1 || !finished}
                                  onClick={() => {
                                    updateData((prev) => {
                                      const newLogs = [];
                                      const nextItems = prev.items.map((it) => {
                                        const comp = (kit.components || []).find((c) => c.itemId === it.id);
                                        if (comp) {
                                          newLogs.push(stampLog({ id: uid('lg'), date: todayISO(), type: 'out', itemId: it.id, itemName: it.name, locName: getLocName(activeKitLoc), qty: -comp.qty, reason: 'Assembly / Kit', note: `Consumed for ${kit.name}` }));
                                          return { ...it, stock: { ...it.stock, [activeKitLoc]: Math.max(0, (Number(it.stock?.[activeKitLoc]) || 0) - comp.qty) } };
                                        }
                                        if (it.id === finished.id) {
                                          newLogs.push(stampLog({ id: uid('lg'), date: todayISO(), type: 'in', itemId: it.id, itemName: it.name, locName: getLocName(activeKitLoc), qty: 1, reason: 'Assembly / Kit', note: `Assembled ${kit.name}` }));
                                          return { ...it, stock: { ...it.stock, [activeKitLoc]: (Number(it.stock?.[activeKitLoc]) || 0) + 1 } };
                                        }
                                        return it;
                                      });
                                      return { ...prev, items: nextItems, ledger: [...newLogs, ...prev.ledger] };
                                    });
                                    toast(`Assembled 1 × ${kit.name}`, 'success');
                                  }}
                                ><Boxes className="w-3.5 h-3.5" /> Assemble 1 Kit</Button>
                                {canAdjust && <Button variant="ghost" size="icon" className="h-8 w-8 text-[#b91c1c]" onClick={() => updateData((p) => ({ ...p, kits: (p.kits || []).filter((x) => x.id !== kit.id) }))}><Trash2 className="w-3.5 h-3.5" /></Button>}
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* BILLING */}
              {activeView === 'billing' && (
                <div className="space-y-5">
                  <div className="grid lg:grid-cols-[1.55fr_1fr] gap-4 items-start">
                    <Card className="vs-surface">
                      <CardHeader className="pb-3 flex flex-row items-center justify-between flex-wrap gap-2">
                        <CardTitle className="text-sm">Create GST Bill / Challan</CardTitle>
                        <Tabs value={billMode} onValueChange={(m) => {
                          setBillMode(m);
                          setBillCart((p) => p.map((c) => { const it = data.items.find((i) => i.id === c.itemId); return it ? { ...c, rate: m === 'wholesale' ? Number(it.wholesale) : Number(it.retail) } : c; }));
                        }}>
                          <TabsList className="h-8">
                            <TabsTrigger value="retail" className="text-xs">Retail (B2C)</TabsTrigger>
                            <TabsTrigger value="wholesale" className="text-xs">Wholesale (B2B)</TabsTrigger>
                          </TabsList>
                        </Tabs>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid sm:grid-cols-3 gap-3">
                          <div className="space-y-1"><Label className="text-xs">Location</Label><NativeSelect value={billLoc} onChange={(e) => setBillLoc(e.target.value)} className="w-full">{data.locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</NativeSelect></div>
                          <div className="space-y-1"><Label className="text-xs">Customer / Party</Label><Input value={billCustomer} onChange={(e) => setBillCustomer(e.target.value)} placeholder="Walk-in Customer" className="h-9" /></div>
                          <div className="space-y-1"><Label className="text-xs">Phone / GSTIN</Label><Input value={billPartyMeta} onChange={(e) => setBillPartyMeta(e.target.value)} placeholder="Optional" className="h-9" /></div>
                        </div>
                        <div className="flex flex-wrap gap-2 p-2.5 rounded-md border" style={{ borderColor: 'var(--vs-border)' }}>
                          <NativeSelect value={billAddItem} onChange={(e) => setBillAddItem(e.target.value)} className="flex-1 min-w-[180px]">{data.items.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.sku})</option>)}</NativeSelect>
                          <Input type="number" min="1" value={billAddQty} onChange={(e) => setBillAddQty(Math.max(1, parseInt(e.target.value, 10) || 1))} className="w-20 h-9 tabular-nums" />
                          <Button size="sm" className="h-9 vs-btn-primary" onClick={() => {
                            const it = data.items.find((i) => i.id === billAddItem);
                            if (!it) { toast('Add an item first', 'error'); return; }
                            const avail = Number(it.stock?.[billLoc]) || 0;
                            const ex = billCart.find((c) => c.itemId === it.id);
                            const nextQ = (ex ? ex.qty : 0) + billAddQty;
                            if (nextQ > avail) { toast(`Only ${avail} ${it.unit} available`, 'error'); return; }
                            if (ex) setBillCart((p) => p.map((c) => c.itemId === it.id ? { ...c, qty: nextQ } : c));
                            else setBillCart((p) => [...p, { itemId: it.id, name: it.name, hsn: it.hsn, unit: it.unit, gst: Number(it.gst) || 0, qty: billAddQty, rate: billMode === 'wholesale' ? Number(it.wholesale) : Number(it.retail) }]);
                            setBillAddQty(1);
                          }}>+ Add</Button>
                        </div>
                        <div className="rounded-md border overflow-x-auto" style={{ borderColor: 'var(--vs-border)' }}>
                          <Table>
                            <TableHeader><TableRow><TableHead>Item</TableHead><TableHead className="text-right">Rate</TableHead><TableHead className="text-right">Qty</TableHead><TableHead className="text-right">GST</TableHead><TableHead className="text-right">Amount</TableHead><TableHead /></TableRow></TableHeader>
                            <TableBody>
                              {!billCart.length ? <TableRow><TableCell colSpan={6} className="p-8 text-center text-xs vs-muted">Add items to build a bill.</TableCell></TableRow> : billCart.map((c, idx) => (
                                <TableRow key={c.itemId}>
                                  <TableCell className="text-xs font-medium">{c.name}</TableCell>
                                  <TableCell className="text-right"><Input type="number" min="0" step="0.01" value={c.rate} onChange={(e) => setBillCart((p) => p.map((x, i) => i === idx ? { ...x, rate: Math.max(0, Number(e.target.value) || 0) } : x))} className="w-24 h-7 text-right tabular-nums text-xs ml-auto" /></TableCell>
                                  <TableCell className="text-right"><Input type="number" min="1" value={c.qty} onChange={(e) => setBillCart((p) => p.map((x, i) => i === idx ? { ...x, qty: Math.max(1, parseInt(e.target.value, 10) || 1) } : x))} className="w-16 h-7 text-right tabular-nums text-xs ml-auto" /></TableCell>
                                  <TableCell className="text-right tabular-nums text-xs">{c.gst}%</TableCell>
                                  <TableCell className="text-right font-semibold tabular-nums text-xs">{formatINR(c.rate * c.qty)}</TableCell>
                                  <TableCell><Button variant="ghost" size="icon" className="h-7 w-7 text-[#b91c1c]" onClick={() => setBillCart((p) => p.filter((_, i) => i !== idx))}><X className="w-3.5 h-3.5" /></Button></TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="vs-surface">
                      <CardHeader className="pb-3"><CardTitle className="text-sm">Summary</CardTitle></CardHeader>
                      <CardContent className="space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1"><Label className="text-xs">Tax Type</Label><NativeSelect value={billTaxType} onChange={(e) => setBillTaxType(e.target.value)} className="w-full text-xs"><option value="intra">CGST + SGST</option><option value="inter">IGST</option></NativeSelect></div>
                          <div className="space-y-1"><Label className="text-xs">Discount %</Label><Input type="number" min="0" max="50" step="0.5" value={billDiscount} onChange={(e) => setBillDiscount(e.target.value)} className="h-9 tabular-nums" /></div>
                        </div>
                        <div className="space-y-1"><Label className="text-xs">Payment Mode</Label><NativeSelect value={billPayment} onChange={(e) => setBillPayment(e.target.value)} className="w-full"><option>Cash</option><option>UPI / PhonePe / GPay</option><option>Bank / NEFT</option><option>Credit (Udhar)</option></NativeSelect></div>
                        <Separator />
                        <div className="space-y-1.5 text-xs">
                          <div className="flex justify-between"><span>Subtotal</span><span className="tabular-nums">{formatINR(billTotals.subTotal)}</span></div>
                          {billTotals.discountAmt > 0 && <div className="flex justify-between"><span>Discount ({billTotals.discPct}%)</span><span className="tabular-nums">-{formatINR(billTotals.discountAmt)}</span></div>}
                          <div className="flex justify-between"><span>Taxable</span><span className="tabular-nums">{formatINR(billTotals.taxable)}</span></div>
                          {billTaxType === 'intra' ? (
                            <><div className="flex justify-between vs-muted"><span>CGST</span><span className="tabular-nums">{formatINR(billTotals.totalGst / 2)}</span></div><div className="flex justify-between vs-muted"><span>SGST</span><span className="tabular-nums">{formatINR(billTotals.totalGst / 2)}</span></div></>
                          ) : <div className="flex justify-between vs-muted"><span>IGST</span><span className="tabular-nums">{formatINR(billTotals.totalGst)}</span></div>}
                          <div className="flex justify-between text-base font-bold pt-2 border-t" style={{ borderColor: 'var(--vs-border)' }}><span>Grand Total</span><span className="tabular-nums">{formatINR(billTotals.grandTotal)}</span></div>
                        </div>
                        <Button className="w-full vs-btn-primary" onClick={completeBill}>Generate Bill &amp; Deduct Stock</Button>
                        <Button variant="outline" size="sm" className="w-full text-xs" onClick={() => setBillCart([])}>Clear Cart</Button>
                      </CardContent>
                    </Card>
                  </div>

                  <Card className="vs-surface overflow-hidden">
                    <CardHeader className="pb-3"><CardTitle className="text-sm">Recent Bills &amp; Challans</CardTitle></CardHeader>
                    <CardContent className="p-0">
                      <Table>
                        <TableHeader><TableRow><TableHead>Invoice #</TableHead><TableHead>Date</TableHead><TableHead>Type</TableHead><TableHead>Party</TableHead><TableHead>Payment</TableHead><TableHead className="text-right">Total</TableHead><TableHead className="text-right">Action</TableHead></TableRow></TableHeader>
                        <TableBody>
                          {!data.bills.length ? <TableRow><TableCell colSpan={7} className="p-8 text-center text-xs vs-muted">No bills generated yet.</TableCell></TableRow> : data.bills.map((b) => (
                            <TableRow key={b.id}><TableCell className="font-bold tabular-nums text-xs">{b.invoiceNo}</TableCell><TableCell className="text-xs vs-muted">{b.date}</TableCell><TableCell><Badge variant="secondary" className="text-[10.5px] capitalize">{b.mode}</Badge></TableCell><TableCell className="text-xs font-medium">{b.customer}</TableCell><TableCell className="text-xs vs-muted">{b.payment}</TableCell><TableCell className="text-right font-bold tabular-nums text-xs">{formatINR(b.grandTotal)}</TableCell><TableCell className="text-right"><Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => setInvoiceModal(b)}>View / Print</Button></TableCell></TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* STOCK AUDIT */}
              {activeView === 'audit' && (() => {
                const locId = auditLoc || data.locations[0]?.id;
                const list = data.items.filter((it) => (auditCat === 'all' || it.group === auditCat) && (!auditSearch.trim() || `${it.name} ${it.sku} ${it.group} ${it.note || ''}`.toLowerCase().includes(auditSearch.toLowerCase())));
                const counted = list.filter((it) => auditCounts[`${locId}__${it.id}`] !== undefined && auditCounts[`${locId}__${it.id}`] !== '').length;
                const diffs = list.filter((it) => { const r = auditCounts[`${locId}__${it.id}`]; return r !== undefined && r !== '' && Math.max(0, parseInt(r, 10) || 0) !== (Number(it.stock?.[locId]) || 0); }).length;
                return (
                  <Card className="vs-surface">
                    <CardHeader className="pb-3 flex flex-row items-center justify-between flex-wrap gap-2">
                      <div className="flex flex-wrap gap-2">
                        <Badge variant="outline">Location: {getLocName(locId)}</Badge>
                        <Badge variant="secondary">Counted: {counted} / {list.length}</Badge>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${diffs > 0 ? 'bg-[#fef3c7] text-[#92400e]' : 'bg-[#f0fdf4] text-[#166534]'}`}>Variances: {diffs}</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => { const next = { ...auditCounts }; list.forEach((it) => { next[`${locId}__${it.id}`] = String(Number(it.stock?.[locId]) || 0); }); setAuditCounts(next); toast('Matched all to system stock'); }}>Set All = System</Button>
                        <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => setAuditCounts({})}>Clear</Button>
                        <Button size="sm" className="h-8 text-xs vs-btn-primary" onClick={() => {
                          const today = todayISO(), note = auditNote.trim() || 'Physical Stock Audit';
                          let adj = 0;
                          updateData((prev) => {
                            const newLogs = [];
                            const nextItems = prev.items.map((it) => {
                              const raw = auditCounts[`${locId}__${it.id}`];
                              if (raw === undefined || raw === '') return it;
                              const sys = Number(it.stock?.[locId]) || 0, cnt = Math.max(0, parseInt(raw, 10) || 0);
                              if (cnt === sys) return it;
                              adj++;
                              newLogs.push(stampLog({ id: uid('lg'), date: today, type: 'adjust', itemId: it.id, itemName: it.name, locName: getLocName(locId), qty: cnt - sys, reason: auditReason, note: `${auditReason}: ${note} (${sys} → ${cnt})` }));
                              return { ...it, stock: { ...it.stock, [locId]: cnt } };
                            });
                            return { ...prev, items: nextItems, ledger: [...newLogs, ...prev.ledger] };
                          });
                          setAuditCounts({}); setAuditNote('');
                          toast(adj > 0 ? `Posted ${adj} adjustment${adj > 1 ? 's' : ''}` : 'No variances to post', adj > 0 ? 'success' : 'normal');
                        }}>Post Adjustments</Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex flex-wrap gap-2">
                        <NativeSelect value={locId} onChange={(e) => setAuditLoc(e.target.value)}>{data.locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</NativeSelect>
                        <NativeSelect value={auditCat} onChange={(e) => setAuditCat(e.target.value)}><option value="all">All Groups</option>{data.categories.map((c) => <option key={c} value={c}>{c}</option>)}</NativeSelect>
                        <Input value={auditSearch} onChange={(e) => setAuditSearch(e.target.value)} placeholder="Filter item..." className="flex-1 min-w-[160px] h-9" />
                        <NativeSelect value={auditReason} onChange={(e) => setAuditReason(e.target.value)}>{REASON_CODES.map((r) => <option key={r} value={r}>{r}</option>)}</NativeSelect>
                        <Input value={auditNote} onChange={(e) => setAuditNote(e.target.value)} placeholder="Audit note" className="w-44 h-9" />
                      </div>
                      <div className="rounded-md border overflow-x-auto" style={{ borderColor: 'var(--vs-border)' }}>
                        <Table>
                          <TableHeader><TableRow><TableHead>Item / Group</TableHead><TableHead className="text-right">System Qty</TableHead><TableHead className="text-right">Counted Qty</TableHead><TableHead className="text-right">Variance</TableHead></TableRow></TableHeader>
                          <TableBody>
                            {!list.length ? <TableRow><TableCell colSpan={4} className="p-8 text-center text-xs vs-muted">No items to audit.</TableCell></TableRow> : list.map((it) => {
                              const sys = Number(it.stock?.[locId]) || 0, key = `${locId}__${it.id}`, raw = auditCounts[key] ?? '';
                              const diff = raw !== '' ? Math.max(0, parseInt(raw, 10) || 0) - sys : null;
                              return (
                                <TableRow key={it.id}>
                                  <TableCell className="text-xs font-medium">{it.name}<div className="text-[11px] vs-muted">{it.group} · {it.sku}</div></TableCell>
                                  <TableCell className="text-right font-semibold tabular-nums text-xs">{sys} {it.unit}</TableCell>
                                  <TableCell className="text-right"><Input type="number" min="0" value={raw} placeholder={String(sys)} onChange={(e) => setAuditCounts((p) => ({ ...p, [key]: e.target.value }))} className="w-24 h-8 text-right tabular-nums text-xs ml-auto" /></TableCell>
                                  <TableCell className="text-right text-xs">{diff === null ? <span className="vs-muted">—</span> : diff === 0 ? <StatusBadge status="in" /> : <span className={`px-2 py-0.5 rounded font-semibold ${diff > 0 ? 'bg-[#f0fdf4] text-[#166534]' : 'bg-[#fef2f2] text-[#b91c1c]'}`}>{diff > 0 ? `+${diff}` : diff}</span>}</TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </div>
                    </CardContent>
                  </Card>
                );
              })()}

              {/* PARTY KHATA */}
              {activeView === 'khata' && (() => {
                const totalDue = data.parties.reduce((s, p) => s + Math.max(0, getPartyBalance(p)), 0);
                const dueCount = data.parties.filter((p) => getPartyBalance(p) > 0).length;
                const todayColl = data.parties.reduce((s, p) => s + (p.txs || []).filter((t) => t.type === 'payment' && t.date === todayISO()).reduce((a, b) => a + (Number(b.amount) || 0), 0), 0);
                const list = data.parties.filter((p) => !khataSearch.trim() || `${p.name} ${p.phone || ''} ${p.type || ''}`.toLowerCase().includes(khataSearch.toLowerCase()));
                return (
                  <div className="space-y-4">
                    <div className="grid sm:grid-cols-3 gap-3.5">
                      <Card className="vs-surface"><CardContent className="p-4"><div className="text-xs vs-muted">Total Receivable (Udhar)</div><div className={`text-2xl font-semibold tabular-nums mt-1 ${totalDue > 0 ? 'text-[#b91c1c] dark:text-red-400' : ''}`}>{formatINR(totalDue)}</div><div className="text-xs vs-muted mt-0.5">{dueCount} pending</div></CardContent></Card>
                      <Card className="vs-surface"><CardContent className="p-4"><div className="text-xs vs-muted">Saved Parties</div><div className="text-2xl font-semibold tabular-nums mt-1">{data.parties.length}</div><div className="text-xs vs-muted mt-0.5">Buyers, customers &amp; suppliers</div></CardContent></Card>
                      <Card className="vs-surface"><CardContent className="p-4"><div className="text-xs vs-muted">Today's Collections</div><div className="text-2xl font-semibold tabular-nums mt-1">{formatINR(todayColl)}</div><div className="text-xs vs-muted mt-0.5">Payments logged today</div></CardContent></Card>
                    </div>
                    <div className="grid lg:grid-cols-[1.1fr_1.4fr] gap-4 items-start">
                      <Card className="vs-surface">
                        <CardHeader className="pb-3 flex flex-row items-center justify-between">
                          <CardTitle className="text-sm">Parties</CardTitle>
                          <Button size="sm" className="h-7 text-xs vs-btn-primary" onClick={() => setPartyModal({ open: true, party: null })}>+ Add Party</Button>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <Input value={khataSearch} onChange={(e) => setKhataSearch(e.target.value)} placeholder="Search party name or phone..." className="h-9" />
                          <div className="divide-y" style={{ borderColor: 'var(--vs-border)' }}>
                            {!list.length ? <div className="p-6 text-center text-xs vs-muted">No parties saved yet.</div> : list.map((p) => {
                              const bal = getPartyBalance(p);
                              return (
                                <button key={p.id} onClick={() => setSelectedPartyId(p.id)} style={selectedPartyId === p.id ? { backgroundColor: 'var(--vs-tint)' } : undefined} className="w-full flex items-center justify-between px-3 py-2.5 text-left rounded-md hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition">
                                  <div><div className="font-semibold text-sm">{p.name}</div><div className="text-[11px] vs-muted">{p.type}{p.phone ? ` · ${p.phone}` : ''}</div></div>
                                  <div className={`font-bold tabular-nums text-sm ${bal > 0 ? 'text-[#b91c1c] dark:text-red-400' : ''}`}>{formatINR(bal)}</div>
                                </button>
                              );
                            })}
                          </div>
                        </CardContent>
                      </Card>

                      <Card className="vs-surface">
                        <CardContent className="p-5">
                          {!selectedParty ? <div className="p-8 text-center text-xs vs-muted">Select a party to inspect their ledger.</div> : (() => {
                            const bal = getPartyBalance(selectedParty);
                            return (
                              <div className="space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <h3 className="text-base font-bold">{selectedParty.name}</h3>
                                  <div className="flex flex-wrap gap-1.5">
                                    <Button size="sm" className="h-7 text-xs vs-btn-primary" onClick={() => setPartyTxModal(true)}>+ Payment / Entry</Button>
                                    <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => {
                                      const msg = `Namaste ${selectedParty.name}, gentle reminder from ${data.business.name || 'Avier Stock Manager'}: your pending balance is ${formatINR(Math.max(0, bal))}. Thank you!`;
                                      navigator.clipboard?.writeText(msg).catch(() => {});
                                      const d = String(selectedParty.phone || '').replace(/[^0-9]/g, '');
                                      if (d.length >= 10) window.open(`https://wa.me/${d.length === 10 ? '91' + d : d}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
                                      toast('Reminder copied', 'success');
                                    }}><MessageCircle className="w-3.5 h-3.5" /> Remind</Button>
                                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setPartyModal({ open: true, party: selectedParty })}><Edit3 className="w-3.5 h-3.5" /></Button>
                                    <Button variant="ghost" size="icon" className="h-7 w-7 text-[#b91c1c]" onClick={() => setConfirmState({ open: true, title: 'Delete Party', message: `Remove "${selectedParty.name}"?`, onOk: () => { updateData((p) => ({ ...p, parties: p.parties.filter((x) => x.id !== selectedParty.id) })); setSelectedPartyId(null); toast('Party deleted'); } })}><Trash2 className="w-3.5 h-3.5" /></Button>
                                  </div>
                                </div>
                                <div className="p-3.5 rounded-md border flex items-center justify-between flex-wrap gap-2" style={{ borderColor: 'var(--vs-border)' }}>
                                  <div className="text-xs vs-muted">{selectedParty.type}{selectedParty.phone ? ` · ${selectedParty.phone}` : ''}{selectedParty.note ? ` · ${selectedParty.note}` : ''}</div>
                                  <div className="text-right"><div className="text-[11px] vs-muted">Balance Due</div><div className={`text-xl font-bold tabular-nums ${bal > 0 ? 'text-[#b91c1c] dark:text-red-400' : ''}`}>{formatINR(bal)}</div></div>
                                </div>
                                <Table>
                                  <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Type</TableHead><TableHead>Mode / Note</TableHead><TableHead className="text-right">Amount</TableHead></TableRow></TableHeader>
                                  <TableBody>
                                    {Number(selectedParty.openingBalance) !== 0 && <TableRow><TableCell className="text-xs vs-muted">Opening</TableCell><TableCell><Badge variant="secondary">Opening</Badge></TableCell><TableCell className="text-xs vs-muted">Initial</TableCell><TableCell className="text-right font-semibold tabular-nums text-xs">{formatINR(selectedParty.openingBalance)}</TableCell></TableRow>}
                                    {(selectedParty.txs || []).map((t) => (
                                      <TableRow key={t.id}><TableCell className="text-xs vs-muted">{t.date}</TableCell><TableCell><Badge variant="outline" className="text-[10.5px] capitalize">{t.type}</Badge></TableCell><TableCell className="text-xs vs-muted">{t.mode}{t.note ? ` · ${t.note}` : ''}</TableCell><TableCell className={`text-right font-bold tabular-nums text-xs ${t.type === 'credit' ? 'text-[#b91c1c] dark:text-red-400' : 'text-[#166534] dark:text-emerald-400'}`}>{t.type === 'payment' ? '-' : '+'}{formatINR(t.amount)}</TableCell></TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              </div>
                            );
                          })()}
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                );
              })()}

              {/* LEDGER */}
              {activeView === 'ledger' && (() => {
                const locName = ledgerLoc !== 'all' ? getLocName(ledgerLoc) : '';
                const rows = data.ledger.filter((l) => (ledgerType === 'all' || l.type === ledgerType) && (!locName || (l.locName || '').includes(locName)) && (!ledgerSearch.trim() || `${l.itemName} ${l.note} ${l.locName}`.toLowerCase().includes(ledgerSearch.toLowerCase())));
                return (
                  <Card className="vs-surface">
                    <CardContent className="p-5 space-y-4">
                      <div className="flex flex-wrap gap-2">
                        <Input value={ledgerSearch} onChange={(e) => setLedgerSearch(e.target.value)} placeholder="Search item or reference..." className="flex-1 min-w-[180px] h-9" />
                        <NativeSelect value={ledgerType} onChange={(e) => setLedgerType(e.target.value)}><option value="all">All Types</option><option value="in">Stock In</option><option value="out">Sale / Out</option><option value="transfer">Transfer</option><option value="adjust">Adjustment</option></NativeSelect>
                        <NativeSelect value={ledgerLoc} onChange={(e) => setLedgerLoc(e.target.value)}><option value="all">All Locations</option>{data.locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</NativeSelect>
                      </div>
                      <div className="rounded-md border overflow-x-auto" style={{ borderColor: 'var(--vs-border)' }}>
                        <Table>
                          <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Type / Reason</TableHead><TableHead>Item</TableHead><TableHead>Location</TableHead><TableHead className="text-right">Qty</TableHead><TableHead>By</TableHead><TableHead>Note</TableHead></TableRow></TableHeader>
                          <TableBody>
                            {!rows.length ? <TableRow><TableCell colSpan={7} className="p-8 text-center text-xs vs-muted">No immutable audit entries yet.</TableCell></TableRow> : rows.map((l) => (
                              <TableRow key={l.id}>
                                <TableCell className="text-xs vs-muted whitespace-nowrap">{l.date}</TableCell>
                                <TableCell className="whitespace-nowrap"><Badge variant="outline" className="text-[10.5px] capitalize">{l.type}</Badge>{l.reason && <div className="text-[10px] vs-muted mt-0.5">{l.reason}</div>}</TableCell>
                                <TableCell className="text-xs font-medium">{l.itemName}</TableCell>
                                <TableCell className="text-xs vs-muted">{l.locName}</TableCell>
                                <TableCell className="text-right font-bold tabular-nums text-xs">{l.qty > 0 ? `+${l.qty}` : l.qty}</TableCell>
                                <TableCell className="text-xs vs-muted whitespace-nowrap">{l.actor || 'Owner'}{l.role ? ` (${l.role})` : ''}</TableCell>
                                <TableCell className="text-xs vs-muted">{l.note || '—'}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </CardContent>
                  </Card>
                );
              })()}

              {/* SETTINGS */}
              {activeView === 'settings' && (
                <div className="space-y-4">
                  <div className="grid lg:grid-cols-2 gap-4">
                    <Card className="vs-surface">
                      <CardHeader className="pb-3"><CardTitle className="text-sm">Business Profile (GST Invoices)</CardTitle></CardHeader>
                      <CardContent className="space-y-3">
                        {[['name', 'Business / Shop Name', 'e.g. Ganga Kitchenware'], ['gstin', 'GSTIN', '20XXXXX0000X1Z5'], ['phone', 'Phone', '+91 ...'], ['address', 'Address', 'Main Market'], ['state', 'State & Code', 'Jharkhand (20)']].map(([k, lbl, ph]) => (
                          <div key={k} className="space-y-1">
                            <Label className="text-xs">{lbl}</Label>
                            <Input value={data.business[k] || ''} placeholder={ph} onChange={(e) => updateData((p) => ({ ...p, business: { ...p.business, [k]: e.target.value } }))} className="h-9" />
                          </div>
                        ))}
                        <div className="text-xs flex items-center gap-1.5 pt-1" style={{ color: activeTheme.primary }}><ShieldCheck className="w-4 h-4" /> Auto-saved locally</div>
                      </CardContent>
                    </Card>

                    <Card className="vs-surface">
                      <CardHeader className="pb-3"><CardTitle className="text-sm">Local Backup &amp; Excel</CardTitle></CardHeader>
                      <CardContent className="space-y-4">
                        <p className="text-xs vs-muted">All inventory, bills, parties, and stock logs stay strictly in local browser storage.</p>
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" className="vs-btn-primary text-xs" onClick={() => { downloadFile(JSON.stringify(data, null, 2), `avier_stock_manager_backup_${todayISO()}.json`, 'application/json'); toast('JSON backup downloaded', 'success'); }}>Download JSON Backup</Button>
                          <label className="cursor-pointer inline-flex items-center px-3.5 h-8 rounded-md border text-xs font-medium vs-surface">
                            Restore JSON
                            <input type="file" accept=".json" className="hidden" onChange={(e) => {
                              const f = e.target.files?.[0]; if (!f) return;
                              const r = new FileReader();
                              r.onload = () => { try { const p = JSON.parse(r.result); if (!Array.isArray(p.items) || !Array.isArray(p.locations)) throw new Error(); updateData({ ...defaultData(), ...p }); toast('Backup restored', 'success'); } catch { toast('Invalid JSON backup', 'error'); } };
                              r.readAsText(f); e.target.value = '';
                            }} />
                          </label>
                        </div>
                        <Separator />
                        <div className="flex flex-wrap gap-2">
                          <label className="cursor-pointer inline-flex items-center px-3.5 h-8 rounded-md text-xs font-medium vs-btn-primary">
                            Import .xls / .csv
                            <input type="file" accept=".xls,.csv,.tsv,.xml" className="hidden" onChange={(e) => { handleImportFile(e.target.files?.[0]); e.target.value = ''; }} />
                          </label>
                          <Button variant="outline" size="sm" className="h-8 text-xs" onClick={exportXls}>Export .xls</Button>
                          <Button variant="outline" size="sm" className="h-8 text-xs" onClick={exportCsv}>Export CSV</Button>
                        </div>
                        <Separator />
                        {canWipe ? (
                          <Button variant="destructive" size="sm" className="text-xs" onClick={() => setConfirmState({ open: true, title: 'Erase All Local Data', message: 'Permanently delete all items, bills, transfers, parties, and logs?', onOk: () => { updateData(defaultData()); setBillCart([]); toast('All local data erased'); } })}>Erase All Local Data</Button>
                        ) : (
                          <div className="text-xs vs-muted flex items-center gap-1.5"><Lock className="w-3.5 h-3.5" /> Vault wipe restricted to Admin role.</div>
                        )}
                      </CardContent>
                    </Card>
                  </div>

                  <div className="grid lg:grid-cols-2 gap-4">
                    <Card className="vs-surface">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm flex items-center gap-2"><Shield className="w-4 h-4" style={{ color: activeTheme.primary }} /> Role-Based Access Control (RBAC)</CardTitle>
                        <CardDescription className="text-xs vs-muted">Restrict cost prices, supplier rates, adjustments, and exports to Manager/Admin roles.</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { id: 'admin', label: 'Admin', desc: 'Full access' },
                            { id: 'manager', label: 'Manager', desc: 'Cost & POs' },
                            { id: 'staff', label: 'Staff', desc: 'Floor & Billing' }
                          ].map((r) => (
                            <button
                              key={r.id}
                              onClick={() => requestRoleChange(r.id)}
                              className="p-2.5 rounded-md border text-left transition"
                              style={{ borderColor: activeRole === r.id ? activeTheme.primary : 'var(--vs-border)', borderWidth: activeRole === r.id ? '2px' : '1px' }}
                            >
                              <div className="text-xs font-semibold">{r.label}</div>
                              <div className="text-[10.5px] vs-muted">{r.desc}</div>
                            </button>
                          ))}
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label className="text-xs">Operator Name (Audit Trail)</Label>
                            <Input value={data.security?.activeUser || ''} onChange={(e) => updateData((p) => ({ ...p, security: { ...(p.security || {}), activeUser: e.target.value } }))} placeholder="Owner / Staff Name" className="h-9" />
                          </div>
                          {canWipe && (
                            <div className="space-y-1">
                              <Label className="text-xs">Admin PIN (Optional)</Label>
                              <Input type="password" maxLength={6} value={data.security?.pin || ''} onChange={(e) => updateData((p) => ({ ...p, security: { ...(p.security || {}), pin: e.target.value } }))} placeholder="4-digit PIN" className="h-9" />
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="vs-surface">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm flex items-center gap-2"><Link2 className="w-4 h-4" style={{ color: activeTheme.primary }} /> Accounting, POS &amp; E-Commerce Sync</CardTitle>
                        <CardDescription className="text-xs vs-muted">Eliminate double entry with ready-to-import Tally, QuickBooks, Shopify &amp; webhook exports.</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="flex flex-wrap gap-2">
                          <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5 vs-surface" onClick={() => exportAccountingCsv('tally')}><Download className="w-3.5 h-3.5" /> Tally / QuickBooks CSV</Button>
                          <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5 vs-surface" onClick={() => exportAccountingCsv('pos')}><Download className="w-3.5 h-3.5" /> Shopify / POS Stock CSV</Button>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Webhook / ERP Sync URL (Optional)</Label>
                          <Input value={data.integrations?.webhookUrl || ''} onChange={(e) => updateData((p) => ({ ...p, integrations: { ...(p.integrations || {}), webhookUrl: e.target.value } }))} placeholder="https://your-pos-or-erp.example/webhook" className="h-9 text-xs" />
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  <Card className="vs-surface">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Workspace Theme (60-30-10 Rule)</CardTitle>
                      <CardDescription className="text-xs vs-muted">Semantic red, amber, and green remain reserved exclusively for stock health.</CardDescription>
                    </CardHeader>
                    <CardContent className="grid sm:grid-cols-3 gap-3">
                      {Object.entries(THEMES).map(([k, t]) => (
                        <button key={k} onClick={() => setThemeKey(k)} className="flex items-center gap-3 p-3 rounded-md border text-left transition" style={{ borderColor: themeKey === k ? t.primary : 'var(--vs-border)', borderWidth: themeKey === k ? '2px' : '1px' }}>
                          <span className="w-7 h-7 rounded-md shrink-0 flex items-center justify-center text-white" style={{ backgroundColor: t.primary }}>{themeKey === k && <Check className="w-4 h-4" />}</span>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate">{t.name}</div>
                            <div className="text-[11px] vs-muted truncate">{t.subtitle}</div>
                          </div>
                        </button>
                      ))}
                    </CardContent>
                  </Card>

                  <Card className="vs-surface">
                    <CardHeader className="pb-3"><CardTitle className="text-sm">Product Groups</CardTitle></CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex gap-2 max-w-sm">
                        <Input value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="Add new group..." className="h-9" />
                        <Button size="sm" className="h-9 vs-btn-primary" onClick={() => { if (newCat.trim() && !data.categories.includes(newCat.trim())) { updateData((p) => ({ ...p, categories: [...p.categories, newCat.trim()] })); setNewCat(''); toast('Group added', 'success'); } }}>Add</Button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {data.categories.map((c) => (
                          <Badge key={c} variant="secondary" className="gap-1.5 font-normal py-1 px-2.5">
                            {c}
                            <button onClick={() => updateData((p) => ({ ...p, categories: p.categories.filter((x) => x !== c) }))} className="hover:text-[#b91c1c]"><X className="w-3 h-3" /></button>
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="vs-sidebar md:hidden fixed bottom-0 left-0 right-0 z-30 border-t px-1 py-1.5 flex justify-around">
        {[
          { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
          { id: 'inventory', label: 'Stock', icon: Package },
          { id: 'locations', label: 'Places', icon: MapPin },
          { id: 'khata', label: 'Khata', icon: BookOpen }
        ].map(({ id, label, icon: Icon }) => {
          const active = activeView === id;
          return (
            <button key={id} onClick={() => navigateTo(id)} className="flex-1 flex flex-col items-center gap-0.5 text-[10.5px] font-semibold">
              <span className="w-12 h-7 rounded-full flex items-center justify-center transition" style={active ? { backgroundColor: 'var(--vs-tint)', color: 'var(--vs-ink)' } : undefined}><Icon className="w-4 h-4" /></span>
              <span>{label}</span>
            </button>
          );
        })}
        <button onClick={() => setDrawerOpen(true)} className="flex-1 flex flex-col items-center gap-0.5 text-[10.5px] font-semibold">
          <span className="w-12 h-7 rounded-full flex items-center justify-center"><Menu className="w-4 h-4" /></span>
          <span>More</span>
        </button>
      </nav>

      {/* SHADCN DIALOGS */}
      <ItemDialog
        open={itemModal.open} item={itemModal.item} categories={data.categories} locations={data.locations}
        suppliers={data.suppliers || []} canViewCost={canViewCost}
        onClose={() => setItemModal({ open: false, item: null })}
        onSave={(payload, id) => {
          if (id) { updateData((p) => ({ ...p, items: p.items.map((it) => it.id === id ? { ...it, ...payload } : it) })); toast('Item updated', 'success'); }
          else {
            const newId = uid('it'), tot = Object.values(payload.stock).reduce((a, b) => a + b, 0);
            updateData((p) => ({
              ...p, items: [{ id: newId, ...payload }, ...p.items],
              ledger: tot > 0 ? [{ id: uid('lg'), date: todayISO(), type: 'in', itemId: newId, itemName: payload.name, locName: 'Opening Stock', qty: tot, note: 'New item created' }, ...p.ledger] : p.ledger
            }));
            toast('Item added', 'success');
          }
          setItemModal({ open: false, item: null });
        }}
      />

      <StockInOutDialog
        open={stockModal.open} initialItemId={stockModal.itemId} items={data.items} locations={data.locations}
        onClose={() => setStockModal({ open: false, itemId: null })}
        onSubmit={({ type, itemId, date, note, updates }) => {
          const item = data.items.find((i) => i.id === itemId); if (!item) return;
          if (type === 'out') {
            for (const u of updates) { const cur = Number(item.stock?.[u.locId]) || 0; if (cur < u.qty) { toast(`Only ${cur} ${item.unit} at ${getLocName(u.locId)}`, 'error'); return; } }
          }
          const sign = type === 'out' ? -1 : 1;
          updateData((prev) => {
            const newStock = { ...(item.stock || {}) }, newLogs = [];
            updates.forEach((u) => {
              newStock[u.locId] = (Number(newStock[u.locId]) || 0) + sign * u.qty;
              newLogs.push({ id: uid('lg'), date, type: type === 'in' ? 'in' : type === 'out' ? 'out' : 'adjust', itemId: item.id, itemName: item.name, locName: getLocName(u.locId), qty: sign * u.qty, note: note || (type === 'in' ? 'Stock In' : type === 'out' ? 'Stock Out' : 'Adjustment') });
            });
            return { ...prev, items: prev.items.map((it) => it.id === item.id ? { ...it, stock: newStock } : it), ledger: [...newLogs, ...prev.ledger] };
          });
          setStockModal({ open: false, itemId: null });
          toast(`Updated ${updates.length} location${updates.length > 1 ? 's' : ''}`, 'success');
        }}
      />

      <LocationDialog
        open={locModal.open} loc={locModal.loc} onClose={() => setLocModal({ open: false, loc: null })}
        onSave={(payload, id) => {
          if (id) { updateData((p) => ({ ...p, locations: p.locations.map((l) => l.id === id ? { ...l, ...payload } : l) })); toast('Location updated', 'success'); }
          else {
            const newId = uid('loc');
            updateData((p) => ({ ...p, locations: [...p.locations, { id: newId, ...payload }], items: p.items.map((it) => ({ ...it, stock: { ...(it.stock || {}), [newId]: 0 } })) }));
            toast('Location added', 'success');
          }
          setLocModal({ open: false, loc: null });
        }}
      />

      <PartyDialog
        open={partyModal.open} party={partyModal.party} onClose={() => setPartyModal({ open: false, party: null })}
        onSave={(payload, id) => {
          if (id) { updateData((p) => ({ ...p, parties: p.parties.map((x) => x.id === id ? { ...x, ...payload } : x) })); toast('Party updated', 'success'); }
          else { const newId = uid('pt'); updateData((p) => ({ ...p, parties: [{ id: newId, ...payload, txs: [] }, ...p.parties] })); setSelectedPartyId(newId); toast('Party added', 'success'); }
          setPartyModal({ open: false, party: null });
        }}
      />

      <PartyTxDialog
        open={partyTxModal} onClose={() => setPartyTxModal(false)}
        onSave={(tx) => { updateData((p) => ({ ...p, parties: p.parties.map((pt) => pt.id !== selectedPartyId ? pt : { ...pt, txs: [{ id: uid('ptx'), ...tx }, ...(pt.txs || [])] }) })); setPartyTxModal(false); toast('Entry saved', 'success'); }}
      />

      {/* Smart .xls / .csv Import Dialog */}
      <Dialog open={importState.open} onOpenChange={(o) => !o && setImportState((s) => ({ ...s, open: false }))}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Import .xls / .csv Inventory</DialogTitle>
            <DialogDescription>Detected {importState.rows.length} rows from {importState.fileName} ({importState.format}).</DialogDescription>
          </DialogHeader>
          {importState.open && (() => {
            const header = importState.rows[0] || [], maxCols = Math.max(1, ...importState.rows.map((r) => r.length));
            const preview = (importState.skipHeader ? importState.rows.slice(1) : importState.rows).slice(0, 7);
            return (
              <div className="space-y-4">
                <div className="grid sm:grid-cols-3 gap-3">
                  <div className="space-y-1"><Label className="text-xs">Import Mode</Label><NativeSelect value={importState.mode} onChange={(e) => setImportState((s) => ({ ...s, mode: e.target.value }))} className="w-full text-xs"><option value="merge_replace">Smart Merge (Update Qty + Add New)</option><option value="merge_add">Smart Merge (Add to Qty + Add New)</option><option value="create_only">Create New Only</option></NativeSelect></div>
                  <div className="space-y-1"><Label className="text-xs">Target Location</Label><NativeSelect value={importState.targetLoc} onChange={(e) => setImportState((s) => ({ ...s, targetLoc: e.target.value }))} className="w-full text-xs">{data.locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}{data.locations.length > 1 && <option value="__all__">All Locations (Same Qty Each)</option>}</NativeSelect></div>
                  <label className="flex items-center gap-2 text-xs pt-5 cursor-pointer"><input type="checkbox" checked={importState.skipHeader} onChange={(e) => setImportState((s) => ({ ...s, skipHeader: e.target.checked }))} /> First row is header</label>
                  {[['colName', 'Item Name *', false], ['colQty', 'Quantity', true], ['colGroup', 'Group', true], ['colNote', 'Note', true]].map(([k, lbl, allowNone]) => (
                    <div key={k} className="space-y-1"><Label className="text-xs">{lbl}</Label><NativeSelect value={importState[k]} onChange={(e) => setImportState((s) => ({ ...s, [k]: Number(e.target.value) }))} className="w-full text-xs">{allowNone && <option value={-1}>— None —</option>}{Array.from({ length: maxCols }, (_, i) => <option key={i} value={i}>Col {i + 1}: {(header[i] || 'Empty').slice(0, 20)}</option>)}</NativeSelect></div>
                  ))}
                </div>
                <div className="rounded-md border overflow-auto max-h-52">
                  <Table>
                    <TableHeader><TableRow><TableHead>Action</TableHead><TableHead>Item Name</TableHead><TableHead className="text-right">Qty</TableHead><TableHead>Group</TableHead><TableHead>Note</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {preview.map((r, idx) => {
                        const nm = (r[importState.colName] || '').trim();
                        const qv = Math.max(0, Math.round(Number(String(importState.colQty >= 0 ? (r[importState.colQty] || '0') : '0').replace(/[^0-9.-]/g, '')) || 0));
                        const ex = importState.mode !== 'create_only' && nm ? findExistingItem(nm) : null;
                        const oldQ = ex ? (importState.targetLoc === '__all__' ? getTotalQty(ex) : (Number(ex.stock?.[importState.targetLoc]) || 0)) : 0;
                        const newQ = ex ? (importState.mode === 'merge_add' ? oldQ + qv : qv) : qv;
                        return (
                          <TableRow key={idx}>
                            <TableCell><Badge variant={ex ? 'secondary' : 'outline'} className="text-[10.5px]">{ex ? 'UPDATE' : 'NEW'}</Badge></TableCell>
                            <TableCell className="text-xs font-medium">{nm || '—'}</TableCell>
                            <TableCell className="text-right tabular-nums text-xs">{ex ? `${oldQ} → ${newQ}` : qv}</TableCell>
                            <TableCell className="text-xs">{importState.colGroup >= 0 ? (r[importState.colGroup] || 'Other') : 'Other'}</TableCell>
                            <TableCell className="text-xs vs-muted">{importState.colNote >= 0 ? (r[importState.colNote] || '') : ''}</TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </div>
            );
          })()}
          <DialogFooter>
            <Button variant="outline" onClick={() => setImportState((s) => ({ ...s, open: false }))}>Cancel</Button>
            <Button className="vs-btn-primary" onClick={confirmImport}>Import Items</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Invoice Dialog */}
      <Dialog open={Boolean(invoiceModal)} onOpenChange={(o) => !o && setInvoiceModal(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>GST Tax Invoice / Challan</DialogTitle></DialogHeader>
          {invoiceModal && (
            <div className="border rounded-md p-5 text-xs space-y-4">
              <div className="flex justify-between gap-4 border-b-2 pb-3" style={{ borderColor: activeTheme.primary }}>
                <div><div className="text-base font-bold" style={{ color: activeTheme.primary }}>{data.business.name || 'Avier Stock Manager'}</div><div>{data.business.address} {data.business.state}</div><div>GSTIN: <strong>{data.business.gstin || 'Unregistered'}</strong> · Ph: {data.business.phone || '—'}</div></div>
                <div className="text-right"><div className="font-bold uppercase">{invoiceModal.mode === 'wholesale' ? 'Wholesale Tax Invoice' : 'Retail Tax Invoice'}</div><div>Invoice #: <strong>{invoiceModal.invoiceNo}</strong></div><div>Date: <strong>{invoiceModal.date}</strong></div></div>
              </div>
              <div><div className="text-[10px] uppercase vs-muted">Billed To</div><div className="font-bold text-sm">{invoiceModal.customer}</div>{invoiceModal.partyMeta && <div>{invoiceModal.partyMeta}</div>}</div>
              <Table>
                <TableHeader><TableRow><TableHead>Description</TableHead><TableHead>HSN</TableHead><TableHead className="text-right">Qty</TableHead><TableHead className="text-right">Rate</TableHead><TableHead className="text-right">GST%</TableHead><TableHead className="text-right">Total</TableHead></TableRow></TableHeader>
                <TableBody>{invoiceModal.lines.map((l, i) => <TableRow key={i}><TableCell className="font-medium">{l.name}</TableCell><TableCell>{l.hsn || '—'}</TableCell><TableCell className="text-right tabular-nums">{l.qty}</TableCell><TableCell className="text-right tabular-nums">{l.rate.toFixed(2)}</TableCell><TableCell className="text-right tabular-nums">{l.gst}%</TableCell><TableCell className="text-right font-semibold tabular-nums">{l.lineTotal.toFixed(2)}</TableCell></TableRow>)}</TableBody>
              </Table>
              <div className="w-60 ml-auto space-y-1">
                <div className="flex justify-between"><span>Taxable:</span><span className="tabular-nums">{formatINR(invoiceModal.taxable)}</span></div>
                {invoiceModal.taxType === 'intra' ? <><div className="flex justify-between"><span>CGST:</span><span className="tabular-nums">{formatINR(invoiceModal.totalGst / 2)}</span></div><div className="flex justify-between"><span>SGST:</span><span className="tabular-nums">{formatINR(invoiceModal.totalGst / 2)}</span></div></> : <div className="flex justify-between"><span>IGST:</span><span className="tabular-nums">{formatINR(invoiceModal.totalGst)}</span></div>}
                <div className="flex justify-between font-bold text-sm border-t pt-1"><span>Grand Total:</span><span className="tabular-nums">{formatINR(invoiceModal.grandTotal)}</span></div>
              </div>
            </div>
          )}
          <DialogFooter><Button className="vs-btn-primary gap-1.5" onClick={() => window.print()}><Printer className="w-4 h-4" /> Print / Save PDF</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Command Palette Dialog */}
      <Dialog open={cmdOpen} onOpenChange={setCmdOpen}>
        <DialogContent className="max-w-lg p-0 overflow-hidden gap-0">
          <div className="flex items-center gap-2 px-4 py-3 border-b" style={{ borderColor: 'var(--vs-border)' }}>
            <Search className="w-4 h-4 vs-muted" />
            <input autoFocus value={cmdQuery} onChange={(e) => setCmdQuery(e.target.value)} placeholder="Jump to screen, action, or search SKU…" className="flex-1 text-sm bg-transparent outline-none border-none" />
          </div>
          <div className="max-h-72 overflow-y-auto p-2 space-y-0.5">
            {[
              { label: 'Add New Inventory Item', sub: 'Action', fn: () => setItemModal({ open: true, item: null }) },
              { label: 'Stock In / Out (All Locations)', sub: 'Action', fn: () => data.items.length ? setStockModal({ open: true, itemId: null }) : toast('Add an item first', 'error') },
              { label: 'Export Excel (.xls)', sub: 'Action', fn: exportXls },
              ...navItems.map((n) => ({ label: `Go to ${n.label}`, sub: 'View', fn: () => navigateTo(n.id) })),
              ...data.items.slice(0, 25).map((it) => ({ label: it.name, sub: `${getTotalQty(it)} ${it.unit} · ${it.group}`, fn: () => { setInvSearch(it.name); navigateTo('inventory'); } }))
            ].filter((c) => !cmdQuery.trim() || `${c.label} ${c.sub}`.toLowerCase().includes(cmdQuery.toLowerCase())).slice(0, 10).map((c, idx) => (
              <button key={idx} onClick={() => { c.fn(); setCmdOpen(false); }} className="w-full flex items-center justify-between px-3 py-2 rounded-md hover:bg-black/5 dark:hover:bg-white/5 text-left text-sm">
                <span className="font-medium">{c.label}</span>
                <span className="text-[11px] vs-muted">{c.sub}</span>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Barcode Label Printer Dialog */}
      <Dialog open={labelModal.open} onOpenChange={(o) => !o && setLabelModal({ open: false, item: null })}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Printable Barcode Label</DialogTitle><DialogDescription>Standard thermal / A4 shelf &amp; SKU sticker.</DialogDescription></DialogHeader>
          {labelModal.item && (() => {
            const it = labelModal.item;
            const { bars, width } = buildBarcodeBars(it.sku);
            return (
              <div className="border-2 border-dashed rounded-lg p-4 bg-white text-black space-y-2 text-center">
                <div className="text-xs font-bold uppercase tracking-wide">{data.business.name || 'Avier Stock Manager'}</div>
                <div className="text-sm font-bold leading-tight">{it.name}{it.variant ? ` (${it.variant})` : ''}</div>
                <div className="flex justify-center py-1">
                  <svg viewBox={`0 0 ${width} 54`} className="w-full max-w-[240px] h-14">
                    {bars.map((b, i) => <rect key={i} x={b.x} y={4} width={b.w} height={46} fill="#111" />)}
                  </svg>
                </div>
                <div className="font-mono text-xs font-bold tracking-widest">{it.sku}</div>
                <div className="flex items-center justify-between text-[11px] border-t pt-1.5">
                  <span>MRP: <strong>{formatINR(it.mrp || it.retail)}</strong></span>
                  <span>{it.binLocation ? `Bin: ${it.binLocation}` : it.group}</span>
                </div>
                {it.batchNo && <div className="text-[10px] text-neutral-600">Batch: {it.batchNo}{it.expiryDate ? ` · Exp: ${it.expiryDate}` : ''}</div>}
              </div>
            );
          })()}
          <DialogFooter>
            <Button variant="outline" onClick={() => setLabelModal({ open: false, item: null })}>Close</Button>
            <Button className="vs-btn-primary gap-1.5" onClick={() => window.print()}><Printer className="w-4 h-4" /> Print Label</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Supplier Dialog */}
      <SupplierDialog
        open={supplierModal.open} supplier={supplierModal.supplier}
        onClose={() => setSupplierModal({ open: false, supplier: null })}
        onSave={(payload, id) => {
          if (id) { updateData((p) => ({ ...p, suppliers: (p.suppliers || []).map((s) => s.id === id ? { ...s, ...payload } : s) })); toast('Supplier updated', 'success'); }
          else { updateData((p) => ({ ...p, suppliers: [{ id: uid('sup'), ...payload }, ...(p.suppliers || [])] })); toast('Supplier added', 'success'); }
          setSupplierModal({ open: false, supplier: null });
        }}
      />

      {/* Purchase Order Dialog */}
      <PurchaseOrderDialog
        open={poModal.open} draft={poModal.draft} items={data.items} suppliers={data.suppliers || []} locations={data.locations}
        onClose={() => setPoModal({ open: false, draft: null })}
        onSave={(payload) => {
          const poNo = `PO-${data.nextPoSeq || 5001}`;
          const sup = (data.suppliers || []).find((s) => s.id === payload.supplierId);
          updateData((p) => ({
            ...p,
            nextPoSeq: (p.nextPoSeq || 5001) + 1,
            purchaseOrders: [{ id: uid('po'), poNo, date: todayISO(), supplierId: payload.supplierId, supplierName: sup?.name || payload.supplierName || 'Direct Vendor', targetLocId: payload.targetLocId, status: 'ordered', lines: payload.lines }, ...(p.purchaseOrders || [])]
          }));
          setPoModal({ open: false, draft: null });
          setPurchTab('pos');
          toast(`Purchase Order ${poNo} created`, 'success');
        }}
      />

      {/* Receiving & Paperwork Check Dialog */}
      <ReceiveOrderDialog
        open={receiveModal.open} po={receiveModal.po}
        onClose={() => setReceiveModal({ open: false, po: null })}
        onConfirm={({ po, receivedLines, invoiceNo, invoiceTotal, notes }) => {
          let hasDiscrepancy = false;
          const expectedTotal = receivedLines.reduce((s, l) => s + (Number(l.orderedQty) || 0) * (Number(l.unitCost) || 0), 0);
          if (invoiceTotal > 0 && Math.abs(invoiceTotal - expectedTotal) > 1) hasDiscrepancy = true;
          receivedLines.forEach((l) => {
            if ((Number(l.receivedQty) || 0) !== (Number(l.orderedQty) || 0) || (Number(l.damagedQty) || 0) > 0) hasDiscrepancy = true;
          });
          updateData((prev) => {
            const newLogs = [];
            const nextItems = prev.items.map((it) => {
              const line = receivedLines.find((l) => l.itemId === it.id);
              if (!line) return it;
              const goodQty = Math.max(0, (Number(line.receivedQty) || 0) - (Number(line.damagedQty) || 0));
              if (goodQty > 0) {
                newLogs.push(stampLog({ id: uid('lg'), date: todayISO(), type: 'in', itemId: it.id, itemName: it.name, locName: getLocName(po.targetLocId), qty: goodQty, reason: 'PO Receiving', note: `${po.poNo} · Inv ${invoiceNo || 'N/A'}` }));
              }
              if ((Number(line.damagedQty) || 0) > 0) {
                newLogs.push(stampLog({ id: uid('lg'), date: todayISO(), type: 'adjust', itemId: it.id, itemName: it.name, locName: getLocName(po.targetLocId), qty: 0, reason: 'Damaged', note: `${line.damagedQty} damaged on ${po.poNo} delivery` }));
              }
              return { ...it, stock: { ...it.stock, [po.targetLocId]: (Number(it.stock?.[po.targetLocId]) || 0) + goodQty } };
            });
            return {
              ...prev,
              items: nextItems,
              purchaseOrders: (prev.purchaseOrders || []).map((x) => x.id === po.id ? { ...x, status: hasDiscrepancy ? 'discrepancy' : 'received', lines: receivedLines, invoiceNo, invoiceTotal, paperworkNotes: notes } : x),
              ledger: [...newLogs, ...prev.ledger]
            };
          });
          setReceiveModal({ open: false, po: null });
          toast(hasDiscrepancy ? `${po.poNo} received with flagged discrepancy` : `${po.poNo} verified & received cleanly`, hasDiscrepancy ? 'error' : 'success');
        }}
      />

      {/* Kit / BOM Dialog */}
      <KitDialog
        open={kitModal.open} items={data.items}
        onClose={() => setKitModal({ open: false, kit: null })}
        onSave={(payload) => {
          updateData((p) => ({ ...p, kits: [{ id: uid('kit'), ...payload }, ...(p.kits || [])] }));
          setKitModal({ open: false, kit: null });
          toast('Kit / BOM saved', 'success');
        }}
      />

      {/* Admin PIN Unlock Dialog */}
      <Dialog open={pinModal.open} onOpenChange={(o) => !o && setPinModal({ open: false, targetRole: 'admin', input: '' })}>
        <DialogContent className="max-w-xs">
          <DialogHeader><DialogTitle>Enter Admin PIN</DialogTitle><DialogDescription>Verify PIN to switch to {pinModal.targetRole.toUpperCase()}.</DialogDescription></DialogHeader>
          <Input type="password" value={pinModal.input} onChange={(e) => setPinModal((p) => ({ ...p, input: e.target.value }))} placeholder="Enter PIN" autoFocus />
          <DialogFooter>
            <Button variant="outline" onClick={() => setPinModal({ open: false, targetRole: 'admin', input: '' })}>Cancel</Button>
            <Button className="vs-btn-primary" onClick={() => {
              if (pinModal.input === (data.security?.pin || '').trim()) {
                updateData((p) => ({ ...p, security: { ...(p.security || {}), activeRole: pinModal.targetRole } }));
                setPinModal({ open: false, targetRole: 'admin', input: '' });
                toast(`Unlocked ${pinModal.targetRole.toUpperCase()}`, 'success');
              } else {
                toast('Incorrect PIN', 'error');
              }
            }}>Unlock</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Admin / Staff QR Pairing Dialog */}
      <Dialog open={qrModalOpen} onOpenChange={(o) => { if (!o) { stopQrCamera(); setQrModalOpen(false); } }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <QrCode className="w-4 h-4" style={{ color: activeTheme.primary }} />
              {activeRole === 'admin' ? 'Admin Team Pairing QR' : 'Pair with Admin via QR'}
            </DialogTitle>
            <DialogDescription>
              {activeRole === 'admin'
                ? 'Let staff scan this QR code to link their device to your 16-digit Admin ID.'
                : 'Scan your Admin’s QR code or paste their 16-digit ID to link this staff device.'}
            </DialogDescription>
          </DialogHeader>
          {activeRole === 'admin' ? (() => {
            const id16 = data.auth?.userId16 || generate16DigitUserId(data.auth?.email || 'admin@avier.local');
            const payload = buildPairingPayload(id16, data.auth?.email || '', data.business?.name || 'Avier Stock Manager');
            return (
              <div className="flex flex-col items-center gap-3 py-2 text-center">
                <QrMatrixSvg value={payload} size={184} fg={activeTheme.primary} />
                <div className="space-y-0.5">
                  <div className="text-[10.5px] uppercase tracking-wider vs-muted">Admin 16-Digit User ID</div>
                  <div className="font-mono text-sm font-bold tracking-wider">{id16}</div>
                  {data.auth?.email && <div className="text-xs vs-muted">{data.auth.email}</div>}
                </div>
                <div className="flex gap-2 w-full">
                  <Button variant="outline" size="sm" className="flex-1 text-xs gap-1" onClick={() => { navigator.clipboard?.writeText(id16); toast('16-digit ID copied', 'success'); }}>
                    <Copy className="w-3.5 h-3.5" /> Copy ID
                  </Button>
                  <Button size="sm" className="flex-1 text-xs vs-btn-primary gap-1" onClick={() => { navigator.clipboard?.writeText(payload); toast('Pairing code copied', 'success'); }}>
                    <Copy className="w-3.5 h-3.5" /> Copy QR Code
                  </Button>
                </div>
              </div>
            );
          })() : (
            <div className="space-y-3 py-1">
              {data.auth?.linkedAdminId && (
                <div className="p-2.5 rounded-md bg-[#f0fdf4] text-[#166534] dark:bg-emerald-500/15 dark:text-emerald-300 text-xs flex items-center justify-between">
                  <span className="font-medium truncate">Linked: {data.auth.linkedAdminId}</span>
                  <button className="underline text-[11px]" onClick={() => updateData((p) => ({ ...p, auth: { ...(p.auth || {}), linkedAdminId: '', linkedAdminEmail: '' } }))}>Unlink</button>
                </div>
              )}
              {!qrCamActive ? (
                <Button variant="outline" className="w-full gap-1.5 text-xs" onClick={() => startQrPairCamera(true)}><Camera className="w-4 h-4" /> Open Camera to Scan Admin QR</Button>
              ) : (
                <div className="space-y-2">
                  <div className="relative rounded-md overflow-hidden border bg-black min-h-[200px]">
                    {'BarcodeDetector' in window ? (
                      <>
                        <video ref={qrVideoRef} playsInline muted className="w-full h-full object-cover" />
                        <div className="absolute inset-8 border-2 border-white/80 rounded-lg pointer-events-none" />
                      </>
                    ) : (
                      <div id="avier-pair-html5qr" className="w-full" />
                    )}
                  </div>
                  <Button variant="destructive" size="sm" className="w-full text-xs" onClick={stopQrCamera}>Stop Camera</Button>
                </div>
              )}
              {qrCamError && <div className="text-[11px] vs-muted">{qrCamError}</div>}
              <div className="flex gap-2">
                <Input value={pairInput} onChange={(e) => setPairInput(e.target.value)} placeholder="Paste Admin 16-digit ID or QR code..." className="h-9 text-xs font-mono" />
                <Button className="h-9 vs-btn-primary text-xs" onClick={() => { if (applyPairingString(pairInput, true)) setQrModalOpen(false); }}>Pair</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Confirm Dialog */}
      <Dialog open={confirmState.open} onOpenChange={(o) => !o && setConfirmState({ open: false, title: '', message: '', onOk: null })}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{confirmState.title}</DialogTitle><DialogDescription>{confirmState.message}</DialogDescription></DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmState({ open: false, title: '', message: '', onOk: null })}>Cancel</Button>
            <Button variant="destructive" onClick={() => { confirmState.onOk?.(); setConfirmState({ open: false, title: '', message: '', onOk: null }); }}>Confirm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Stacked Toasts */}
      <div className="fixed bottom-20 md:bottom-5 right-4 left-4 md:left-auto z-[70] flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div key={t.id} className={`px-4 py-2.5 rounded-md text-xs font-medium shadow-lg text-center md:text-left ${t.type === 'success' ? 'bg-[#166534] text-white' : t.type === 'error' ? 'bg-[#b91c1c] text-white' : 'bg-[#1c1917] text-white'}`}>
            {t.msg}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
   5. SHADCN FORM DIALOGS
   ============================================================================ */

function ItemDialog({ open, item, categories, locations, suppliers = [], canViewCost = true, onClose, onSave }) {
  const [form, setForm] = useState({});
  useEffect(() => {
    if (!open) return;
    const stock = {}, reserved = {};
    locations.forEach((l) => {
      stock[l.id] = item ? (Number(item.stock?.[l.id]) || 0) : 0;
      reserved[l.id] = item ? (Number(item.reserved?.[l.id]) || 0) : 0;
    });
    setForm({
      name: item?.name || '', variant: item?.variant || '', group: item?.group || categories[0] || 'Cooker',
      sku: item?.sku || '', hsn: item?.hsn || '', unit: item?.unit || 'pcs',
      cost: item?.cost ?? 0, mrp: item?.mrp ?? 0, gst: item?.gst ?? 18,
      retail: item?.retail ?? 0, wholesale: item?.wholesale ?? 0,
      moq: item?.moq ?? 5, minStock: item?.minStock ?? 5,
      safetyStock: item?.safetyStock ?? 2, maxStock: item?.maxStock ?? 25,
      leadTimeDays: item?.leadTimeDays ?? 3, preferredSupplierId: item?.preferredSupplierId || '',
      binLocation: item?.binLocation || '', batchNo: item?.batchNo || '',
      expiryDate: item?.expiryDate || '', serialNumbers: item?.serialNumbers || '',
      note: item?.note || '', stock, reserved
    });
  }, [open, item, categories, locations]);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{item ? 'Edit Inventory Item' : 'Add Inventory Item'}</DialogTitle></DialogHeader>
        <div className="grid sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 space-y-1"><Label className="text-xs">Item Name *</Label><Input value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Hawkins Classic 5L Cooker" /></div>
          <div className="space-y-1"><Label className="text-xs">Variant (Size/Color/Pack)</Label><Input value={form.variant || ''} onChange={(e) => setForm({ ...form, variant: e.target.value })} placeholder="e.g. 5L · Black" /></div>
          <div className="space-y-1"><Label className="text-xs">Group</Label><NativeSelect value={form.group || ''} onChange={(e) => setForm({ ...form, group: e.target.value })} className="w-full">{categories.map((c) => <option key={c} value={c}>{c}</option>)}</NativeSelect></div>
          <div className="space-y-1"><Label className="text-xs">SKU / Barcode</Label><Input value={form.sku || ''} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="Auto if blank" /></div>
          <div className="space-y-1"><Label className="text-xs">HSN / Unit</Label><div className="flex gap-1.5"><Input value={form.hsn || ''} onChange={(e) => setForm({ ...form, hsn: e.target.value })} placeholder="7615" className="w-1/2" /><NativeSelect value={form.unit || 'pcs'} onChange={(e) => setForm({ ...form, unit: e.target.value })} className="w-1/2">{['pcs', 'set', 'box', 'dozen', 'kg'].map((u) => <option key={u}>{u}</option>)}</NativeSelect></div></div>
          {canViewCost ? (
            <div className="space-y-1"><Label className="text-xs">Cost Price (₹)</Label><Input type="number" min="0" value={form.cost ?? 0} onChange={(e) => setForm({ ...form, cost: e.target.value })} className="tabular-nums" /></div>
          ) : (
            <div className="space-y-1"><Label className="text-xs flex items-center gap-1"><Lock className="w-3 h-3" /> Cost Price</Label><Input disabled value="Restricted" /></div>
          )}
          <div className="space-y-1"><Label className="text-xs">MRP (₹)</Label><Input type="number" min="0" value={form.mrp ?? 0} onChange={(e) => setForm({ ...form, mrp: e.target.value })} className="tabular-nums" /></div>
          <div className="space-y-1"><Label className="text-xs">GST (%)</Label><NativeSelect value={form.gst ?? 18} onChange={(e) => setForm({ ...form, gst: e.target.value })} className="w-full">{[0, 5, 12, 18, 28].map((g) => <option key={g} value={g}>{g}%</option>)}</NativeSelect></div>
          <div className="space-y-1"><Label className="text-xs">Retail Price (₹)</Label><Input type="number" min="0" value={form.retail ?? 0} onChange={(e) => setForm({ ...form, retail: e.target.value })} className="tabular-nums" /></div>
          <div className="space-y-1"><Label className="text-xs">Wholesale Price (₹)</Label><Input type="number" min="0" value={form.wholesale ?? 0} onChange={(e) => setForm({ ...form, wholesale: e.target.value })} className="tabular-nums" /></div>
          <div className="space-y-1"><Label className="text-xs">Wholesale MOQ</Label><Input type="number" min="1" value={form.moq ?? 5} onChange={(e) => setForm({ ...form, moq: e.target.value })} className="tabular-nums" /></div>
        </div>
        <Separator className="my-2" />
        <div className="grid sm:grid-cols-3 gap-3">
          <div className="space-y-1"><Label className="text-xs">Bin / Shelf / Zone</Label><Input value={form.binLocation || ''} onChange={(e) => setForm({ ...form, binLocation: e.target.value })} placeholder="Rack A2 · Shelf 3" /></div>
          <div className="space-y-1"><Label className="text-xs">Batch / Lot No.</Label><Input value={form.batchNo || ''} onChange={(e) => setForm({ ...form, batchNo: e.target.value })} placeholder="LOT-2026-09" /></div>
          <div className="space-y-1"><Label className="text-xs">Expiry Date (FEFO)</Label><Input type="date" value={form.expiryDate || ''} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} /></div>
          <div className="space-y-1"><Label className="text-xs">Reorder Point / Min</Label><Input type="number" min="0" value={form.minStock ?? 5} onChange={(e) => setForm({ ...form, minStock: e.target.value })} className="tabular-nums" /></div>
          <div className="space-y-1"><Label className="text-xs">Safety / Max Stock</Label><div className="flex gap-1.5"><Input type="number" min="0" value={form.safetyStock ?? 2} onChange={(e) => setForm({ ...form, safetyStock: e.target.value })} placeholder="Safe" className="tabular-nums" /><Input type="number" min="0" value={form.maxStock ?? 25} onChange={(e) => setForm({ ...form, maxStock: e.target.value })} placeholder="Max" className="tabular-nums" /></div></div>
          <div className="space-y-1"><Label className="text-xs">Lead Time (Days) / Supplier</Label><div className="flex gap-1.5"><Input type="number" min="1" value={form.leadTimeDays ?? 3} onChange={(e) => setForm({ ...form, leadTimeDays: e.target.value })} className="w-16 tabular-nums" /><NativeSelect value={form.preferredSupplierId || ''} onChange={(e) => setForm({ ...form, preferredSupplierId: e.target.value })} className="flex-1"><option value="">Any Vendor</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</NativeSelect></div></div>
          <div className="sm:col-span-2 space-y-1"><Label className="text-xs">Serial Numbers (comma/newline separated)</Label><Input value={form.serialNumbers || ''} onChange={(e) => setForm({ ...form, serialNumbers: e.target.value })} placeholder="SN-9012, SN-9013" /></div>
          <div className="space-y-1"><Label className="text-xs">Inline Stock Note</Label><Input value={form.note || ''} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="to ask, ×, 28 Dec" /></div>
        </div>
        <Separator className="my-2" />
        <div className="space-y-2">
          <Label className="text-xs">Stock by Location (On-Hand &amp; Reserved)</Label>
          <div className="grid sm:grid-cols-2 gap-3">
            {locations.map((l) => (
              <div key={l.id} className="rounded-md border p-2.5 space-y-1.5" style={{ borderColor: 'var(--vs-border)' }}>
                <div className="text-xs font-medium">{l.name}</div>
                <div className="grid grid-cols-2 gap-2">
                  <div><Label className="text-[10.5px] vs-muted">On-Hand</Label><Input type="number" min="0" value={form.stock?.[l.id] ?? 0} onChange={(e) => setForm((f) => ({ ...f, stock: { ...f.stock, [l.id]: Math.max(0, parseInt(e.target.value, 10) || 0) } }))} className="h-8 tabular-nums text-xs" /></div>
                  <div><Label className="text-[10.5px] vs-muted">Reserved</Label><Input type="number" min="0" value={form.reserved?.[l.id] ?? 0} onChange={(e) => setForm((f) => ({ ...f, reserved: { ...f.reserved, [l.id]: Math.max(0, parseInt(e.target.value, 10) || 0) } }))} className="h-8 tabular-nums text-xs" /></div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button className="vs-btn-primary" onClick={() => form.name?.trim() && onSave({
            ...form, name: form.name.trim(), sku: form.sku?.trim() || `SKU-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
            cost: Number(form.cost) || 0, mrp: Number(form.mrp) || 0, gst: Number(form.gst) || 0,
            retail: Number(form.retail) || 0, wholesale: Number(form.wholesale) || 0,
            moq: Math.max(1, parseInt(form.moq, 10) || 1), minStock: Math.max(0, parseInt(form.minStock, 10) || 0),
            safetyStock: Math.max(0, parseInt(form.safetyStock, 10) || 0), maxStock: Math.max(0, parseInt(form.maxStock, 10) || 0),
            leadTimeDays: Math.max(1, parseInt(form.leadTimeDays, 10) || 1)
          }, item?.id)}>Save Item</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function StockInOutDialog({ open, initialItemId, items, locations, onClose, onSubmit }) {
  const [type, setType] = useState('in');
  const [scope, setScope] = useState('all');
  const [itemId, setItemId] = useState('');
  const [singleLoc, setSingleLoc] = useState('');
  const [singleQty, setSingleQty] = useState('');
  const [fillAll, setFillAll] = useState('');
  const [allQty, setAllQty] = useState({});
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!open) return;
    setItemId(initialItemId || items[0]?.id || '');
    setSingleLoc(locations[0]?.id || '');
    setSingleQty(''); setFillAll('');
    const init = {}; locations.forEach((l) => { init[l.id] = '0'; }); setAllQty(init);
    setDate(todayISO()); setNote('');
  }, [open, initialItemId, items, locations]);

  const item = items.find((i) => i.id === itemId);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Stock In / Out</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1"><Label className="text-xs">Action Type</Label><NativeSelect value={type} onChange={(e) => setType(e.target.value)} className="w-full"><option value="in">Stock In (+ Purchase / Return)</option><option value="out">Stock Out (- Dispatch / Damage)</option><option value="adjust_add">Manual Adjust (+ Add)</option></NativeSelect></div>
            <div className="space-y-1"><Label className="text-xs">Date</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
          </div>
          <div className="space-y-1"><Label className="text-xs">Item</Label><NativeSelect value={itemId} onChange={(e) => setItemId(e.target.value)} className="w-full">{items.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.sku})</option>)}</NativeSelect></div>
          <div className="flex items-center justify-between">
            <Label className="text-xs">Apply To</Label>
            <Tabs value={scope} onValueChange={setScope}><TabsList className="h-8"><TabsTrigger value="all" className="text-xs">All Locations</TabsTrigger><TabsTrigger value="single" className="text-xs">Single Location</TabsTrigger></TabsList></Tabs>
          </div>
          {scope === 'single' ? (
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1"><Label className="text-xs">Location</Label><NativeSelect value={singleLoc} onChange={(e) => setSingleLoc(e.target.value)} className="w-full">{locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</NativeSelect>{item && <div className="text-[11px] vs-muted">Available: {Number(item.stock?.[singleLoc]) || 0} {item.unit}</div>}</div>
              <div className="space-y-1"><Label className="text-xs">Quantity</Label><Input type="number" min="1" value={singleQty} onChange={(e) => setSingleQty(e.target.value)} placeholder="0" className="tabular-nums" /></div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex gap-2">
                <Input type="number" min="0" value={fillAll} onChange={(e) => setFillAll(e.target.value)} placeholder="Quick fill qty for all" className="w-48 h-8 text-xs tabular-nums" />
                <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => { const n = {}; locations.forEach((l) => { n[l.id] = String(Math.max(0, parseInt(fillAll, 10) || 0)); }); setAllQty(n); }}>Apply to All</Button>
              </div>
              <div className="rounded-md border overflow-hidden">
                <Table>
                  <TableHeader><TableRow><TableHead>Location</TableHead><TableHead className="text-right">Current</TableHead><TableHead className="text-right">Qty</TableHead></TableRow></TableHeader>
                  <TableBody>{locations.map((l) => <TableRow key={l.id}><TableCell className="text-xs font-medium">{l.name}</TableCell><TableCell className="text-right tabular-nums text-xs vs-muted">{item ? (Number(item.stock?.[l.id]) || 0) : 0} {item?.unit || ''}</TableCell><TableCell className="text-right"><Input type="number" min="0" value={allQty[l.id] ?? '0'} onChange={(e) => setAllQty((p) => ({ ...p, [l.id]: e.target.value }))} className="w-20 h-7 text-right tabular-nums text-xs ml-auto" /></TableCell></TableRow>)}</TableBody>
                </Table>
              </div>
            </div>
          )}
          <div className="space-y-1"><Label className="text-xs">Reference / Note</Label><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Bill #442, Distributor Name" /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button className="vs-btn-primary" onClick={() => {
            const updates = scope === 'single' ? [{ locId: singleLoc, qty: Math.max(0, parseInt(singleQty, 10) || 0) }].filter((u) => u.qty > 0) : locations.map((l) => ({ locId: l.id, qty: Math.max(0, parseInt(allQty[l.id], 10) || 0) })).filter((u) => u.qty > 0);
            if (updates.length) onSubmit({ type, itemId, date, note, updates });
          }}>Update Stock</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function LocationDialog({ open, loc, onClose, onSave }) {
  const [form, setForm] = useState({ name: '', type: 'Retail Showroom', address: '', phone: '', zonesText: '' });
  useEffect(() => {
    if (open) setForm({ name: loc?.name || '', type: loc?.type || 'Retail Showroom', address: loc?.address || '', phone: loc?.phone || '', zonesText: Array.isArray(loc?.zones) ? loc.zones.join(', ') : '' });
  }, [open, loc]);
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{loc ? 'Edit Location' : 'Add Location'}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1"><Label className="text-xs">Location Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Central Godown" /></div>
          <div className="space-y-1"><Label className="text-xs">Type</Label><NativeSelect value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full"><option>Retail Showroom</option><option>Godown / Warehouse</option><option>Wholesale Depot</option><option>Branch Shop</option></NativeSelect></div>
          <div className="space-y-1"><Label className="text-xs">Zones / Bins (comma-separated)</Label><Input value={form.zonesText} onChange={(e) => setForm({ ...form, zonesText: e.target.value })} placeholder="Rack A1, Shelf B2, Counter" /></div>
          <div className="space-y-1"><Label className="text-xs">Address</Label><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
          <div className="space-y-1"><Label className="text-xs">Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button className="vs-btn-primary" onClick={() => form.name.trim() && onSave({ name: form.name.trim(), type: form.type, address: form.address, phone: form.phone, zones: form.zonesText.split(',').map((z) => z.trim()).filter(Boolean) }, loc?.id)}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PartyDialog({ open, party, onClose, onSave }) {
  const [form, setForm] = useState({ name: '', type: 'Wholesale Buyer', phone: '', gstin: '', openingBalance: 0, note: '' });
  useEffect(() => { if (open) setForm({ name: party?.name || '', type: party?.type || 'Wholesale Buyer', phone: party?.phone || '', gstin: party?.gstin || '', openingBalance: party?.openingBalance || 0, note: party?.note || '' }); }, [open, party]);
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{party ? 'Edit Party' : 'Add Party'}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1"><Label className="text-xs">Party Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Sharma Hardware" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label className="text-xs">Type</Label><NativeSelect value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full"><option>Wholesale Buyer</option><option>Retail Customer</option><option>Supplier</option></NativeSelect></div>
            <div className="space-y-1"><Label className="text-xs">Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label className="text-xs">GSTIN</Label><Input value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} /></div>
            <div className="space-y-1"><Label className="text-xs">Opening Due (₹)</Label><Input type="number" step="0.01" value={form.openingBalance} onChange={(e) => setForm({ ...form, openingBalance: e.target.value })} className="tabular-nums" /></div>
          </div>
          <div className="space-y-1"><Label className="text-xs">Note / Area</Label><Input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button className="vs-btn-primary" onClick={() => form.name.trim() && onSave({ ...form, name: form.name.trim(), openingBalance: Number(form.openingBalance) || 0 }, party?.id)}>Save Party</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PartyTxDialog({ open, onClose, onSave }) {
  const [form, setForm] = useState({ type: 'payment', amount: '', date: todayISO(), mode: 'Cash', note: '' });
  useEffect(() => { if (open) setForm({ type: 'payment', amount: '', date: todayISO(), mode: 'Cash', note: '' }); }, [open]);
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Record Payment / Credit Entry</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1"><Label className="text-xs">Type</Label><NativeSelect value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full"><option value="payment">Payment Received (- Reduces Due)</option><option value="credit">Credit Given (+ Increases Due)</option></NativeSelect></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label className="text-xs">Amount (₹) *</Label><Input type="number" min="0.01" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="0" className="tabular-nums" /></div>
            <div className="space-y-1"><Label className="text-xs">Date</Label><Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
          </div>
          <div className="space-y-1"><Label className="text-xs">Mode</Label><NativeSelect value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })} className="w-full"><option>Cash</option><option>UPI / PhonePe / GPay</option><option>Bank / NEFT</option><option>Cheque</option></NativeSelect></div>
          <div className="space-y-1"><Label className="text-xs">Note</Label><Input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Optional reference" /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button className="vs-btn-primary" onClick={() => (Number(form.amount) || 0) > 0 && onSave({ ...form, amount: Number(form.amount) })}>Save Entry</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


function SupplierDialog({ open, supplier, onClose, onSave }) {
  const [form, setForm] = useState({ name: '', phone: '', gstin: '', moq: 5, leadTimeDays: 3, accuracyPct: 95, isBackup: false });
  useEffect(() => {
    if (open) setForm({
      name: supplier?.name || '', phone: supplier?.phone || '', gstin: supplier?.gstin || '',
      moq: supplier?.moq ?? 5, leadTimeDays: supplier?.leadTimeDays ?? 3,
      accuracyPct: supplier?.accuracyPct ?? 95, isBackup: Boolean(supplier?.isBackup)
    });
  }, [open, supplier]);
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{supplier ? 'Edit Supplier' : 'Add Supplier'}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1"><Label className="text-xs">Supplier Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Eastern Kitchenware Distributors" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label className="text-xs">Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div className="space-y-1"><Label className="text-xs">GSTIN</Label><Input value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} /></div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1"><Label className="text-xs">MOQ</Label><Input type="number" min="1" value={form.moq} onChange={(e) => setForm({ ...form, moq: e.target.value })} className="tabular-nums" /></div>
            <div className="space-y-1"><Label className="text-xs">Lead (Days)</Label><Input type="number" min="1" value={form.leadTimeDays} onChange={(e) => setForm({ ...form, leadTimeDays: e.target.value })} className="tabular-nums" /></div>
            <div className="space-y-1"><Label className="text-xs">On-Time %</Label><Input type="number" min="0" max="100" value={form.accuracyPct} onChange={(e) => setForm({ ...form, accuracyPct: e.target.value })} className="tabular-nums" /></div>
          </div>
          <label className="flex items-center gap-2 text-xs cursor-pointer"><input type="checkbox" checked={form.isBackup} onChange={(e) => setForm({ ...form, isBackup: e.target.checked })} /> Mark as Backup Vendor</label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button className="vs-btn-primary" onClick={() => form.name.trim() && onSave({ ...form, name: form.name.trim(), moq: Math.max(1, parseInt(form.moq, 10) || 1), leadTimeDays: Math.max(1, parseInt(form.leadTimeDays, 10) || 1), accuracyPct: Math.min(100, Math.max(0, parseInt(form.accuracyPct, 10) || 0)) }, supplier?.id)}>Save Supplier</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PurchaseOrderDialog({ open, draft, items, suppliers, locations, onClose, onSave }) {
  const [supplierId, setSupplierId] = useState('');
  const [targetLocId, setTargetLocId] = useState('');
  const [lines, setLines] = useState([]);
  const [addItemId, setAddItemId] = useState('');
  const [addQty, setAddQty] = useState('10');

  useEffect(() => {
    if (!open) return;
    setSupplierId(draft?.supplierId || suppliers[0]?.id || '');
    setTargetLocId(draft?.targetLocId || locations[0]?.id || '');
    setLines(draft?.lines ? draft.lines.map((l) => ({ ...l })) : []);
    setAddItemId(items[0]?.id || '');
    setAddQty('10');
  }, [open, draft, items, suppliers, locations]);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Create Purchase Order</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label className="text-xs">Supplier</Label><NativeSelect value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="w-full"><option value="">Direct / Walk-in Vendor</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</NativeSelect></div>
            <div className="space-y-1"><Label className="text-xs">Deliver To</Label><NativeSelect value={targetLocId} onChange={(e) => setTargetLocId(e.target.value)} className="w-full">{locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</NativeSelect></div>
          </div>
          <div className="flex gap-2">
            <NativeSelect value={addItemId} onChange={(e) => setAddItemId(e.target.value)} className="flex-1 text-xs">{items.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.sku})</option>)}</NativeSelect>
            <Input type="number" min="1" value={addQty} onChange={(e) => setAddQty(e.target.value)} className="w-20 h-9 tabular-nums text-xs" />
            <Button variant="outline" size="sm" className="h-9" onClick={() => {
              const it = items.find((i) => i.id === addItemId);
              if (!it) return;
              const q = Math.max(1, parseInt(addQty, 10) || 1);
              setLines((prev) => [...prev, { itemId: it.id, itemName: it.name, sku: it.sku, orderedQty: q, unitCost: Number(it.cost) || 0 }]);
            }}>Add</Button>
          </div>
          <div className="rounded-md border overflow-hidden">
            <Table>
              <TableHeader><TableRow><TableHead>Item</TableHead><TableHead className="text-right">Qty</TableHead><TableHead className="text-right">Unit Cost (₹)</TableHead><TableHead /></TableRow></TableHeader>
              <TableBody>
                {!lines.length ? <TableRow><TableCell colSpan={4} className="p-4 text-center text-xs vs-muted">Add at least one SKU to this PO.</TableCell></TableRow> : lines.map((l, idx) => (
                  <TableRow key={idx}>
                    <TableCell className="text-xs font-medium">{l.itemName}</TableCell>
                    <TableCell className="text-right"><Input type="number" min="1" value={l.orderedQty} onChange={(e) => setLines((p) => p.map((x, i) => i === idx ? { ...x, orderedQty: Math.max(1, parseInt(e.target.value, 10) || 1) } : x))} className="w-16 h-7 text-right tabular-nums text-xs ml-auto" /></TableCell>
                    <TableCell className="text-right"><Input type="number" min="0" value={l.unitCost} onChange={(e) => setLines((p) => p.map((x, i) => i === idx ? { ...x, unitCost: Math.max(0, Number(e.target.value) || 0) } : x))} className="w-20 h-7 text-right tabular-nums text-xs ml-auto" /></TableCell>
                    <TableCell className="text-right"><Button variant="ghost" size="icon" className="h-7 w-7 text-[#b91c1c]" onClick={() => setLines((p) => p.filter((_, i) => i !== idx))}><X className="w-3.5 h-3.5" /></Button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button className="vs-btn-primary" disabled={!lines.length} onClick={() => onSave({ supplierId, targetLocId, lines })}>Create PO</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ReceiveOrderDialog({ open, po, onClose, onConfirm }) {
  const [lines, setLines] = useState([]);
  const [invoiceNo, setInvoiceNo] = useState('');
  const [invoiceTotal, setInvoiceTotal] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open || !po) return;
    setLines((po.lines || []).map((l) => ({ ...l, receivedQty: l.orderedQty, damagedQty: 0 })));
    const exp = (po.lines || []).reduce((s, l) => s + (Number(l.orderedQty) || 0) * (Number(l.unitCost) || 0), 0);
    setInvoiceNo('');
    setInvoiceTotal(String(exp));
    setNotes('');
  }, [open, po]);

  const expectedTotal = lines.reduce((s, l) => s + (Number(l.orderedQty) || 0) * (Number(l.unitCost) || 0), 0);
  const invDiff = (Number(invoiceTotal) || 0) - expectedTotal;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Receiving &amp; Paperwork Check · {po?.poNo}</DialogTitle>
          <DialogDescription>Verify physical count, damaged units, and supplier invoice amount against PO.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1"><Label className="text-xs">Supplier Invoice #</Label><Input value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} placeholder="SUP-INV-204" /></div>
            <div className="space-y-1">
              <Label className="text-xs">Invoice Amount (₹) · Expected {formatINR(expectedTotal)}</Label>
              <Input type="number" value={invoiceTotal} onChange={(e) => setInvoiceTotal(e.target.value)} className="tabular-nums" />
              {Math.abs(invDiff) > 1 && <div className="text-[11px] font-semibold text-[#b91c1c]">Invoice mismatch: {invDiff > 0 ? `+${formatINR(invDiff)}` : formatINR(invDiff)}</div>}
            </div>
          </div>
          <div className="rounded-md border overflow-hidden">
            <Table>
              <TableHeader><TableRow><TableHead>Item</TableHead><TableHead className="text-right">Ordered</TableHead><TableHead className="text-right">Received</TableHead><TableHead className="text-right">Damaged</TableHead><TableHead className="text-right">Check</TableHead></TableRow></TableHeader>
              <TableBody>
                {lines.map((l, idx) => {
                  const short = (Number(l.orderedQty) || 0) - (Number(l.receivedQty) || 0);
                  const dmg = Number(l.damagedQty) || 0;
                  return (
                    <TableRow key={idx}>
                      <TableCell className="text-xs font-medium">{l.itemName}</TableCell>
                      <TableCell className="text-right tabular-nums text-xs">{l.orderedQty}</TableCell>
                      <TableCell className="text-right"><Input type="number" min="0" value={l.receivedQty} onChange={(e) => setLines((p) => p.map((x, i) => i === idx ? { ...x, receivedQty: Math.max(0, parseInt(e.target.value, 10) || 0) } : x))} className="w-16 h-7 text-right tabular-nums text-xs ml-auto" /></TableCell>
                      <TableCell className="text-right"><Input type="number" min="0" value={l.damagedQty} onChange={(e) => setLines((p) => p.map((x, i) => i === idx ? { ...x, damagedQty: Math.max(0, parseInt(e.target.value, 10) || 0) } : x))} className="w-16 h-7 text-right tabular-nums text-xs ml-auto" /></TableCell>
                      <TableCell className="text-right text-[11px]">
                        {short > 0 ? <span className="text-[#b91c1c] font-semibold">Short {short}</span> : dmg > 0 ? <span className="text-[#92400e] font-semibold">{dmg} Dmg</span> : <span className="text-[#166534] font-semibold">Match</span>}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          <div className="space-y-1"><Label className="text-xs">Receiving / Discrepancy Note</Label><Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional remarks on carton condition or shortages" /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button className="vs-btn-primary" onClick={() => po && onConfirm({ po, receivedLines: lines, invoiceNo, invoiceTotal: Number(invoiceTotal) || 0, notes })}>Confirm Receipt &amp; Update Stock</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function KitDialog({ open, items, onClose, onSave }) {
  const [name, setName] = useState('');
  const [finishedItemId, setFinishedItemId] = useState('');
  const [components, setComponents] = useState([]);
  const [compId, setCompId] = useState('');
  const [compQty, setCompQty] = useState('1');

  useEffect(() => {
    if (!open) return;
    setName('');
    setFinishedItemId(items[0]?.id || '');
    setComponents([]);
    setCompId(items[1]?.id || items[0]?.id || '');
    setCompQty('1');
  }, [open, items]);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Create Kit / Light Assembly (BOM)</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1"><Label className="text-xs">Kit / Bundle Name *</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Festive Kitchen Combo Pack" /></div>
          <div className="space-y-1"><Label className="text-xs">Finished Output SKU</Label><NativeSelect value={finishedItemId} onChange={(e) => setFinishedItemId(e.target.value)} className="w-full">{items.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.sku})</option>)}</NativeSelect></div>
          <div className="space-y-1">
            <Label className="text-xs">Add Components</Label>
            <div className="flex gap-2">
              <NativeSelect value={compId} onChange={(e) => setCompId(e.target.value)} className="flex-1 text-xs">{items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</NativeSelect>
              <Input type="number" min="1" value={compQty} onChange={(e) => setCompQty(e.target.value)} className="w-16 h-9 tabular-nums text-xs" />
              <Button variant="outline" size="sm" className="h-9" onClick={() => compId && setComponents((p) => [...p, { itemId: compId, qty: Math.max(1, parseInt(compQty, 10) || 1) }])}>Add</Button>
            </div>
          </div>
          {components.length > 0 && (
            <div className="rounded-md border p-2.5 space-y-1 text-xs">
              {components.map((c, idx) => {
                const it = items.find((i) => i.id === c.itemId);
                return (
                  <div key={idx} className="flex items-center justify-between">
                    <span>{it?.name || 'Item'} × <strong>{c.qty}</strong></span>
                    <button className="text-[#b91c1c]" onClick={() => setComponents((p) => p.filter((_, i) => i !== idx))}><X className="w-3.5 h-3.5" /></button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button className="vs-btn-primary" disabled={!name.trim() || !finishedItemId || !components.length} onClick={() => onSave({ name: name.trim(), finishedItemId, components })}>Save Kit</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
