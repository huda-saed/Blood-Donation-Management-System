const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const API_BASE = window.API_BASE || '/api';

class ApiError extends Error {
  constructor(message, status, errors) { super(message); this.status = status; this.errors = errors; }
}

const Auth = {
  user() { try { return JSON.parse(sessionStorage.getItem('bd_user')); } catch (e) { return null; } },
  token() { return sessionStorage.getItem('bd_token'); },
  save(token, user) { sessionStorage.setItem('bd_token', token); sessionStorage.setItem('bd_user', JSON.stringify(user)); },
  clear() { sessionStorage.removeItem('bd_token'); sessionStorage.removeItem('bd_user'); },
  requireLogin() {
    if (!this.token() || !this.user()) { location.href = 'login.html'; return null; }
    return this.user();
  },
  async logout() {
    try { await Api.post('/auth/logout'); } catch (e) { /* ignore */ }
    this.clear();
    location.href = 'login.html';
  },
};

const Api = {
  async request(method, path, body) {
    const headers = { 'Content-Type': 'application/json' };
    if (Auth.token()) headers.Authorization = 'Bearer ' + Auth.token();
    let res;
    try {
      res = await fetch(API_BASE + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
    } catch (e) {
      throw new ApiError('Cannot reach the server. Please check your connection.', 0);
    }
    let data = {};
    try { data = await res.json(); } catch (e) { /* no body */ }
    if (res.status === 401 && Auth.token() && !path.startsWith('/auth/login')) {
      Auth.clear();
      location.href = 'login.html?expired=1';
    }
    if (!res.ok || data.success === false) throw new ApiError(data.message || 'Request failed.', res.status, data.errors);
    return data;
  },
  get(p) { return this.request('GET', p); },
  post(p, b) { return this.request('POST', p, b || {}); },
  put(p, b) { return this.request('PUT', p, b || {}); },
  patch(p, b) { return this.request('PATCH', p, b || {}); },
  del(p) { return this.request('DELETE', p); },
  async download(path, filename) {
    const res = await fetch(API_BASE + path, { headers: { Authorization: 'Bearer ' + Auth.token() } });
    if (!res.ok) {
      let msg = 'Download failed.';
      try { msg = (await res.json()).message || msg; } catch (e) { /* ignore */ }
      throw new ApiError(msg, res.status);
    }
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  },
};

// Cached list of regions and cities
const Meta = {
  _regions: null,
  async regions() {
    if (!this._regions) this._regions = (await Api.get('/meta/regions')).data;
    return this._regions;
  },
};

const BADGE = {
  pending: 'warning text-dark', approved: 'success', in_progress: 'info text-dark', fulfilled: 'primary', rejected: 'danger', suspended: 'danger',
  scheduled: 'secondary', confirmed: 'success', rescheduled: 'warning text-dark', cancelled: 'danger', completed: 'dark',
  low: 'secondary', medium: 'info text-dark', high: 'warning text-dark', critical: 'danger',
  cleared: 'success', not_screened: 'secondary', deferred: 'warning text-dark',
};

const UI = {
  esc(v) {
    return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },
  label(key) { const s = String(key).replace(/_/g, ' '); return t(s.charAt(0).toUpperCase() + s.slice(1)); },
  badge(key) { return `<span class="badge bg-${BADGE[key] || 'secondary'}">${this.esc(this.label(key))}</span>`; },
  blood(g) { return `<span class="blood-badge">${this.esc(g)}</span>`; },
  fmtDate(s) { return s ? this.esc(String(s).slice(0, 10)) : '-'; },
  fmtDateTime(s) { return s ? this.esc(String(s).slice(0, 16).replace('T', ' ')) : '-'; },
  spinner() { return `<div class="text-center text-muted py-5"><div class="spinner-border text-danger" role="status"></div><div class="mt-2">${this.esc(t('Loading...'))}</div></div>`; },

  toast(message, type = 'success') {
    let box = document.getElementById('toastBox');
    if (!box) { box = document.createElement('div'); box.id = 'toastBox'; document.body.appendChild(box); }
    const el = document.createElement('div');
    el.className = `alert alert-${type} shadow mb-0`;
    el.textContent = message;
    box.appendChild(el);
    setTimeout(() => el.remove(), type === 'danger' ? 6000 : 3500);
  },
  error(err) { this.toast(err && err.message ? err.message : 'Something went wrong.', 'danger'); },

  alertHtml(err) {
    const list = err && err.errors ? '<ul class="mb-0 mt-1">' + err.errors.map((e) => `<li>${this.esc(e.message)}</li>`).join('') + '</ul>' : '';
    return `<div>${this.esc(err.message || 'Error')}</div>${list}`;
  },

  // ----- form field helpers (labels are translated when the form is built) -----
  input(name, label, o = {}) {
    return `<div class="mb-3"><label class="form-label">${this.esc(t(label))}${o.required ? ' *' : ''}</label>
      <input class="form-control" name="${name}" type="${o.type || 'text'}" value="${this.esc(o.value ?? '')}" ${o.required ? 'required' : ''} ${o.attrs || ''}></div>`;
  },
  select(name, label, options, selected, o = {}) {
    const opts = options.map((x) => `<option value="${this.esc(x.v)}" ${String(x.v) === String(selected ?? '') ? 'selected' : ''}>${this.esc(x.l)}</option>`).join('');
    return `<div class="mb-3"><label class="form-label">${this.esc(t(label))}${o.required ? ' *' : ''}</label>
      <select class="form-select" name="${name}" ${o.required ? 'required' : ''} ${o.attrs || ''}>${o.empty === false ? '' : `<option value="">${this.esc(t(o.empty || 'Select'))}</option>`}${opts}</select></div>`;
  },
  textarea(name, label, value = '', o = {}) {
    return `<div class="mb-3"><label class="form-label">${this.esc(t(label))}</label><textarea class="form-control" name="${name}" rows="3" maxlength="${o.max || 1000}">${this.esc(value)}</textarea></div>`;
  },
  bloodOptions() { return BLOOD_GROUPS.map((g) => ({ v: g, l: g })); },
  statusOptions(list) { return list.map((s) => ({ v: s, l: this.label(s) })); },

  // Region + dependent city dropdowns
  regionCityHtml(regions, regionVal, cityVal, required = true) {
    const rOpts = regions.map((r) => ({ v: r.id, l: r.name }));
    const region = regions.find((r) => String(r.id) === String(regionVal));
    const cOpts = region ? region.cities.map((c) => ({ v: c.id, l: c.name })) : [];
    return this.select('region_id', 'Region', rOpts, regionVal, { required, attrs: 'data-region' })
      + this.select('city_id', 'City / District', cOpts, cityVal, { required, attrs: 'data-city' });
  },
  bindRegionCity(root, regions) {
    const r = root.querySelector('[data-region]'); const c = root.querySelector('[data-city]');
    if (!r || !c) return;
    r.addEventListener('change', () => {
      const reg = regions.find((x) => String(x.id) === r.value);
      c.innerHTML = `<option value="">${this.esc(t('Select'))}</option>` + (reg ? reg.cities.map((x) => `<option value="${x.id}">${this.esc(x.name)}</option>`).join('') : '');
    });
  },

  btn(act, id, label, cls = 'btn-outline-primary', icon = '') {
    return `<button type="button" class="btn btn-sm ${cls} me-1 mb-1" data-act="${act}" data-id="${this.esc(id)}">${icon ? `<i class="fa-solid ${icon}"></i> ` : ''}${this.esc(t(label))}</button>`;
  },

  table(columns, rows) {
    if (!rows.length) return `<div class="text-center text-muted py-5">${this.esc(t('No records found.'))}</div>`;
    return `<div class="table-responsive"><table class="table table-hover align-middle mb-0"><thead><tr>${columns.map((c) => `<th>${this.esc(t(c.label))}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((r) => `<tr>${columns.map((c) => `<td>${c.render(r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  },

  pager(page, limit, total) {
    const pages = Math.max(Math.ceil(total / limit), 1);
    if (pages <= 1) return '';
    return `<nav class="d-flex justify-content-between align-items-center mt-3"><small class="text-muted">${total} ${this.esc(t('Total'))}</small>
      <div class="btn-group"><button class="btn btn-outline-secondary btn-sm" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>${this.esc(t('Previous'))}</button>
      <button class="btn btn-outline-secondary btn-sm disabled">${page} / ${pages}</button>
      <button class="btn btn-outline-secondary btn-sm" data-page="${page + 1}" ${page >= pages ? 'disabled' : ''}>${this.esc(t('Next'))}</button></div></nav>`;
  },

  // ----- modal (one shared Bootstrap modal) -----
  modal(o) {
    let el = document.getElementById('appModal');
    if (!el) {
      el = document.createElement('div');
      el.id = 'appModal'; el.className = 'modal fade'; el.tabIndex = -1;
      el.innerHTML = `<div class="modal-dialog modal-dialog-centered modal-dialog-scrollable"><form class="modal-content" novalidate>
        <div class="modal-header"><h5 class="modal-title"></h5><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>
        <div class="modal-body"><div class="alert alert-danger d-none" data-err></div><div data-body></div></div>
        <div class="modal-footer"><button type="button" class="btn btn-light" data-bs-dismiss="modal" data-cancel></button><button type="submit" class="btn btn-primary" data-submit></button></div>
        </form></div>`;
      document.body.appendChild(el);
    }
    const form = el.querySelector('form'); const err = el.querySelector('[data-err]'); const submit = el.querySelector('[data-submit]');
    el.querySelector('.modal-title').textContent = t(o.title);
    el.querySelector('[data-body]').innerHTML = o.body;
    el.querySelector('[data-cancel]').textContent = t(o.hideSubmit ? 'Close' : 'Cancel');
    submit.textContent = t(o.submitLabel || 'Save');
    submit.classList.toggle('d-none', !!o.hideSubmit);
    err.classList.add('d-none');
    el.querySelector('.modal-dialog').className = 'modal-dialog modal-dialog-centered modal-dialog-scrollable ' + (o.size || '');
    const instance = bootstrap.Modal.getOrCreateInstance(el);
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (!o.onSubmit) return;
      err.classList.add('d-none'); submit.disabled = true;
      try {
        await o.onSubmit(Object.fromEntries(new FormData(form)), form);
        instance.hide();
      } catch (ex) {
        err.innerHTML = this.alertHtml(ex); err.classList.remove('d-none');
      } finally { submit.disabled = false; }
    };
    instance.show();
    if (o.onShown) o.onShown(form);
    return instance;
  },

  // ----- generic searchable, paginated table view -----
  async dataView(el, cfg) {
    const state = { page: 1, params: {}, rows: [] };
    const filters = (cfg.filters || []).map((f) => (f.type === 'select'
      ? `<div class="col-6 col-md-auto"><select class="form-select" name="${f.name}"><option value="">${this.esc(t(f.label))}</option>${f.options.map((o) => `<option value="${this.esc(o.v)}">${this.esc(o.l)}</option>`).join('')}</select></div>`
      : `<div class="col-12 col-md"><input class="form-control" name="${f.name}" placeholder="${this.esc(t(f.label))}"></div>`)).join('');
    el.innerHTML = `<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3"><h4 class="mb-0">${this.esc(t(cfg.title))}</h4><div data-buttons></div></div>
      ${cfg.note ? `<div class="alert alert-info py-2">${this.esc(t(cfg.note))}</div>` : ''}
      ${filters ? `<form class="card card-body mb-3" data-filters><div class="row g-2">${filters}<div class="col-auto"><button class="btn btn-primary"><i class="fa-solid fa-magnifying-glass"></i> ${this.esc(t('Search'))}</button></div></div></form>` : ''}
      <div class="card"><div class="card-body p-0" data-table></div></div><div data-pager></div>`;
    const tableEl = el.querySelector('[data-table]'); const pagerEl = el.querySelector('[data-pager]');
    const load = async () => {
      tableEl.innerHTML = this.spinner();
      try {
        const qs = new URLSearchParams({ ...state.params, page: state.page, limit: cfg.limit || 15 });
        const res = await Api.get(`${cfg.endpoint}?${qs}`);
        state.rows = res.data;
        tableEl.innerHTML = this.table(cfg.columns, res.data);
        const p = res.pagination || { page: 1, limit: res.data.length || 1, total: res.data.length };
        pagerEl.innerHTML = this.pager(p.page, p.limit, p.total);
      } catch (e) { tableEl.innerHTML = `<div class="alert alert-danger m-3">${this.esc(e.message)}</div>`; }
    };
    const btnBox = el.querySelector('[data-buttons]');
    (cfg.buttons || []).forEach((b) => {
      const btn = document.createElement('button');
      btn.className = `btn ${b.cls || 'btn-primary'} ms-1`;
      btn.innerHTML = `<i class="fa-solid ${b.icon || 'fa-plus'}"></i> ${this.esc(t(b.label))}`;
      btn.onclick = () => b.onClick(load);
      btnBox.appendChild(btn);
    });
    const form = el.querySelector('[data-filters]');
    if (form) form.onsubmit = (e) => {
      e.preventDefault();
      state.params = Object.fromEntries([...new FormData(form)].filter(([, v]) => v !== ''));
      state.page = 1; load();
    };
    pagerEl.onclick = (e) => { const b = e.target.closest('[data-page]'); if (b) { state.page = Number(b.dataset.page); load(); } };
    tableEl.onclick = async (e) => {
      const b = e.target.closest('[data-act]');
      if (!b || !cfg.onAction) return;
      const row = state.rows.find((r) => String(r.id) === b.dataset.id);
      try { await cfg.onAction(b.dataset.act, row, load); } catch (ex) { this.error(ex); }
    };
    await load();
    return load;
  },
};

document.addEventListener('DOMContentLoaded', () => {
  document.documentElement.lang = I18n.lang;
  document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => {
    I18n.set(b.dataset.lang);
    if (Auth.token()) Api.patch('/auth/language', { lang: b.dataset.lang }).catch(() => {});
  }));
  I18n.apply();
});
