// Super Administrator views
window.Views = window.Views || {};

Views.hospitals = async (el) => {
  const regions = await Meta.regions();
  await UI.dataView(el, {
    title: 'Hospitals', endpoint: '/hospitals',
    filters: [
      { name: 'q', label: 'Search' },
      { name: 'status', label: 'Status', type: 'select', options: UI.statusOptions(['pending', 'approved', 'suspended']) },
      { name: 'region_id', label: 'Region', type: 'select', options: regions.map((r) => ({ v: r.id, l: r.name })) },
    ],
    columns: [
      { label: 'Hospital', render: (r) => `<strong>${UI.esc(r.name)}</strong><div class="small text-muted">${UI.esc(r.license_number || '')}</div>` },
      { label: 'City', render: (r) => `${UI.esc(r.city)}, ${UI.esc(r.region)}` },
      { label: 'Phone', render: (r) => UI.esc(r.phone) },
      { label: 'Request', render: (r) => r.requests_count },
      { label: 'Status', render: (r) => UI.badge(r.status) },
      { label: 'Registered', render: (r) => UI.fmtDate(r.created_at) },
      { label: 'Actions', render: (r) => (r.status !== 'approved' ? UI.btn('approved', r.id, r.status === 'pending' ? 'Approve' : 'Activate', 'btn-success', 'fa-check') : '')
        + (r.status !== 'suspended' ? UI.btn('suspended', r.id, r.status === 'pending' ? 'Reject' : 'Suspend', 'btn-outline-danger', 'fa-ban') : '') },
    ],
    onAction: async (act, row, reload) => {
      if (!confirm(t('Are you sure?'))) return;
      await Api.patch(`/hospitals/${row.id}/status`, { status: act });
      UI.toast(t('Done.')); reload();
    },
  });
};

Views.donors = async (el) => {
  const regions = await Meta.regions();
  await UI.dataView(el, {
    title: 'Donors', endpoint: '/donors',
    filters: [
      { name: 'q', label: 'Search' },
      { name: 'blood_group', label: 'Blood group', type: 'select', options: UI.bloodOptions() },
      { name: 'region_id', label: 'Region', type: 'select', options: regions.map((r) => ({ v: r.id, l: r.name })) },
      { name: 'available', label: 'Availability', type: 'select', options: [{ v: '1', l: t('Available') }, { v: '0', l: t('Not available') }] },
    ],
    columns: [
      { label: 'Name', render: (r) => `<strong>${UI.esc(r.full_name)}</strong><div class="small text-muted">${UI.esc(r.email)}<br>${UI.esc(r.phone)}</div>` },
      { label: 'Blood group', render: (r) => UI.blood(r.blood_group) },
      { label: 'City', render: (r) => `${UI.esc(r.city)}, ${UI.esc(r.region)}` },
      { label: 'Available', render: (r) => (r.is_available ? t('Yes') : t('No')) },
      { label: 'Screening', render: (r) => UI.badge(r.screening_status) },
      { label: 'Last donation', render: (r) => UI.fmtDate(r.last_donation_date) },
      { label: 'Status', render: (r) => (r.is_active ? `<span class="badge bg-success">${UI.esc(t('Activate'))}</span>` : `<span class="badge bg-secondary">${UI.esc(t('Deactivate'))}</span>`) },
      { label: 'Actions', render: (r) => (r.is_active ? UI.btn('off', r.id, 'Deactivate', 'btn-outline-danger') : UI.btn('on', r.id, 'Activate', 'btn-success')) },
    ],
    onAction: async (act, row, reload) => {
      if (!confirm(t('Are you sure?'))) return;
      await Api.patch(`/donors/${row.id}/active`, { is_active: act === 'on' });
      UI.toast(t('Done.')); reload();
    },
  });
};

Views.activity = async (el) => {
  await UI.dataView(el, {
    title: 'Activity log', endpoint: '/activity', limit: 20,
    filters: [{ name: 'action', label: 'Action' }],
    columns: [
      { label: 'Date', render: (r) => UI.fmtDateTime(r.created_at) },
      { label: 'User', render: (r) => UI.esc(r.user_name || '-') + (r.role ? `<div class="small text-muted">${UI.esc(r.role)}</div>` : '') },
      { label: 'Action', render: (r) => UI.esc(r.action) },
      { label: 'Details', render: (r) => UI.esc([r.entity_type, r.entity_id, r.details].filter(Boolean).join(' ')) },
      { label: 'IP', render: (r) => UI.esc(r.ip_address || '') },
    ],
  });
};
