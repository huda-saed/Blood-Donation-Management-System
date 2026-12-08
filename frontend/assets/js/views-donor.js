// Donor views
window.Views = window.Views || {};

Views.openRequests = async (el) => {
  await UI.dataView(el, {
    title: 'Open requests', endpoint: '/requests/open',
    note: 'Final medical screening is always done by hospital staff. This system never decides if you are medically eligible.',
    columns: [
      { label: 'Hospital', render: (r) => `<strong>${UI.esc(r.hospital_name)}</strong><div class="small text-muted">${UI.esc(r.city)}, ${UI.esc(r.region)}</div>` },
      { label: 'Blood group', render: (r) => UI.blood(r.blood_group) },
      { label: 'Units needed', render: (r) => r.units_needed - r.units_fulfilled > 0 ? r.units_needed - r.units_fulfilled : 0 },
      { label: 'Urgency', render: (r) => UI.badge(r.urgency) },
      { label: 'Needed by', render: (r) => UI.fmtDate(r.needed_by) },
      { label: 'Description', render: (r) => UI.esc(r.description || '') },
      { label: 'Actions', render: (r) => UI.btn('book', r.id, 'Book appointment', 'btn-primary', 'fa-calendar-plus') },
    ],
    onAction: async (act, row) => {
      const min = new Date(Date.now() + 3600e3); min.setMinutes(min.getMinutes() - min.getTimezoneOffset());
      UI.modal({ title: 'Book appointment', submitLabel: 'Submit',
        body: `<p class="fw-semibold">${UI.esc(row.hospital_name)}</p>` + UI.input('scheduled_at', 'Date and time', { type: 'datetime-local', required: true, attrs: `min="${min.toISOString().slice(0, 16)}"` }) + UI.textarea('note', 'Note', '', { max: 255 }),
        onSubmit: async (d) => { const r = await Api.post('/appointments', { ...d, hospital_id: row.hospital_id }); UI.toast(r.message); } });
    },
  });
};
