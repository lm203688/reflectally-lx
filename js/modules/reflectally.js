/* Reflectally business module: local-first three-question reflection journal.
   Flow: evening entry (3 questions + mood/energy 1-5) -> mood/energy trend line ->
   AI weekly review from your own entries (BYOK Gemini). Free = journal daily + 3 AI
   weekly reviews/month. Pro removes the AI limit and adds full-text search and CSV
   export. Reflectally is a self-reflection journal and planning aid, not a diagnosis
   and not a substitute for professional support. v1 does not include therapy,
   clinical assessment or medical advice, voice recording, multi-user journals,
   cloud sync, habit streak gamification, paid AI resale, or a mobile native app.
   Factory module contract: MODULE = { id, title, order, init(ctx), render(el) }. */
import { makeLimit } from './limit.js';

export const MODULE = {
  id: 'reflectally',
  title: 'Journal',
  order: 70,
  async init(ctx) {
    const api = makeReflectally(ctx.config, ctx);
    ctx.reflectally = api;
    return api;
  },
  render(el) { el.__api.render(el); }
};

export function makeReflectally(config, ctx) {
  const cfg = config || {};
  const MAX = cfg.maxEntries || 10000;
  const aiLimit = (ctx && ctx.limit) || makeLimit({ prefix: 'reflectally_ai_', max: 3 });
  const isPro = () => Boolean(ctx && ctx.pro && ctx.pro.isPro && ctx.pro.isPro());

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function nowIso() { return new Date().toISOString(); }
  function isoDay(d) { const x = d ? new Date(d) : new Date(); return x.toISOString().slice(0, 10); }
  function ts(v) { const n = Number(v); return isFinite(n) ? n : (Date.parse(String(v || '')) || 0); }
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }

  /* ---------- entries ---------- */

  async function listEntries() {
    const rows = await ctx.db.getAll('entries');
    return rows.sort((a, b) => ts(b.date) - ts(a.date) || ts(b.updatedAt) - ts(a.updatedAt));
  }

  async function addEntry(rec) {
    const date = String(rec.date || isoDay());
    const well = String(rec.well || '').trim();
    const hard = String(rec.hard || '').trim();
    const differently = String(rec.differently || '').trim();
    if (!date) return { ok: false, error: 'Enter a date.' };
    if (!well && !hard && !differently) return { ok: false, error: 'Answer at least one of the three questions.' };
    const count = (await listEntries()).length;
    if (count >= MAX) return { ok: false, error: 'Entry limit reached (' + MAX + ').' };
    const mood = clamp(Math.round(Number(rec.mood) || 0), 0, 5);
    const energy = clamp(Math.round(Number(rec.energy) || 0), 0, 5);
    const id = await ctx.db.add('entries', {
      date, well, hard, differently, mood, energy,
      createdAt: nowIso(), updatedAt: nowIso()
    });
    return { ok: true, id };
  }

  async function removeEntry(id) { await ctx.db.remove('entries', id); }

  async function entryByDate(date) {
    const rows = await listEntries();
    return rows.find((e) => e.date === date) || null;
  }

  /* Mood/energy trend: last N entries, oldest first. */
  async function trend(n) {
    const rows = await listEntries();
    return rows.slice(0, n || 30).reverse().map((e) => ({ date: e.date, mood: e.mood || 0, energy: e.energy || 0 }));
  }

  /* ---------- AI weekly review (BYOK) ---------- */

  async function recentText(days) {
    const since = isoDay(new Date(Date.now() - (days || 7) * 864e5));
    const rows = (await listEntries()).filter((e) => String(e.date || '') >= since);
    if (!rows.length) return 'No journal entries in the last ' + (days || 7) + ' days.';
    return rows.map((e) => e.date + ' mood=' + (e.mood || 0) + ' energy=' + (e.energy || 0) +
      (e.well ? ' | well: ' + e.well : '') + (e.hard ? ' | hard: ' + e.hard : '') +
      (e.differently ? ' | different: ' + e.differently : '')).join('\n');
  }

  async function generateReview(opts) {
    if (!isPro() && aiLimit.remaining() <= 0) {
      return { ok: false, error: 'AI weekly review limit reached for this month (up to ' + aiLimit.max + '). Pro removes the limit \u2014 coming soon.' };
    }
    const input = await recentText(7);
    const apiKey = (ctx && ctx.settings && ctx.settings.getKey && ctx.settings.getKey()) || '';
    const r = await ctx.gemini.extract(input, { mock: !!(opts && opts.mock), apiKey, provider: 'gemini' });
    if (!r.ok) return r;
    if (!isPro()) aiLimit.recordUsage();
    return { ok: true, data: r.data };
  }

  /* ---------- search (Pro) ---------- */

  async function search(q) {
    if (!isPro()) return { ok: false, error: 'Full-text search is a Pro feature \u2014 coming soon.' };
    const needle = String(q || '').trim().toLowerCase();
    if (!needle) return { ok: false, error: 'Enter a search term.' };
    const rows = await listEntries();
    const hits = rows.filter((e) => [e.well, e.hard, e.differently].some((t) => String(t || '').toLowerCase().includes(needle)));
    return { ok: true, hits };
  }

  /* ---------- CSV export (Pro) ---------- */

  async function csvExport() {
    if (!isPro()) return { ok: false, error: 'CSV export is a Pro feature \u2014 coming soon.' };
    const rows = await listEntries();
    if (!rows.length) return { ok: false, error: 'No journal entries to export yet.' };
    const head = 'date,mood,energy,well,hard,differently';
    const csv = [head].concat(rows.map((e) => [
      e.date, e.mood || 0, e.energy || 0, e.well || '', e.hard || '', e.differently || ''
    ].map((v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"').join(','))).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'reflectally-' + isoDay() + '.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return { ok: true, file: 'reflectally-' + isoDay() + '.csv', count: rows.length };
  }

  /* ---------- render ---------- */

  function svgLine(points, w, h, key) {
    if (!points.length) return '<p class="muted small">No entries yet.</p>';
    const pad = 8;
    const max = 5;
    const coords = points.map((p, i) => {
      const x = pad + (i * (w - pad * 2)) / Math.max(1, points.length - 1);
      const y = h - pad - ((Number(p[key]) || 0) / max) * (h - pad * 2);
      return x.toFixed(1) + ',' + y.toFixed(1);
    }).join(' ');
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="' + h + '"><polyline fill="none" stroke="var(--accent,#7c3aed)" stroke-width="2" points="' + coords + '"/>' +
      points.map((p, i) => {
        const x = pad + (i * (w - pad * 2)) / Math.max(1, points.length - 1);
        const y = h - pad - ((Number(p[key]) || 0) / max) * (h - pad * 2);
        return '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="2.5" fill="var(--accent,#7c3aed)"/>';
      }).join('') + '</svg>';
  }

  async function render(el) {
    const api = el.__api;
    const cfg = (el.__cfg && el.__cfg) || {};
    const pro = isPro();
    el.innerHTML =
      '<div class="panel">' +
        '<h2>Evening reflection</h2>' +
        '<p class="muted small">Three questions, about 10 minutes. Saved locally (IndexedDB).</p>' +
        '<div class="row">' +
          '<label><span>Date</span><input data-x="date" type="date" /></label>' +
          '<label><span>Mood (1-5)</span><input data-x="mood" type="number" min="0" max="5" value="3" /></label>' +
          '<label><span>Energy (1-5)</span><input data-x="energy" type="number" min="0" max="5" value="3" /></label>' +
        '</div>' +
        '<div class="row">' +
          '<label class="wide"><span>What went well?</span><textarea data-x="well" rows="2"></textarea></label>' +
          '<label class="wide"><span>What was hard?</span><textarea data-x="hard" rows="2"></textarea></label>' +
          '<label class="wide"><span>What will I do differently?</span><textarea data-x="different" rows="2"></textarea></label>' +
        '</div>' +
        '<div class="row"><button class="primary" data-x="add">Save entry</button></div>' +
        '<p class="muted small" data-x="status"></p>' +
      '</div>' +
      '<div class="panel">' +
        '<h2>Mood &amp; energy trend</h2>' +
        '<p class="muted small" data-x="trendlabel"></p>' +
        '<div data-x="chart"></div>' +
      '</div>' +
      '<div class="panel">' +
        '<h2>AI weekly review</h2>' +
        '<p class="muted small">Generated from your own entries with your own Gemini key. Informational, not medical advice.</p>' +
        '<div class="row"><button class="ghost" data-x="review">Generate review</button><button class="ghost" data-x="reviewmock">Demo review</button></div>' +
        '<div data-x="reviewout"></div>' +
      '</div>' +
      '<div class="panel">' +
        '<h2>Journal</h2>' +
        '<div data-x="list"></div>' +
      '</div>' +
      '<div class="panel">' +
        '<h2>Search (Pro)</h2>' +
        '<div class="row"><input data-x="q" placeholder="Search your journal" /><button class="ghost" data-x="search">Search</button></div>' +
        '<div data-x="searchout"></div>' +
      '</div>' +
      '<div class="panel">' +
        '<h2>Data</h2>' +
        '<div class="row"><button class="ghost" data-x="exp">Export CSV (Pro)</button></div>' +
        '<p class="muted small" data-x="dataStatus"></p>' +
      '</div>';

    const q = (x) => el.querySelector('[data-x="' + x + '"]');
    const show = (t) => { q('status').textContent = t || ''; };
    const showData = (t) => { q('dataStatus').textContent = t || ''; };
    if (!pro) show('Free: up to ' + aiLimit.max + ' AI weekly reviews/month.' + (!cfg.buyoutLink ? ' Pro is coming soon.' : ' Upgrade to Pro for no limit.'));

    async function renderTrend() {
      const t = await api.trend(30);
      q('trendlabel').textContent = 'Last ' + t.length + ' entries (1-5 scale).';
      q('chart').innerHTML = t.length
        ? '<p class="muted small">Mood</p>' + svgLine(t, 640, 120, 'mood') + '<p class="muted small">Energy</p>' + svgLine(t, 640, 120, 'energy')
        : '<p class="muted small">No entries yet.</p>';
    }

    async function renderList() {
      const rows = (await api.listEntries()).slice(0, 20);
      q('list').innerHTML = rows.length ? rows.map((e) =>
        '<div class="panel compact"><div class="row"><span><strong>' + esc(e.date) + '</strong> <span class="muted small">mood ' + (e.mood || 0) + ' \u00b7 energy ' + (e.energy || 0) + '</span></span>' +
          '<button class="ghost small" data-del="' + e.id + '">x</button></div>' +
          (e.well ? '<p class="muted small">Well: ' + esc(e.well) + '</p>' : '') +
          (e.hard ? '<p class="muted small">Hard: ' + esc(e.hard) + '</p>' : '') +
          (e.differently ? '<p class="muted small">Different: ' + esc(e.differently) + '</p>' : '') + '</div>'
      ).join('') : '<p class="muted small">No entries yet.</p>';
      el.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
        await api.removeEntry(Number(b.getAttribute('data-del')));
        await renderList(); await renderTrend();
      }));
    }

    function renderReview(data) {
      if (!data || !data.review) { q('reviewout').innerHTML = '<p class="muted small">No review returned.</p>'; return; }
      q('reviewout').innerHTML = '<div class="panel compact"><p>' + esc(data.review) + '</p>' +
        (data.patterns || []).map((p) => '<p class="muted small">\u2022 ' + esc(p) + '</p>').join('') +
        '<p class="muted small"><strong>Questions for the week</strong></p>' +
        (data.questions || []).map((x) => '<p class="muted small">\u2022 ' + esc(x) + '</p>').join('') + '</div>';
    }

    q('add').addEventListener('click', async () => {
      show('Saving\u2026');
      const r = await api.addEntry({
        date: q('date').value, well: q('well').value, hard: q('hard').value,
        differently: q('different').value, mood: q('mood').value, energy: q('energy').value
      });
      show(r.ok ? 'Saved.' : r.error);
      if (r.ok) { q('well').value = ''; q('hard').value = ''; q('different').value = ''; await renderList(); await renderTrend(); }
    });

    q('review').addEventListener('click', async () => {
      q('reviewout').innerHTML = '<p class="muted small">Generating\u2026</p>';
      const r = await api.generateReview({});
      if (r.ok) renderReview(r.data);
      else q('reviewout').innerHTML = '<p class="muted small">' + esc(r.error || 'Review failed.') + '</p>';
    });
    q('reviewmock').addEventListener('click', async () => {
      const r = await api.generateReview({ mock: true });
      if (r.ok) renderReview(r.data);
      else q('reviewout').innerHTML = '<p class="muted small">' + esc(r.error || 'Review failed.') + '</p>';
    });

    q('search').addEventListener('click', async () => {
      const r = await api.search(q('q').value);
      if (!r.ok) { q('searchout').innerHTML = '<p class="muted small">' + esc(r.error) + '</p>'; return; }
      q('searchout').innerHTML = r.hits.length ? r.hits.slice(0, 10).map((e) =>
        '<p class="muted small">' + esc(e.date) + ': ' + esc(e.well || e.hard || e.differently || '') + '</p>'
      ).join('') : '<p class="muted small">No matches.</p>';
    });

    q('exp').addEventListener('click', async () => {
      const r = await api.csvExport();
      showData(r.ok ? 'Exported ' + r.count + ' entries to ' + r.file + '.' : r.error);
    });

    await renderTrend();
    await renderList();
  }

  return {
    listEntries, addEntry, removeEntry, entryByDate, trend,
    recentText, generateReview, search, csvExport, render
  };
}
