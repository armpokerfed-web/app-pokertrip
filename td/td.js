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
let writing = false;
let lastTick = 0;
let revision = 0;
const t = key => translations[language][key];

function render() {
  document.documentElement.lang = language;
  document.querySelectorAll('[data-i18n]').forEach(element => { element.textContent = t(element.dataset.i18n); });
  document.querySelectorAll('[data-lang]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.lang === language)));
  $('connection').textContent = t(connection);
  $('stage-label').textContent = row?.is_break ? 'BREAK' : row && row.level != null ? `${t('level')} ${row.level}` : '';
  const seconds = renderClock();
  for (const id of ['start', 'pause', 'plus', 'minus']) $(id).disabled = writing || seconds === null;
  for (const id of ['previous', 'next']) $(id).disabled = writing || !row || !Number.isFinite(row.level);
  $('start').disabled ||= row?.status === 'running';
  $('pause').disabled ||= row?.status !== 'running';
}
function renderClock() {
  const seconds = row && Number.isFinite(row.timer_seconds) ? Math.max(0, Math.floor(row.timer_seconds)) : null;
  $('clock').textContent = seconds === null ? '--:--' : `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  return seconds;
}
async function update(values, clockOnly = false) {
  if (writing || !row) return false;
  writing = true;
  revision++;
  if (!clockOnly) render();
  try {
    await TripShared.write(values);
    Object.assign(row, values);
    connection = 'connected';
    return true;
  } catch {
    connection = 'updateError';
    return false;
  } finally {
    writing = false;
    if (clockOnly && connection === 'connected') renderClock();
    else render();
  }
}
async function tick() {
  if (!row || row.status !== 'running' || writing) return;
  const elapsed = Math.floor((Date.now() - lastTick) / 1000);
  if (elapsed < 1) return;
  lastTick += elapsed * 1000;
  const seconds = Math.max(0, row.timer_seconds - elapsed);
  let values = { timer_seconds: seconds };
  if (seconds === 0) {
    if (!Number.isFinite(row.level)) values = { timer_seconds: 0, status: 'paused' };
    else if (row.is_break) values = { level: row.level + 1, is_break: false, timer_seconds: 1200 };
    else if (row.level === 4) values = { is_break: true, timer_seconds: 900 };
    else values = { level: row.level + 1, timer_seconds: 1200 };
  }
  const saved = await update(values, seconds !== 0);
  if (!saved) lastTick -= elapsed * 1000;
}
document.querySelectorAll('[data-lang]').forEach(button => button.addEventListener('click', () => {
  language = button.dataset.lang;
  localStorage.setItem('trip-td-language', language);
  render();
}));
$('start').addEventListener('click', async () => {
  if (await update({ status: 'running' })) lastTick = Date.now();
});
$('pause').addEventListener('click', async () => {
  if (!row || writing || row.status !== 'running') return;
  const elapsed = Math.floor((Date.now() - lastTick) / 1000);
  await update({ status: 'paused', timer_seconds: Math.max(0, row.timer_seconds - elapsed) });
});
$('previous').addEventListener('click', () => update({ level: Math.max(1, row.level - 1), ...(row.is_break ? { is_break: false } : {}) }));
$('next').addEventListener('click', () => update({ level: row.level + 1, ...(row.is_break ? { is_break: false } : {}) }));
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
    lastTick = Date.now();
    connection = row ? 'connected' : 'missing';
  } catch {
    connection = 'unavailable';
  }
  render();
}
async function refresh() {
  if (writing) return;
  const currentRevision = revision;
  try {
    const latest = await TripShared.read();
    if (writing || revision !== currentRevision) return;
    if (!row || !latest || row.status !== latest.status || row.timer_seconds !== latest.timer_seconds) lastTick = Date.now();
    row = latest;
    connection = row ? 'connected' : 'missing';
    render();
  } catch {
    if (!writing && revision === currentRevision) {
      connection = 'unavailable';
      render();
    }
  }
}
initialize();
setInterval(tick, 1000);
setInterval(refresh, 3000);
