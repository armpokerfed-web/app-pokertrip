const words = {
  en: { level: 'Level', unavailable: 'Connection unavailable', loading: 'Connecting to tournament…', missing: 'Tournament row not found.' },
  ru: { level: 'Уровень', unavailable: 'Нет соединения', loading: 'Подключение к турниру…', missing: 'Турнир не найден.' },
  hy: { level: 'Մակարդակ', unavailable: 'Կապը հասանելի չէ', loading: 'Միանում է մրցաշարին…', missing: 'Մրցաշարը չի գտնվել։' }
};
const language = new URLSearchParams(location.search).get('lang');
const lang = words[language] ? language : 'en';
const t = key => words[lang][key];
document.documentElement.lang = lang;
document.querySelector(`nav a[href="?lang=${lang}"]`).setAttribute('aria-current', 'page');
const $ = id => document.getElementById(id);
function render(row) {
  const seconds = row && Number.isFinite(row.timer_seconds) ? Math.max(0, Math.floor(row.timer_seconds)) : null;
  $('clock').textContent = seconds === null ? '--:--' : `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  $('stage').textContent = row && row.level != null ? `${t('level')} ${row.level}` : '';
  $('columns').replaceChildren();
  if (row) Object.entries(row).forEach(([key, value]) => {
    const item = document.createElement('div');
    const label = document.createElement('span');
    const content = document.createElement('strong');
    label.textContent = key;
    content.textContent = typeof value === 'object' ? JSON.stringify(value) : String(value);
    item.append(label, content);
    $('columns').append(item);
  });
}
let refreshing = false;
async function refresh() {
  if (refreshing) return;
  refreshing = true;
  try {
    const row = await TripShared.read();
    $('connection').textContent = row ? '' : t('missing');
    render(row);
  } catch {
    $('connection').textContent = t('unavailable');
  } finally {
    refreshing = false;
  }
}
$('connection').textContent = t('loading');
refresh();
setInterval(refresh, 3000);
