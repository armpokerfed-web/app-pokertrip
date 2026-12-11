const translations = {
  en: { playersTab: 'Players', director: 'TOURNAMENT DIRECTOR', logout: 'Log out', start: 'Start', pause: 'Pause', previous: 'Previous', next: 'Next', minute: 'min', level: 'Level', loading: 'Connecting to tournament…', connected: 'Connected', unavailable: 'Connection unavailable', missing: 'Tournament row not found.', updateError: 'Update failed.' },
  ru: { playersTab: 'Игроки', director: 'ТУРНИРНЫЙ ДИРЕКТОР', logout: 'Выйти', start: 'Старт', pause: 'Пауза', previous: 'Назад', next: 'Далее', minute: 'мин', level: 'Уровень', loading: 'Подключение к турниру…', connected: 'Подключено', unavailable: 'Нет соединения', missing: 'Турнир не найден.', updateError: 'Не удалось сохранить.' },
  hy: { playersTab: 'Խաղացողներ', director: 'ՄՐՑԱՇԱՐԻ ՏՆՕՐԵՆ', logout: 'Դուրս գալ', start: 'Սկսել', pause: 'Դադար', previous: 'Նախորդ', next: 'Հաջորդ', minute: 'րոպե', level: 'Մակարդակ', loading: 'Միանում է մրցաշարին…', connected: 'Միացված է', unavailable: 'Կապը հասանելի չէ', missing: 'Մրցաշարը չի գտնվել։', updateError: 'Չհաջողվեց պահպանել։' }
};
const $ = id => document.getElementById(id);
let language = localStorage.getItem('trip-td-language') || 'en';
if (!translations[language]) language = 'en';
let row = null;
let connection = 'loading';
let running = false;
let writing = false;
let lastTick = 0;
const t = key => translations[language][key];

function render() {
  document.documentElement.lang = language;
  document.querySelectorAll('[data-i18n]').forEach(element => { element.textContent = t(element.dataset.i18n); });
  document.querySelectorAll('[data-lang]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.lang === language)));
  $('connection').textContent = t(connection);
  $('stage-label').textContent = row && row.level != null ? `${t('level')} ${row.level}` : '';
  const seconds = row && Number.isFinite(row.timer_seconds) ? Math.max(0, Math.floor(row.timer_seconds)) : null;
  $('clock').textContent = seconds === null ? '--:--' : `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  for (const id of ['start', 'pause', 'plus', 'minus']) $(id).disabled = writing || seconds === null;
  for (const id of ['previous', 'next']) $(id).disabled = writing || !row || !Number.isFinite(row.level);
  $('start').disabled ||= running;
  $('pause').disabled ||= !running;
  $('columns').replaceChildren();
  if (row) Object.entries(row).forEach(([key, value]) => {
    const line = document.createElement('p');
    line.textContent = `${key}: ${typeof value === 'object' ? JSON.stringify(value) : String(value)}`;
    $('columns').append(line);
  });
}
async function update(values) {
  if (writing || !row) return false;
  writing = true;
  render();
  try {
    await TripShared.write(values);
    Object.assign(row, values);
    connection = 'connected';
    return true;
  } catch {
    running = false;
    connection = 'updateError';
    return false;
  } finally {
    writing = false;
    render();
  }
}
async function tick() {
  if (!running || writing) return;
  const elapsed = Math.floor((Date.now() - lastTick) / 1000);
  if (elapsed < 1) return;
  lastTick += elapsed * 1000;
  const seconds = Math.max(0, row.timer_seconds - elapsed);
  if (seconds === 0) running = false;
  await update({ timer_seconds: seconds });
}
document.querySelectorAll('[data-lang]').forEach(button => button.addEventListener('click', () => {
  language = button.dataset.lang;
  localStorage.setItem('trip-td-language', language);
  render();
}));
$('start').addEventListener('click', () => { running = true; lastTick = Date.now(); render(); });
$('pause').addEventListener('click', async () => { await tick(); running = false; render(); });
$('previous').addEventListener('click', () => update({ level: Math.max(1, row.level - 1) }));
$('next').addEventListener('click', () => update({ level: row.level + 1 }));
$('plus').addEventListener('click', () => update({ timer_seconds: row.timer_seconds + 60 }));
$('minus').addEventListener('click', () => update({ timer_seconds: Math.max(0, row.timer_seconds - 60) }));
$('logout').addEventListener('click', () => { sessionStorage.removeItem('trip-td-unlocked'); location.assign('login.html'); });
async function initialize() {
  if (sessionStorage.getItem('trip-td-unlocked') !== '1' || localStorage.getItem('trip-td-password') === null) {
    location.assign('login.html');
    return;
  }
  render();
  try {
    row = await TripShared.read();
    connection = row ? 'connected' : 'missing';
  } catch {
    connection = 'unavailable';
  }
  render();
}
initialize();
setInterval(tick, 1000);
