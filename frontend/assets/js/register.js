(async function () {
  if (Auth.token() && Auth.user()) { location.replace('dashboard.html'); return; }
  const msg = document.getElementById('msg');
  const forms = { donor: document.getElementById('donorForm'), hospital: document.getElementById('hospitalForm') };

  function showTab(kind) {
    Object.entries(forms).forEach(([k, f]) => f.classList.toggle('d-none', k !== kind));
    document.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === kind));
    msg.classList.add('d-none');
  }
  document.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
  showTab(location.hash === '#hospital' ? 'hospital' : 'donor');

  // fill blood groups, regions, cities
  const bg = forms.donor.querySelector('[name=blood_group]');
  BLOOD_GROUPS.forEach((g) => bg.insertAdjacentHTML('beforeend', `<option value="${g}">${g}</option>`));
  try {
    const regions = await Meta.regions();
    Object.values(forms).forEach((f) => {
      const r = f.querySelector('[data-region]'); const c = f.querySelector('[data-city]');
      r.innerHTML = '<option value=""></option>' + regions.map((x) => `<option value="${x.id}">${UI.esc(x.name)}</option>`).join('');
      r.addEventListener('change', () => {
        const reg = regions.find((x) => String(x.id) === r.value);
        c.innerHTML = '<option value=""></option>' + (reg ? reg.cities.map((x) => `<option value="${x.id}">${UI.esc(x.name)}</option>`).join('') : '');
      });
    });
  } catch (e) { msg.innerHTML = UI.alertHtml(e); msg.classList.remove('d-none'); }

  Object.values(forms).forEach((form) => form.addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.classList.add('d-none');
    const data = Object.fromEntries(new FormData(form));
    if (data.password !== data.confirm) { msg.textContent = 'Passwords do not match.'; msg.classList.remove('d-none'); return; }
    delete data.confirm;
    const btn = form.querySelector('button[type=submit]'); btn.disabled = true;
    try {
      const res = await Api.post(`/auth/register/${form.dataset.kind}`, data);
      Auth.save(res.data.token, res.data.user);
      location.href = 'dashboard.html';
    } catch (err) {
      msg.innerHTML = UI.alertHtml(err); msg.classList.remove('d-none'); window.scrollTo(0, 0);
    } finally { btn.disabled = false; }
  }));
})();
