(function () {
  if (Auth.token() && Auth.user()) { location.replace('dashboard.html'); return; }
  const msg = document.getElementById('msg');
  const show = (text, cls) => { msg.className = `alert alert-${cls}`; msg.innerHTML = text; };
  if (new URLSearchParams(location.search).get('expired')) show(UI.esc(t('Your session has expired. Please log in again.')), 'warning');

  document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('loginBtn');
    const data = Object.fromEntries(new FormData(e.target));
    btn.disabled = true;
    try {
      const res = await Api.post('/auth/login', data);
      Auth.save(res.data.token, res.data.user);
      if (res.data.user.preferred_lang && !localStorage.getItem('bd_lang')) I18n.set(res.data.user.preferred_lang);
      location.href = 'dashboard.html';
    } catch (err) {
      show(UI.alertHtml(err), 'danger');
    } finally { btn.disabled = false; }
  });
})();
