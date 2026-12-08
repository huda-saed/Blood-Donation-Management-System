// Hospital Administrator / Hospital Staff views
window.Views = window.Views || {};

Views.donorSearch = async (el) => {
  const regions = await Meta.regions();
  const cities = regions.flatMap((r) => r.cities.map((c) => ({ v: c.id, l: `${c.name} (${r.name})` })));
  await UI.dataView(el, {
    title: 'Donor search',
    note: 'Only donors that hospital staff marked as "cleared" after medical screening are shown. Contact details are never shown.',
    endpoint: '/donors/search',
    filters: [
      { name: 'blood_group', label: 'Blood group', type: 'select', options: UI.bloodOptions() },
      { name: 'region_id', label: 'Region', type: 'select', options: regions.map((r) => ({ v: r.id, l: r.name })) },
      { name: 'city_id', label: 'City', type: 'select', options: cities },
      { name: 'available', label: 'Available', type: 'select', options: [{ v: '0', l: t('All') }] },
    ],
    columns: [
      { label: 'Name', render: (r) => UI.esc(r.display_name) },
      { label: 'Blood group', render: (r) => UI.blood(r.blood_group) },
      { label: 'City', render: (r) => `${UI.esc(r.city)}, ${UI.esc(r.region)}` },
      { label: 'Available', render: (r) => (r.is_available ? t('Yes') : t('No')) },
      { label: 'Last donation', render: (r) => UI.fmtDate(r.last_donation_date) },
      { label: 'Actions', render: (r) => UI.btn('invite', r.id, 'Invite donor', 'btn-outline-primary', 'fa-paper-plane') + UI.btn('donation', r.id, 'Record donation', 'btn-primary', 'fa-droplet') },
    ],
    onAction: async (act, row, reload) => {
      if (act === 'invite') {
        const r = await Api.post(`/donors/${row.id}/invite`, {});
        return UI.toast(r.message);
      }
      const reqs = (await Api.get('/requests?limit=100')).data.filter((x) => ['approved', 'in_progress'].includes(x.status));
      const today = new Date().toISOString().slice(0, 10);
      UI.modal({ title: 'Record donation', submitLabel: 'Save',
        body: UI.input('donation_date', 'Date', { type: 'date', value: today, required: true, attrs: `max="${today}"` })
          + UI.input('units', 'Units', { type: 'number', value: 1, required: true, attrs: 'min="1" max="5"' })
          + UI.select('request_id', 'Request', reqs.map((x) => ({ v: x.id, l: `#${x.id} ${x.blood_group}` })), '')
          + UI.textarea('notes', 'Notes', '', { max: 255 }),
        onSubmit: async (d) => { d.donor_id = row.id; const r = await Api.post('/donations', d); UI.toast(r.message); reload(); } });
    },
  });
};

Views.staff = async (el) => {
  await UI.dataView(el, {
    title: 'Staff', endpoint: '/hospitals/me/staff',
    buttons: [{ label: 'Add staff', icon: 'fa-user-plus', onClick: (reload) => UI.modal({
      title: 'Add staff', body: UI.input('full_name', 'Full name', { required: true }) + UI.input('email', 'Email', { type: 'email', required: true })
        + UI.input('phone', 'Phone number', { required: true }) + UI.input('position', 'Position', { value: 'Staff' }) + UI.input('password', 'Password', { type: 'password', required: true, attrs: 'autocomplete="new-password"' }),
      onSubmit: async (d) => { await Api.post('/hospitals/me/staff', d); UI.toast(t('Saved successfully.')); reload(); } }) }],
    columns: [
      { label: 'Name', render: (r) => UI.esc(r.full_name) },
      { label: 'Email', render: (r) => UI.esc(r.email) },
      { label: 'Phone', render: (r) => UI.esc(r.phone) },
      { label: 'Position', render: (r) => UI.esc(r.position) },
      { label: 'Role', render: (r) => UI.esc(UI.label(r.role)) },
      { label: 'Status', render: (r) => (r.is_active ? `<span class="badge bg-success">${UI.esc(t('Yes'))}</span>` : `<span class="badge bg-secondary">${UI.esc(t('No'))}</span>`) },
      { label: 'Actions', render: (r) => (r.role !== 'hospital_staff' ? '' : r.is_active ? UI.btn('off', r.id, 'Deactivate', 'btn-outline-danger') : UI.btn('on', r.id, 'Activate', 'btn-success')) },
    ],
    onAction: async (act, row, reload) => {
      await Api.patch(`/hospitals/me/staff/${row.id}/active`, { is_active: act === 'on' });
      UI.toast(t('Done.')); reload();
    },
  });
};

Views.hospitalProfile = async (el) => {
  el.innerHTML = UI.spinner();
  const [h, regions] = await Promise.all([Api.get('/hospitals/me').then((r) => r.data), Meta.regions()]);
  el.innerHTML = `<h4 class="mb-3">${UI.esc(t('Hospital profile'))} ${UI.badge(h.status)}</h4><div class="card"><div class="card-body"><form id="hForm" novalidate><div class="row">
    <div class="col-md-6">${UI.input('name', 'Hospital name', { value: h.name, required: true })}
      <div class="mb-3"><label class="form-label">${UI.esc(t('License number'))}</label><input class="form-control" value="${UI.esc(h.license_number || '')}" disabled></div>
      ${UI.input('address', 'Address', { value: h.address, required: true })}</div>
    <div class="col-md-6">${UI.regionCityHtml(regions, h.region_id, h.city_id)}${UI.input('phone', 'Hospital phone', { value: h.phone, required: true })}
      ${UI.input('email', 'Hospital email', { type: 'email', value: h.email || '' })}</div></div>
    <button class="btn btn-primary" type="submit">${UI.esc(t('Save'))}</button></form></div></div>`;
  UI.bindRegionCity(el, regions);
  el.querySelector('#hForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type=submit]'); btn.disabled = true;
    try { await Api.put('/hospitals/me', Object.fromEntries(new FormData(e.target))); UI.toast(t('Saved successfully.')); }
    catch (ex) { UI.toast(ex.errors ? ex.errors.map((x) => x.message).join(' ') : ex.message, 'danger'); } finally { btn.disabled = false; }
  });
};
