// Views used by several roles + chart helpers. Each view is: async (element) => { ...draw into element... }
window.Views = window.Views || {};

const Charts = {
  list: [],
  clear() { this.list.forEach((c) => c.destroy()); this.list = []; },
  add(id, config) {
    const canvas = document.getElementById(id);
    if (!canvas || typeof Chart === 'undefined') return;
    this.list.push(new Chart(canvas, config));
  },
};
const PALETTE = ['#8B0000', '#c0392b', '#e57373', '#f5b7b1', '#6c757d', '#adb5bd', '#343a40', '#d4a017'];
const chartCard = (id, title, col = 'col-lg-6') => `<div class="${col}"><div class="card h-100"><div class="card-body"><h6 class="mb-3">${UI.esc(t(title))}</h6><div class="chart-box"><canvas id="${id}"></canvas></div></div></div></div>`;
const statCard = (icon, label, value) => `<div class="col-6 col-lg-3"><div class="card stat-card"><div class="card-body d-flex align-items-center gap-3"><div class="icon"><i class="fa-solid ${icon}"></i></div><div><div class="num">${UI.esc(value)}</div><div class="text-muted small">${UI.esc(t(label))}</div></div></div></div></div>`;
const barChart = (id, labels, data, label) => Charts.add(id, { type: 'bar', data: { labels, datasets: [{ label: t(label), data, backgroundColor: '#8B0000' }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } } });
const pieChart = (id, labels, data) => Charts.add(id, { type: 'doughnut', data: { labels, datasets: [{ data, backgroundColor: PALETTE }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right' } } } });
const BG_ORDER = (arr) => BLOOD_GROUPS.map((g) => ({ label: g, n: (arr.find((x) => x.label === g) || { n: 0 }).n }));

// ---------------- Overview (dashboard home) ----------------
Views.overview = async (el) => {
  el.innerHTML = UI.spinner();
  const d = (await Api.get('/dashboard')).data;
  const title = `<h4 class="mb-3">${UI.esc(t('Overview'))}</h4>`;

  if (d.role === 'super_admin') {
    const T = d.totals;
    el.innerHTML = `${title}<div class="row g-3 mb-3">
      ${statCard('fa-droplet', 'Registered donors', T.donors)}${statCard('fa-hospital', 'Registered hospitals', T.hospitals)}
      ${statCard('fa-file-medical', 'Total requests', T.requests)}${statCard('fa-circle-check', 'Approved requests', T.approved)}
      ${statCard('fa-hourglass-half', 'Pending requests', T.pending)}${statCard('fa-spinner', 'In progress', T.inProgress)}
      ${statCard('fa-heart-circle-check', 'Fulfilled', T.fulfilled)}${statCard('fa-building-circle-exclamation', 'Hospitals waiting for approval', T.pendingHospitals)}</div>
      <div class="row g-3 mb-3">${chartCard('c1', 'Donors by blood group')}${chartCard('c2', 'Requests by blood group')}${chartCard('c3', 'Monthly donations', 'col-12')}</div>
      <div class="card"><div class="card-body"><h6>${UI.esc(t('Recent activity'))}</h6>${UI.table(
        [{ label: 'Date', render: (r) => UI.fmtDateTime(r.created_at) }, { label: 'User', render: (r) => UI.esc(r.user_name || '-') }, { label: 'Action', render: (r) => UI.esc(r.action) }, { label: 'Details', render: (r) => UI.esc(r.details || '') }],
        d.recentActivity)}</div></div>`;
    const dg = BG_ORDER(d.donorsByBloodGroup); const rg = BG_ORDER(d.requestsByBloodGroup);
    pieChart('c1', dg.map((x) => x.label), dg.map((x) => x.n));
    barChart('c2', rg.map((x) => x.label), rg.map((x) => x.n), 'Requests');
    barChart('c3', d.monthlyDonations.map((m) => m.month), d.monthlyDonations.map((m) => m.donations), 'Donations');
    return;
  }

  if (d.role === 'donor') {
    const x = d.donor;
    el.innerHTML = `${title}<div class="row g-3 mb-3">
      ${statCard('fa-droplet', 'Blood group', x.blood_group)}${statCard('fa-hand-holding-heart', 'Total donations', d.donations.count)}
      ${statCard('fa-calendar-check', 'Last donation', x.last_donation_date ? x.last_donation_date.slice(0, 10) : t('Never'))}${statCard('fa-bell', 'Unread notifications', d.unread)}
      ${statCard('fa-file-medical', 'Open requests', d.openRequests)}</div>
      <div class="card mb-3"><div class="card-body"><div class="d-flex flex-wrap gap-3 align-items-center">
        <div>${UI.esc(t('Availability'))}: ${x.is_available ? `<span class="badge bg-success">${UI.esc(t('Available'))}</span>` : `<span class="badge bg-secondary">${UI.esc(t('Not available'))}</span>`}</div>
        <div>${UI.esc(t('Screening'))}: ${UI.badge(x.screening_status)}</div><div>${UI.esc(t('City'))}: ${UI.esc(x.city)}, ${UI.esc(x.region)}</div></div>
        <div class="text-muted small mt-2">${UI.esc(t('Final medical screening is always done by hospital staff. This system never decides if you are medically eligible.'))}</div></div></div>
      <div class="card"><div class="card-body"><h6>${UI.esc(t('Upcoming appointments'))}</h6>${UI.table(
        [{ label: 'Hospital', render: (r) => UI.esc(r.hospital_name) }, { label: 'Date and time', render: (r) => UI.fmtDateTime(r.scheduled_at) }, { label: 'Type', render: (r) => UI.badge(r.type) }, { label: 'Status', render: (r) => UI.badge(r.status) }],
        d.upcoming)}</div></div>`;
    return;
  }

  // hospital admin / staff
  const T = d.totals;
  el.innerHTML = `${title}
    ${d.hospitalStatus !== 'approved' ? `<div class="alert alert-warning">${UI.esc(t('Your hospital is waiting for approval by the Super Administrator. Some features are locked until then.'))}</div>` : ''}
    <div class="row g-3 mb-3">
      ${statCard('fa-file-medical', 'Total requests', T.requests)}${statCard('fa-hourglass-half', 'Pending requests', T.pending)}
      ${statCard('fa-circle-check', 'Approved requests', T.approved)}${statCard('fa-spinner', 'In progress', T.inProgress)}
      ${statCard('fa-calendar-check', 'Upcoming appointments', T.upcomingAppointments)}${statCard('fa-clock', 'Waiting for your answer', T.awaitingYourAnswer)}
      ${statCard('fa-hand-holding-droplet', 'Donations this month', T.donationsThisMonth)}${statCard('fa-heart-circle-check', 'Fulfilled', T.fulfilled)}</div>
    <div class="row g-3 mb-3">${chartCard('c1', 'Monthly donations')}${chartCard('c2', 'Requests by blood group')}</div>
    <div class="card"><div class="card-body"><h6>${UI.esc(t('Recent requests'))}</h6>${UI.table(
      [{ label: 'ID', render: (r) => '#' + r.id }, { label: 'Blood group', render: (r) => UI.blood(r.blood_group) }, { label: 'Units', render: (r) => r.units_needed }, { label: 'Urgency', render: (r) => UI.badge(r.urgency) }, { label: 'Status', render: (r) => UI.badge(r.status) }, { label: 'Created', render: (r) => UI.fmtDate(r.created_at) }],
      d.recentRequests)}</div></div>`;
  barChart('c1', d.monthlyDonations.map((m) => m.month), d.monthlyDonations.map((m) => m.donations), 'Donations');
  const rg = BG_ORDER(d.requestsByBloodGroup);
  barChart('c2', rg.map((x) => x.label), rg.map((x) => x.n), 'Requests');
};

// ---------------- Blood requests (Super Admin + hospital users) ----------------
function requestForm(r = {}) {
  return UI.select('blood_group', 'Blood group', UI.bloodOptions(), r.blood_group, { required: true })
    + UI.input('units_needed', 'Units needed', { type: 'number', value: r.units_needed || 1, required: true, attrs: 'min="1" max="50"' })
    + UI.select('urgency', 'Urgency', UI.statusOptions(['low', 'medium', 'high', 'critical']), r.urgency || 'medium', { required: true, empty: false })
    + UI.input('needed_by', 'Needed by', { type: 'date', value: r.needed_by ? r.needed_by.slice(0, 10) : '' })
    + UI.textarea('description', 'Description', r.description || '');
}

Views.requests = async (el) => {
  const me = Auth.user(); const isAdmin = me.role === 'super_admin';
  const filters = [
    { name: 'q', label: 'Search' },
    { name: 'status', label: 'Status', type: 'select', options: UI.statusOptions(['pending', 'approved', 'in_progress', 'fulfilled', 'rejected']) },
    { name: 'blood_group', label: 'Blood group', type: 'select', options: UI.bloodOptions() },
    { name: 'urgency', label: 'Urgency', type: 'select', options: UI.statusOptions(['low', 'medium', 'high', 'critical']) },
  ];
  const columns = [
    { label: 'ID', render: (r) => '#' + r.id },
    ...(isAdmin ? [{ label: 'Hospital', render: (r) => `${UI.esc(r.hospital_name)}<div class="small text-muted">${UI.esc(r.city)}</div>` }] : []),
    { label: 'Blood group', render: (r) => UI.blood(r.blood_group) },
    { label: 'Units', render: (r) => `${r.units_fulfilled}/${r.units_needed}` },
    { label: 'Urgency', render: (r) => UI.badge(r.urgency) },
    { label: 'Status', render: (r) => UI.badge(r.status) },
    { label: 'Needed by', render: (r) => UI.fmtDate(r.needed_by) },
    { label: 'Actions', render: (r) => {
      let b = UI.btn('view', r.id, 'View', 'btn-outline-secondary', 'fa-eye');
      if (isAdmin) {
        if (r.status === 'pending') b += UI.btn('approve', r.id, 'Approve', 'btn-success', 'fa-check') + UI.btn('reject', r.id, 'Reject', 'btn-outline-danger', 'fa-xmark');
        if (r.status === 'approved') b += UI.btn('in_progress', r.id, 'Start (in progress)', 'btn-info') + UI.btn('fulfilled', r.id, 'Mark fulfilled', 'btn-primary');
        if (r.status === 'in_progress') b += UI.btn('fulfilled', r.id, 'Mark fulfilled', 'btn-primary');
      } else {
        if (r.status === 'pending') b += UI.btn('edit', r.id, 'Edit', 'btn-outline-primary', 'fa-pen') + UI.btn('delete', r.id, 'Delete', 'btn-outline-danger', 'fa-trash');
        if (r.status === 'approved') b += UI.btn('in_progress', r.id, 'Start (in progress)', 'btn-info');
        if (r.status === 'in_progress') b += UI.btn('fulfilled', r.id, 'Mark fulfilled', 'btn-primary');
      }
      return b;
    } },
  ];
  const setStatus = async (row, status, reload, note) => {
    await Api.patch(`/requests/${row.id}/status`, { status, admin_note: note || undefined });
    UI.toast(t('Done.')); reload();
  };
  await UI.dataView(el, {
    title: 'Blood requests', endpoint: '/requests', filters, columns,
    buttons: isAdmin ? [] : [{ label: 'New blood request', onClick: (reload) => UI.modal({
      title: 'New blood request', body: requestForm(), submitLabel: 'Submit',
      onSubmit: async (d) => { await Api.post('/requests', d); UI.toast(t('Saved successfully.')); reload(); } }) }],
    onAction: async (act, row, reload) => {
      if (act === 'view') {
        return UI.modal({ title: `Request #${row.id}`, hideSubmit: true, body: `<dl class="row mb-0">
          <dt class="col-5">${UI.esc(t('Hospital'))}</dt><dd class="col-7">${UI.esc(row.hospital_name)} (${UI.esc(row.city)}, ${UI.esc(row.region)})</dd>
          <dt class="col-5">${UI.esc(t('Blood group'))}</dt><dd class="col-7">${UI.blood(row.blood_group)}</dd>
          <dt class="col-5">${UI.esc(t('Units'))}</dt><dd class="col-7">${row.units_fulfilled}/${row.units_needed}</dd>
          <dt class="col-5">${UI.esc(t('Urgency'))}</dt><dd class="col-7">${UI.badge(row.urgency)}</dd>
          <dt class="col-5">${UI.esc(t('Status'))}</dt><dd class="col-7">${UI.badge(row.status)}</dd>
          <dt class="col-5">${UI.esc(t('Needed by'))}</dt><dd class="col-7">${UI.fmtDate(row.needed_by)}</dd>
          <dt class="col-5">${UI.esc(t('Description'))}</dt><dd class="col-7">${UI.esc(row.description || '-')}</dd>
          ${row.admin_note ? `<dt class="col-5">${UI.esc(t('Note'))}</dt><dd class="col-7">${UI.esc(row.admin_note)}</dd>` : ''}
          <dt class="col-5">${UI.esc(t('Created'))}</dt><dd class="col-7">${UI.fmtDateTime(row.created_at)}</dd></dl>` });
      }
      if (act === 'approve') return setStatus(row, 'approved', reload);
      if (act === 'in_progress' || act === 'fulfilled') return setStatus(row, act, reload);
      if (act === 'reject') {
        return UI.modal({ title: 'Reject', submitLabel: 'Reject', body: UI.textarea('admin_note', 'Reason / note', '', { max: 255 }),
          onSubmit: async (d) => { await Api.patch(`/requests/${row.id}/status`, { status: 'rejected', admin_note: d.admin_note || undefined }); UI.toast(t('Done.')); reload(); } });
      }
      if (act === 'edit') {
        return UI.modal({ title: 'Edit', body: requestForm(row), onSubmit: async (d) => { await Api.put(`/requests/${row.id}`, d); UI.toast(t('Saved successfully.')); reload(); } });
      }
      if (act === 'delete') {
        if (!confirm(t('Are you sure?'))) return;
        await Api.del(`/requests/${row.id}`); UI.toast(t('Done.')); reload();
      }
    },
  });
};

// ---------------- Appointments ----------------
const dtLocalMin = () => { const d = new Date(Date.now() + 3600e3); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };

Views.appointments = async (el) => {
  const me = Auth.user(); const isDonor = me.role === 'donor'; const isAdmin = me.role === 'super_admin';
  const side = isDonor ? 'donor' : 'hospital';
  const columns = [
    { label: 'ID', render: (r) => '#' + r.id },
    { label: isDonor ? 'Hospital' : 'Donors', render: (r) => (isDonor ? UI.esc(r.hospital_name) : `${UI.esc(r.donor_name)} ${UI.blood(r.blood_group)}${isAdmin ? `<div class="small text-muted">${UI.esc(r.hospital_name)}</div>` : ''}`) },
    { label: 'Type', render: (r) => UI.badge(r.type) },
    { label: 'Date and time', render: (r) => UI.fmtDateTime(r.scheduled_at) },
    { label: 'Status', render: (r) => UI.badge(r.status) + (r.awaiting ? `<div class="small text-muted">${UI.esc(t('Waiting for your answer'))}${r.awaiting === side ? ' ✔' : ' ✖'}</div>` : '') },
    { label: 'Note', render: (r) => UI.esc(r.note || '') },
    { label: 'Actions', render: (r) => {
      if (isAdmin || !['scheduled', 'confirmed', 'rescheduled'].includes(r.status)) return '';
      let b = '';
      if (r.awaiting === side) b += UI.btn('confirm', r.id, 'Confirm', 'btn-success', 'fa-check');
      b += UI.btn('reschedule', r.id, 'Reschedule', 'btn-outline-primary', 'fa-calendar-days') + UI.btn('cancel', r.id, 'Cancel', 'btn-outline-danger', 'fa-ban');
      if (!isDonor && r.status === 'confirmed') b += UI.btn('complete', r.id, 'Complete', 'btn-primary', 'fa-flag-checkered');
      return b;
    } },
  ];
  const buttons = [];
  if (isDonor) {
    buttons.push({ label: 'Book appointment', icon: 'fa-calendar-plus', onClick: async (reload) => {
      const hospitals = (await Api.get('/hospitals/public')).data;
      UI.modal({ title: 'Book appointment', submitLabel: 'Submit',
        body: UI.select('hospital_id', 'Hospital', hospitals.map((h) => ({ v: h.id, l: `${h.name} - ${h.city}` })), '', { required: true })
          + UI.input('scheduled_at', 'Date and time', { type: 'datetime-local', required: true, attrs: `min="${dtLocalMin()}"` })
          + UI.textarea('note', 'Note', '', { max: 255 }),
        onSubmit: async (d) => { const r = await Api.post('/appointments', d); UI.toast(r.message); reload(); } });
    } });
  } else if (!isAdmin) {
    buttons.push({ label: 'New appointment', icon: 'fa-calendar-plus', onClick: async (reload) => {
      const [donors, reqs] = await Promise.all([Api.get('/donors/search?limit=100'), Api.get('/requests?limit=100')]);
      const open = reqs.data.filter((r) => ['approved', 'in_progress'].includes(r.status));
      UI.modal({ title: 'New appointment', submitLabel: 'Submit',
        body: UI.select('donor_id', 'Donors', donors.data.map((d) => ({ v: d.id, l: `${d.display_name} - ${d.blood_group} - ${d.city}` })), '', { required: true })
          + UI.select('request_id', 'Request', open.map((r) => ({ v: r.id, l: `#${r.id} ${r.blood_group}` })), '')
          + UI.input('scheduled_at', 'Date and time', { type: 'datetime-local', required: true, attrs: `min="${dtLocalMin()}"` })
          + UI.textarea('note', 'Note', '', { max: 255 }),
        onSubmit: async (d) => { const r = await Api.post('/appointments', d); UI.toast(r.message); reload(); } });
    } });
  }
  await UI.dataView(el, {
    title: 'Appointments', endpoint: '/appointments', columns, buttons,
    filters: [{ name: 'status', label: 'Status', type: 'select', options: UI.statusOptions(['scheduled', 'confirmed', 'rescheduled', 'cancelled', 'completed']) }],
    onAction: async (act, row, reload) => {
      const call = async (body) => { const r = await Api.patch(`/appointments/${row.id}`, body); UI.toast(r.message); reload(); };
      if (act === 'confirm') return call({ action: 'confirm' });
      if (act === 'cancel') { if (!confirm(t('Are you sure?'))) return; return call({ action: 'cancel' }); }
      if (act === 'reschedule') {
        return UI.modal({ title: 'Reschedule', body: UI.input('scheduled_at', 'Date and time', { type: 'datetime-local', required: true, attrs: `min="${dtLocalMin()}"` }),
          onSubmit: (d) => call({ action: 'reschedule', scheduled_at: d.scheduled_at }) });
      }
      if (act === 'complete') {
        const body = row.type === 'screening'
          ? `<div class="alert alert-info py-2">Record only the result of the real medical screening done by qualified staff. The system does not decide eligibility.</div>`
            + UI.select('screening_status', 'Screening result', UI.statusOptions(['cleared', 'deferred']), '', { required: true })
          : UI.input('units', 'Units', { type: 'number', value: 1, required: true, attrs: 'min="1" max="5"' }) + UI.textarea('notes', 'Notes', '', { max: 255 });
        return UI.modal({ title: 'Complete', submitLabel: 'Complete', body, onSubmit: (d) => call({ action: 'complete', ...d }) });
      }
    },
  });
};

// ---------------- Donation history ----------------
Views.donations = async (el) => {
  const me = Auth.user();
  await UI.dataView(el, {
    title: me.role === 'donor' ? 'Donation history' : 'Donations', endpoint: '/donations',
    columns: [
      { label: 'Date', render: (r) => UI.fmtDate(r.donation_date) },
      ...(me.role !== 'donor' ? [{ label: 'Donors', render: (r) => UI.esc(r.donor_name) }] : []),
      { label: 'Blood group', render: (r) => UI.blood(r.blood_group) },
      { label: 'Units', render: (r) => r.units },
      { label: 'Hospital', render: (r) => UI.esc(r.hospital_name) },
      { label: 'Notes', render: (r) => UI.esc(r.notes || '') },
    ],
  });
};

// ---------------- Notifications ----------------
Views.notifications = async (el) => {
  const state = { page: 1, unread: false };
  async function load() {
    const res = await Api.get(`/notifications?page=${state.page}&limit=15${state.unread ? '&unread=1' : ''}`);
    const p = res.pagination;
    el.innerHTML = `<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3"><h4 class="mb-0">${UI.esc(t('Notifications'))}</h4>
      <div><div class="form-check form-switch d-inline-block me-3"><input class="form-check-input" type="checkbox" id="onlyUnread" ${state.unread ? 'checked' : ''}><label class="form-check-label" for="onlyUnread">${UI.esc(t('Unread notifications'))}</label></div>
      <button class="btn btn-outline-primary btn-sm" id="readAll">${UI.esc(t('Mark all as read'))}</button></div></div>
      <div class="card"><div class="list-group list-group-flush">${res.data.length ? res.data.map((n) => `
        <div class="list-group-item notif-item ${n.is_read ? '' : 'unread'}"><div class="d-flex justify-content-between gap-2"><div>
          <strong>${UI.esc(n.title)}</strong><div>${UI.esc(n.message)}</div><small class="text-muted">${UI.fmtDateTime(n.created_at)}</small></div>
          <div class="text-nowrap">${n.is_read ? '' : `<button class="btn btn-sm btn-outline-secondary" data-read="${n.id}" title="${UI.esc(t('Mark as read'))}"><i class="fa-solid fa-check"></i></button>`}
          <button class="btn btn-sm btn-outline-danger" data-del="${n.id}" title="${UI.esc(t('Delete'))}"><i class="fa-solid fa-trash"></i></button></div></div></div>`).join('')
        : `<div class="text-center text-muted py-5">${UI.esc(t('No records found.'))}</div>`}</div></div>${UI.pager(p.page, p.limit, p.total)}`;
    if (window.refreshBell) window.refreshBell();
  }
  el.onclick = async (e) => {
    try {
      if (e.target.closest('#readAll')) { await Api.patch('/notifications/read-all'); return load(); }
      const r = e.target.closest('[data-read]'); if (r) { await Api.patch(`/notifications/${r.dataset.read}/read`); return load(); }
      const d = e.target.closest('[data-del]'); if (d) { await Api.del(`/notifications/${d.dataset.del}`); return load(); }
      const pg = e.target.closest('[data-page]'); if (pg) { state.page = Number(pg.dataset.page); return load(); }
    } catch (ex) { UI.error(ex); }
  };
  el.onchange = (e) => { if (e.target.id === 'onlyUnread') { state.unread = e.target.checked; state.page = 1; load(); } };
  el.innerHTML = UI.spinner();
  await load();
};

// ---------------- My profile ----------------
Views.profile = async (el) => {
  const me = Auth.user();
  el.innerHTML = UI.spinner();
  let accountHtml; let donor = null; let regions = [];
  if (me.role === 'donor') {
    [donor, regions] = await Promise.all([Api.get('/donors/me').then((r) => r.data), Meta.regions()]);
    accountHtml = `<form id="donorForm" novalidate><div class="row"><div class="col-md-6">${UI.input('full_name', 'Full name', { value: donor.full_name, required: true })}
      ${UI.input('phone', 'Phone number', { value: donor.phone, required: true })}
      <div class="mb-3"><label class="form-label">${UI.esc(t('Email'))}</label><input class="form-control" value="${UI.esc(donor.email)}" disabled></div>
      <div class="mb-3"><label class="form-label">${UI.esc(t('Blood group'))}</label><div>${UI.blood(donor.blood_group)}</div></div>
      <div class="mb-3"><label class="form-label">${UI.esc(t('Screening'))}</label><div>${UI.badge(donor.screening_status)}</div><div class="form-text">${UI.esc(t('Final medical screening is always done by hospital staff. This system never decides if you are medically eligible.'))}</div></div></div>
      <div class="col-md-6">${UI.select('gender', 'Gender', [{ v: 'male', l: t('Male') }, { v: 'female', l: t('Female') }], donor.gender, { required: true })}
      ${UI.input('age', 'Age', { type: 'number', value: donor.age, required: true, attrs: 'min="18" max="100"' })}${UI.regionCityHtml(regions, donor.region_id, donor.city_id)}
      <div class="form-check form-switch mb-3"><input class="form-check-input" type="checkbox" name="is_available" id="avail" ${donor.is_available ? 'checked' : ''}><label class="form-check-label" for="avail">${UI.esc(t('I am available to donate'))}</label></div></div></div>
      <button class="btn btn-primary" type="submit">${UI.esc(t('Update profile'))}</button></form>`;
  } else {
    accountHtml = `<form id="accForm" novalidate>${UI.input('full_name', 'Full name', { value: me.full_name, required: true })}${UI.input('phone', 'Phone number', { value: me.phone, required: true })}
      <div class="mb-3"><label class="form-label">${UI.esc(t('Email'))}</label><input class="form-control" value="${UI.esc(me.email)}" disabled></div>
      <button class="btn btn-primary" type="submit">${UI.esc(t('Update profile'))}</button></form>`;
  }
  el.innerHTML = `<h4 class="mb-3">${UI.esc(t('My profile'))}</h4><div class="row g-3"><div class="col-lg-8"><div class="card"><div class="card-body">${accountHtml}</div></div></div>
    <div class="col-lg-4"><div class="card"><div class="card-body"><h6>${UI.esc(t('Change password'))}</h6><form id="pwForm" novalidate>
      ${UI.input('current_password', 'Current password', { type: 'password', required: true, attrs: 'autocomplete="current-password"' })}
      ${UI.input('new_password', 'New password', { type: 'password', required: true, attrs: 'autocomplete="new-password"' })}
      <button class="btn btn-outline-primary" type="submit">${UI.esc(t('Change password'))}</button></form></div></div></div></div>`;
  if (donor) UI.bindRegionCity(el, regions);

  const submit = (form, fn) => form && form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type=submit]'); btn.disabled = true;
    try { await fn(Object.fromEntries(new FormData(form))); } catch (ex) { UI.toast(ex.errors ? ex.errors.map((x) => x.message).join(' ') : ex.message, 'danger'); } finally { btn.disabled = false; }
  });
  submit(el.querySelector('#donorForm'), async (d) => {
    d.is_available = !!d.is_available;
    await Api.put('/donors/me', d);
    const u = Auth.user(); u.full_name = d.full_name; u.phone = d.phone; Auth.save(Auth.token(), u);
    UI.toast(t('Saved successfully.'));
  });
  submit(el.querySelector('#accForm'), async (d) => {
    const r = await Api.put('/auth/profile', d); Auth.save(Auth.token(), r.data); UI.toast(t('Saved successfully.'));
  });
  submit(el.querySelector('#pwForm'), async (d) => { await Api.post('/auth/change-password', d); el.querySelector('#pwForm').reset(); UI.toast(t('Saved successfully.')); });
};

// ---------------- Reports + exports ----------------
Views.reports = async (el) => {
  const me = Auth.user(); const isAdmin = me.role === 'super_admin';
  el.innerHTML = UI.spinner();
  const d = (await Api.get('/reports/summary')).data;
  const reportsList = ['donations', 'requests', ...(isAdmin ? ['hospitals', 'donors'] : [])];
  el.innerHTML = `<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3"><h4 class="mb-0">${UI.esc(t('Reports'))}</h4>
    <div class="d-flex flex-wrap gap-2">${reportsList.map((r) => `<div class="btn-group btn-group-sm"><button class="btn btn-outline-primary" disabled>${UI.esc(UI.label(r))}</button>
      <button class="btn btn-primary" data-export="${r}" data-fmt="pdf"><i class="fa-solid fa-file-pdf"></i> PDF</button>
      <button class="btn btn-primary" data-export="${r}" data-fmt="xlsx"><i class="fa-solid fa-file-excel"></i> Excel</button></div>`).join('')}</div></div>
    <div class="row g-3 mb-3">${chartCard('r1', 'Monthly donations', 'col-12')}${chartCard('r2', 'Requests by status')}${chartCard('r3', 'Requests by urgency')}
      ${chartCard('r4', 'Requests by blood group')}${isAdmin ? chartCard('r5', 'Donors by blood group') : ''}</div>
    ${isAdmin ? `<div class="card mb-3"><div class="card-body"><h6>${UI.esc(t('Hospital statistics'))}</h6>${UI.table(
      [{ label: 'Hospital', render: (r) => UI.esc(r.name) }, { label: 'Status', render: (r) => UI.badge(r.status) }, { label: 'Total requests', render: (r) => r.requests }, { label: 'Fulfilled', render: (r) => r.fulfilled }, { label: 'Donations', render: (r) => r.donations }], d.hospitalStats)}</div></div>` : ''}
    <div class="card"><div class="card-body"><h6>${UI.esc(t('Donation history'))}</h6>${UI.table(
      [{ label: 'Date', render: (r) => UI.fmtDate(r.donation_date) }, { label: 'Donors', render: (r) => UI.esc(r.donor_name) }, { label: 'Blood group', render: (r) => UI.blood(r.blood_group) }, { label: 'Units', render: (r) => r.units }, { label: 'Hospital', render: (r) => UI.esc(r.hospital_name) }], d.donationHistory)}</div></div>`;
  barChart('r1', d.monthlyDonations.map((m) => m.month), d.monthlyDonations.map((m) => m.donations), 'Donations');
  pieChart('r2', d.requestsByStatus.map((x) => UI.label(x.label)), d.requestsByStatus.map((x) => x.n));
  pieChart('r3', d.requestsByUrgency.map((x) => UI.label(x.label)), d.requestsByUrgency.map((x) => x.n));
  const rg = BG_ORDER(d.requestsByBloodGroup); barChart('r4', rg.map((x) => x.label), rg.map((x) => x.n), 'Requests');
  if (isAdmin) { const dg = BG_ORDER(d.donorsByBloodGroup); barChart('r5', dg.map((x) => x.label), dg.map((x) => x.n), 'Donors'); }
  el.onclick = async (e) => {
    const b = e.target.closest('[data-export]'); if (!b) return;
    b.disabled = true;
    try { await Api.download(`/reports/export/${b.dataset.export}?format=${b.dataset.fmt}`, `${b.dataset.export}.${b.dataset.fmt}`); }
    catch (ex) { UI.error(ex); } finally { b.disabled = false; }
  };
};
