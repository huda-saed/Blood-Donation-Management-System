// Simple English <-> Somali switch.
// The English text itself is the key. If a Somali word is missing, English is shown.
// NOTE: please ask a native Somali speaker to review these translations before final submission.
const SO = {
  // general
  'Blood Donation Management System': 'Nidaamka Maamulka Deeqda Dhiigga', 'Somaliland': 'Somaliland',
  'Home': 'Hore', 'Login': 'Gal', 'Log in': 'Gal', 'Register': 'Isdiiwaangeli', 'Logout': 'Ka bax', 'Dashboard': 'Dashboard',
  'Save': 'Kaydi', 'Cancel': 'Ka noqo', 'Close': 'Xir', 'Delete': 'Tirtir', 'Edit': 'Beddel', 'View': 'Fiiri', 'Search': 'Raadi',
  'Add': 'Ku dar', 'Submit': 'Gudbi', 'Confirm': 'Xaqiiji', 'Reschedule': 'Dib u ballami', 'Complete': 'Dhamaystir',
  'Loading...': 'Waa la soo rarayaa...', 'No records found.': 'Wax diiwaan ah lama helin.', 'Actions': 'Ficillo', 'All': 'Dhammaan',
  'Previous': 'Hore', 'Next': 'Xiga', 'Yes': 'Haa', 'No': 'Maya', 'Select': 'Dooro', 'Optional': 'Ikhtiyaari',
  // landing
  'Give blood. Save lives.': 'Deeq dhiig. Badbaadi nolosha.', 'A safe and simple way to connect blood donors and hospitals across Somaliland.': 'Habka ammaan ah oo fudud ee isku xira deeq-bixiyeyaasha dhiigga iyo cusbitaallada Somaliland.',
  'Become a donor': 'Noqo deeq-bixiye', 'Register your hospital': 'Diiwaangeli cusbitaalkaaga', 'How it works': 'Sida ay u shaqeyso',
  'Register as donor': 'U diiwaangeli deeq-bixiye', 'Hospitals request blood': 'Cusbitaallada ayaa dhiig codsada', 'Donors get notified': 'Deeq-bixiyeyaasha ayaa la ogeysiiyaa',
  'Privacy first': 'Qarsoodiga ayaa ugu horeeya', 'Your phone and address are never shown publicly.': 'Taleefankaaga iyo cinwaankaaga si guud looma muujiyo.',
  'Medical screening is always done by hospital staff.': 'Baaritaanka caafimaadka had iyo jeer waxaa sameeya shaqaalaha cusbitaalka.',
  // auth
  'Email': 'Iimaylka', 'Password': 'Erayga sirta ah', 'Full name': 'Magaca oo buuxa', 'Phone': 'Taleefan', 'Phone number': 'Lambarka taleefanka',
  'Confirm password': 'Xaqiiji erayga sirta ah', 'Gender': 'Jinsi', 'Male': 'Lab', 'Female': 'Dhedig', 'Age': 'Da\'da', 'Blood group': 'Nooca dhiigga',
  'Region': 'Gobol', 'City / District': 'Magaalo / Degmo', 'City': 'Magaalo', 'Donor': 'Deeq-bixiye', 'Hospital': 'Cusbitaal',
  'Hospital name': 'Magaca cusbitaalka', 'License number': 'Lambarka shatiga', 'Address': 'Cinwaan', 'Hospital phone': 'Taleefanka cusbitaalka', 'Hospital email': 'Iimaylka cusbitaalka',
  'Administrator name': 'Magaca maamulaha', 'Create account': 'Samee akoon', 'Already have an account?': 'Akoon ma leedahay?', 'No account yet?': 'Akoon ma haysatid?',
  'Welcome back': 'Ku soo dhawaaw', 'Sign in to your account': 'Gal akoonkaaga', 'Your session has expired. Please log in again.': 'Fadhigaagii wuu dhamaaday. Fadlan mar kale gal.',
  // nav
  'Overview': 'Guudmar', 'Hospitals': 'Cusbitaallo', 'Donors': 'Deeq-bixiyeyaal', 'Blood requests': 'Codsiyada dhiigga', 'Reports': 'Warbixinno',
  'Activity log': 'Diiwaanka dhaqdhaqaaqa', 'Notifications': 'Ogeysiisyo', 'My profile': 'Xogtayda', 'Donor search': 'Raadinta deeq-bixiyeyaasha',
  'Appointments': 'Ballamo', 'Donations': 'Deeqaha', 'Staff': 'Shaqaalaha', 'Hospital profile': 'Xogta cusbitaalka', 'Open requests': 'Codsiyada furan',
  // stats
  'Registered donors': 'Deeq-bixiyeyaasha diiwaangashan', 'Registered hospitals': 'Cusbitaallada diiwaangashan', 'Total requests': 'Wadarta codsiyada',
  'Approved requests': 'Codsiyada la ansixiyay', 'Pending requests': 'Codsiyada sugaya', 'Donors by blood group': 'Deeq-bixiyeyaasha sida nooca dhiigga',
  'Requests by blood group': 'Codsiyada sida nooca dhiigga', 'Monthly donations': 'Deeqaha bishii', 'Recent activity': 'Dhaqdhaqaaqii ugu dambeeyay',
  'Hospitals waiting for approval': 'Cusbitaallada ansixinta sugaya', 'Upcoming appointments': 'Ballamaha soo socda', 'Donations this month': 'Deeqaha bishan',
  'Waiting for your answer': 'Waxay sugayaan jawaabtaada', 'Total donations': 'Wadarta deeqaha', 'Units donated': 'Halbeegyada la bixiyay', 'Last donation': 'Deeqdii ugu dambaysay',
  'Unread notifications': 'Ogeysiisyo aan la akhrin', 'Recent requests': 'Codsiyadii u dambeeyay', 'Requests by status': 'Codsiyada sida xaaladda', 'Requests by urgency': 'Codsiyada sida degdegga',
  'Hospital statistics': 'Tirakoobka cusbitaallada', 'Donation history': 'Taariikhda deeqaha', 'Export': 'Dhoofi', 'Never': 'Weligii',
  // tables / fields
  'Status': 'Xaalad', 'Date': 'Taariikh', 'Time': 'Waqti', 'Date and time': 'Taariikh iyo waqti', 'Name': 'Magac', 'Units': 'Halbeegyo', 'Units needed': 'Halbeegyada loo baahan yahay',
  'Fulfilled': 'La buuxiyay', 'Urgency': 'Degdeg', 'Needed by': 'Loo baahan yahay', 'Description': 'Sharaxaad', 'Note': 'Xusuus', 'Notes': 'Xusuusyo', 'Type': 'Nooca',
  'Available': 'Diyaar', 'Not available': 'Diyaar ma aha', 'Availability': 'Diyaarnimo', 'Screening': 'Baaritaan', 'Registered': 'La diiwaangeliyay', 'Position': 'Jagada',
  'Action': 'Ficil', 'Details': 'Faahfaahin', 'Request': 'Codsi', 'Created': 'La sameeyay', 'User': 'Isticmaale', 'Role': 'Doorka',
  // statuses
  'Pending': 'Sugaya', 'Approved': 'La ansixiyay', 'In progress': 'Socda', 'Rejected': 'La diiday', 'Suspended': 'La hakiyay',
  'Scheduled': 'La qorsheeyay', 'Confirmed': 'La xaqiijiyay', 'Rescheduled': 'La dib u ballamay', 'Cancelled': 'La joojiyay', 'Completed': 'La dhammeeyay',
  'Cleared': 'La ogolaaday', 'Not screened': 'Lama baarin', 'Deferred': 'La dib u dhigay',
  'Low': 'Hoose', 'Medium': 'Dhexe', 'High': 'Sare', 'Critical': 'Aad u degdeg ah',
  // actions
  'Approve': 'Ansixi', 'Reject': 'Diid', 'Suspend': 'Hakiso', 'Activate': 'Hawlgeli', 'Deactivate': 'Dami', 'Start (in progress)': 'Bilow (socda)',
  'Mark fulfilled': 'Calaamadi la buuxiyay', 'New blood request': 'Codsi dhiig oo cusub', 'Invite donor': 'Casuun deeq-bixiye', 'Record donation': 'Diiwaangeli deeq',
  'New appointment': 'Ballan cusub', 'Book appointment': 'Ballan qabso', 'Mark all as read': 'Dhammaan calaamadi la akhriyay', 'Mark as read': 'Calaamadi la akhriyay',
  'Update profile': 'Cusboonaysii xogta', 'Change password': 'Beddel erayga sirta ah', 'Current password': 'Erayga sirta ah ee hadda', 'New password': 'Erayga sirta ah ee cusub',
  'Add staff': 'Ku dar shaqaale', 'Download PDF': 'Soo deji PDF', 'Download Excel': 'Soo deji Excel', 'Filter': 'Shaandhee',
  'I am available to donate': 'Waan diyaar u ahay inaan deeqo', 'Screening result': 'Natiijada baaritaanka', 'Reason / note': 'Sabab / xusuus',
  // messages
  'Saved successfully.': 'Si guul leh ayaa loo kaydiyay.', 'Done.': 'Waa la sameeyay.', 'Are you sure?': 'Ma hubtaa?',
  'Your hospital is waiting for approval by the Super Administrator. Some features are locked until then.': 'Cusbitaalkaaga waxaa sugaya ansixinta Maamulaha Sare. Qaar ka mid ah adeegyada waa xiran yihiin ilaa markaas.',
  'Only donors that hospital staff marked as "cleared" after medical screening are shown. Contact details are never shown.': 'Waxaa la muujiyaa oo kaliya deeq-bixiyeyaasha ay shaqaalaha cusbitaalku u calaamadeeyeen "la ogolaaday" ka dib baaritaan caafimaad. Faahfaahinta xiriirka lama muujiyo.',
  'Final medical screening is always done by hospital staff. This system never decides if you are medically eligible.': 'Baaritaanka caafimaadka ee ugu dambeeya had iyo jeer waxaa sameeya shaqaalaha cusbitaalka. Nidaamkani ma go\'aamiyo in aad caafimaad ahaan u qalanto.',
  'Language': 'Luqad', 'English': 'English', 'Somali': 'Soomaali',
};

const I18n = {
  lang: localStorage.getItem('bd_lang') || 'en',
  t(text) { return this.lang === 'so' ? (SO[text] || text) : text; },
  set(lang) {
    this.lang = lang;
    localStorage.setItem('bd_lang', lang);
    document.documentElement.lang = lang;
    this.apply();
    document.dispatchEvent(new CustomEvent('langchange'));
  },
  apply(root = document) {
    root.querySelectorAll('[data-i18n]').forEach((el) => {
      if (!el.dataset.en) el.dataset.en = el.textContent.trim();
      el.textContent = this.t(el.dataset.en);
    });
    root.querySelectorAll('[data-i18n-ph]').forEach((el) => {
      if (!el.dataset.enPh) el.dataset.enPh = el.getAttribute('placeholder') || '';
      el.setAttribute('placeholder', this.t(el.dataset.enPh));
    });
    document.querySelectorAll('[data-lang]').forEach((b) => b.classList.toggle('active', b.dataset.lang === this.lang));
  },
};
const t = (text) => I18n.t(text);
