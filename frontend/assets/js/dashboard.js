// Dashboard shell: sidebar, top bar, bell, and a tiny hash router (#/overview, #/requests, ...)
(function () {
  let me = Auth.requireLogin();
  if (!me) return;

  const NAV = {
    super_admin: [['overview', 'fa-gauge', 'Overview'], ['hospitals', 'fa-hospital', 'Hospitals'], ['donors', 'fa-droplet', 'Donors'], ['requests', 'fa-file-medical', 'Blood requests'], ['reports', 'fa-chart-column', 'Reports'], ['activity', 'fa-clock-rotate-left', 'Activity log'], ['notifications', 'fa-bell', 'Notifications'], ['profile', 'fa-user', 'My profile']],
    hospital_admin: [['overview', 'fa-gauge', 'Overview'], ['requests', 'fa-file-medical', 'Blood requests'], ['donorSearch', 'fa-magnifying-glass', 'Donor search'], ['appointments', 'fa-calendar-check', 'Appointments'], ['donations', 'fa-hand-holding-droplet', 'Donations'], ['staff', 'fa-users', 'Staff'], ['hospitalProfile', 'fa-hospital', 'Hospital profile'], ['reports', 'fa-chart-column', 'Reports'], ['notifications', 'fa-bell', 'Notifications'], ['profile', 'fa-user', 'My profile']],
    hospital_staff: [['overview', 'fa-gauge', 'Overview'], ['requests', 'fa-file-medical', 'Blood requests'], ['donorSearch', 'fa-magnifying-glass', 'Donor search'], ['appointments', 'fa-calendar-check', 'Appointments'], ['donations', 'fa-hand-holding-droplet', 'Donations'], ['reports', 'fa-chart-column', 'Reports'], ['notifications', 'fa-bell', 'Notifications'], ['profile', 'fa-user', 'My profile']],
    donor: [['overview', 'fa-gauge', 'Overview'], ['openRequests', 'fa-file-medical', 'Open requests'], ['appointments', 'fa-calendar-check', 'Appointments'], ['donations', 'fa-hand-holding-droplet', 'Donation history'], ['notifications', 'fa-bell', 'Notifications'], ['profile', 'fa-user', 'My profile']],
  };
  const ROLE_LABEL = { super_admin: 'Super Administrator', hospital_admin: 'Hospital Administrator', hospital_staff: 'Hospital Staff', donor: 'Donor' };
  const items = NAV[me.role];
  const view = document.getElementById('view');
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('backdrop');

  function drawChrome() {
    document.getElementById('nav').innerHTML = items.map(([key, icon, label]) =>
      `<li><a class="nav-link" href="#/${key}" data-key="${key}"><i class="fa-solid ${icon}"></i><span>${UI.esc(t(label))}</span></a></li>`).join('');
    document.getElementById('userName').textContent = me.full_name;
    document.getElementById('userRole').textContent = t(ROLE_LABEL[me.role]) + (me.hospital_name ? ' - ' + me.hospital_name : '');
    document.getElementById('logoutText').textContent = t('Logout');
    highlight();
  }
  const current = () => { const k = location.hash.replace('#/', ''); return items.some((i) => i[0] === k) ? k : 'overview'; };
  function highlight() {
    document.querySelectorAll('#nav .nav-link').forEach((a) => a.classList.toggle('active', a.dataset.key === current()));
    const item = items.find((i) => i[0] === current());
    document.getElementById('pageTitle').textContent = item ? t(item[2]) : '';
  }

  let token = 0; // ignore results of old views if the user clicked quickly
  async function render() {
    const key = current(); const mine = ++token;
    highlight(); closeSidebar(); Charts.clear();
    view.onclick = null; view.onchange = null; view.onsubmit = null;
    view.innerHTML = UI.spinner();
    try {
      await Views[key](view);
    } catch (e) {
      if (mine === token) view.innerHTML = `<div class="alert alert-danger">${UI.esc(e.message || 'Error')}</div>`;
    }
    I18n.apply(view);
  }

  window.refreshBell = async function () {
    try {
      const n = (await Api.get('/notifications/unread-count')).data.count;
      const b = document.getElementById('bellCount');
      b.textContent = n > 99 ? '99+' : n; b.classList.toggle('d-none', n === 0);
    } catch (e) { /* ignore */ }
  };

  const openSidebar = () => { sidebar.classList.add('open'); backdrop.classList.add('show'); };
  function closeSidebar() { sidebar.classList.remove('open'); backdrop.classList.remove('show'); }
  document.getElementById('menuBtn').addEventListener('click', openSidebar);
  backdrop.addEventListener('click', closeSidebar);
  document.getElementById('logoutBtn').addEventListener('click', () => Auth.logout());
  document.getElementById('bellBtn').addEventListener('click', () => { location.hash = '#/notifications'; });
  window.addEventListener('hashchange', render);
  document.addEventListener('langchange', () => { drawChrome(); render(); });

  (async function start() {
    drawChrome();
    try { // refresh user info (for example, hospital approval status)
      me = (await Api.get('/auth/me')).data; Auth.save(Auth.token(), me); drawChrome();
    } catch (e) { return; }
    render(); window.refreshBell(); setInterval(window.refreshBell, 60000);
  })();
})();
