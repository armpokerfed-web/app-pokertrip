const words = {
  en: { level: 'Level', players: 'Players remaining', chips: 'Total chips', average: 'Average stack', unavailable: 'Connection unavailable', loading: 'Connecting to tournament…', missing: 'Tournament row not found.' },
  ru: { level: 'Уровень', players: 'Игроков играет', chips: 'Всего фишек', average: 'Средний стек', unavailable: 'Нет соединения', loading: 'Подключение к турниру…', missing: 'Турнир не найден.' },
  hy: { level: 'Մակարդակ', players: 'Խաղացողներ', chips: 'Ընդամենը ֆիշկա', average: 'Միջին ստեկ', unavailable: 'Կապը հասանելի չէ', loading: 'Միանում է մրցաշարին…', missing: 'Մրցաշարը չի գտնվել։' }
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
  $('stage').textContent = row?.is_break ? 'BREAK' : row && row.level != null ? `${t('level')} ${row.level}` : '';
  const blinds = { 1: '100 / 200', 2: '200 / 400', 3: '300 / 600', 4: '400 / 800' };
  $('blinds').textContent = row ? blinds[row.level] || '' : '';
  for (const [label, key] of [['players-label', 'players'], ['chips-label', 'chips'], ['average-label', 'average']]) $(label).textContent = t(key);
  for (const [id, key] of [['players-left', 'players_left'], ['total-chips', 'total_chips'], ['avg-stack', 'avg_stack']]) {
    $(id).textContent = Number.isFinite(row?.[key]) ? row[key].toLocaleString(lang) : '—';
  }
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
