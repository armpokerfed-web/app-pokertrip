const translations = {
  en: { playersTab: 'Players', director: 'TOURNAMENT DIRECTOR', logout: 'Log out', start: 'Start', pause: 'Pause', previous: 'Previous', next: 'Next', minute: 'min', level: 'Level', loading: 'Connecting to tournament…', connected: 'Connected', unavailable: 'Connection unavailable', missing: 'Tournament row not found.', updateError: 'Update failed.' },
  ru: { playersTab: 'Игроки', director: 'ТУРНИРНЫЙ ДИРЕКТОР', logout: 'Выйти', start: 'Старт', pause: 'Пауза', previous: 'Назад', next: 'Далее', minute: 'мин', level: 'Уровень', loading: 'Подключение к турниру…', connected: 'Подключено', unavailable: 'Нет соединения', missing: 'Турнир не найден.', updateError: 'Не удалось сохранить.' },
  hy: { playersTab: 'Խաղացողներ', director: 'ՄՐՑԱՇԱՐԻ ՏՆՕՐԵՆ', logout: 'Դուրս գալ', start: 'Սկսել', pause: 'Դադար', previous: 'Նախորդ', next: 'Հաջորդ', minute: 'րոպե', level: 'Մակարդակ', loading: 'Միանում է մրցաշարին…', connected: 'Միացված է', unavailable: 'Կապը հասանելի չէ', missing: 'Մրցաշարը չի գտնվել։', updateError: 'Չհաջողվեց պահպանել։' }
};
Object.assign(translations.en, { rebuy: 'Rebuy +20,000', addon: 'Add-on +20,000', eliminate: 'Eliminated', finish: 'Finish Tournament', confirmFinish: 'Finish the tournament?', yes: 'Yes', no: 'No', newTournament: 'New Tournament', playerError: 'Unable to load or update players. Check director sign-in and tournament setup.', eliminated: 'Eliminated', winner: 'Winner', finishFirst: 'Eliminate players until one winner remains.' });
Object.assign(translations.ru, { rebuy: 'Ребай +20 000', addon: 'Аддон +20 000', eliminate: 'Вылетел', finish: 'Закончить турнир', confirmFinish: 'Закончить турнир?', yes: 'Да', no: 'Нет', newTournament: 'Новый турнир', playerError: 'Не удалось загрузить или обновить игроков. Проверьте вход директора и настройки турнира.', eliminated: 'Вылетел', winner: 'Победитель', finishFirst: 'Оставьте одного победителя.' });
Object.assign(translations.hy, { rebuy: 'Ռեբայ +20 000', addon: 'Ադոն +20 000', eliminate: 'Դուրս է մնացել', finish: 'Ավարտել մրցաշարը', confirmFinish: 'Ավարտե՞լ մրցաշարը', yes: 'Այո', no: 'Ոչ', newTournament: 'Նոր մրցաշար', playerError: 'Հնարավոր չէ բեռնել կամ թարմացնել խաղացողներին։ Ստուգեք տնօրենի մուտքը և մրցաշարի կարգավորումները։', eliminated: 'Դուրս է մնացել', winner: 'Հաղթող', finishFirst: 'Թողեք մեկ հաղթողի։' });
const $ = id => document.getElementById(id);
let language = localStorage.getItem('trip-td-language') || 'en';
if (!translations[language]) language = 'en';
let row = null;
let connection = 'loading';
let writing = false;
let lastTick = 0;
let revision = 0;
let tournamentPlayers = null;
let playerError = '';
let playerActionError = false;
let playerLoading = false;
let playerRevision = 0;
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
  if (row?.status === 'finished') {
    for (const id of ['start', 'pause', 'plus', 'minus', 'previous', 'next']) $(id).disabled = true;
  }
  $('start').disabled ||= row?.status === 'running';
  $('pause').disabled ||= row?.status !== 'running';
  renderPlayers();
}
function renderPlayers() {
  const list = $('players-list');
  list.replaceChildren();
  $('players-status').textContent = playerError ? (t(playerError) || playerError) : '';
  $('finish').hidden = row?.status === 'finished';
  $('new-tournament').hidden = row?.status !== 'finished';
  $('finish').disabled = writing || playerLoading || !tournamentPlayers;
  $('new-tournament').disabled = writing || playerLoading;
  if (!tournamentPlayers) return;
  const remaining = tournamentPlayers.filter(player => !player.is_eliminated).length;
  tournamentPlayers.forEach(player => {
    const item = document.createElement('div');
    item.className = 'player';
    const name = document.createElement('div');
    name.className = 'player-name';
    name.textContent = player.name;
    item.append(name);
    const meta = document.createElement('div');
    meta.className = 'player-meta';
    const chips = 20000 * (1 + (Number(player.rebuy_count) || 0) + (Number(player.addon_count) || 0));
    meta.textContent = `${chips.toLocaleString(language)} · ` + (player.is_eliminated ? `${t('eliminated')} · #${player.place}` : `Rebuy: ${player.rebuy_count || 0} · Add-on: ${player.addon_count || 0}`);
    item.append(meta);
    const actions = document.createElement('div');
    actions.className = 'player-actions';
    for (const [action, label] of [['rebuy', 'rebuy'], ['addon', 'addon'], ['eliminate', 'eliminate']]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = t(label);
      button.disabled = writing || playerLoading || row?.status === 'finished' || player.is_eliminated || (action === 'eliminate' && remaining <= 1);
      button.addEventListener('click', () => playerAction(action, player.id));
      actions.append(button);
    }
    item.append(actions);
    list.append(item);
  });
}
async function loadPlayers() {
  const currentRevision = playerRevision;
  try {
    const players = await TripShared.tournamentPlayers();
    if (currentRevision !== playerRevision) return;
    tournamentPlayers = players;
    if (!playerActionError) playerError = '';
  } catch (error) {
    if (currentRevision !== playerRevision) return;
    playerError = error.message || 'playerError';
    playerActionError = false;
  }
  renderPlayers();
}
async function playerAction(action, id = null) {
  if (writing || playerLoading || !row) return;
  writing = true;
  playerLoading = true;
  revision++;
  playerRevision++;
  render();
  try {
    if (action === 'new') {
      await TripShared.updatePlayers({ rebuy_count: 0, addon_count: 0, is_eliminated: false, place: null });
      await TripShared.write({ timer_seconds: 1200, level: 1, status: 'paused', is_break: false });
    } else if (action === 'finish') {
      const active = tournamentPlayers.filter(player => !player.is_eliminated);
      const awards = [100, 70, 50, 40, 30];
      for (const player of tournamentPlayers) {
        const place = player.is_eliminated ? player.place : active.indexOf(player) + 1;
        await TripShared.updatePlayers({ place, points: awards[place - 1] || 0 }, player.id);
      }
      await TripShared.write({ status: 'finished' });
    } else {
      const player = tournamentPlayers.find(player => player.id === id);
      if (!player || player.is_eliminated) throw new Error('Player is not playing');
      const remaining = tournamentPlayers.filter(player => !player.is_eliminated).length;
      if (action === 'eliminate' && remaining <= 1) throw new Error('The last player is the winner');
      const values = action === 'eliminate' ? { is_eliminated: true, place: remaining } :
        action === 'rebuy' ? { rebuy_count: (Number(player.rebuy_count) || 0) + 1 } :
          { addon_count: (Number(player.addon_count) || 0) + 1 };
      await TripShared.updatePlayers(values, id);
    }
    const [latest, players] = await Promise.all([TripShared.read(), TripShared.tournamentPlayers()]);
    if (!latest || row.status !== latest.status || row.timer_seconds !== latest.timer_seconds) lastTick = Date.now();
    row = latest;
    tournamentPlayers = players;
    playerError = '';
    playerActionError = false;
    $('finish-confirm').hidden = true;
  } catch (error) {
    playerError = error.message || 'playerError';
    playerActionError = true;
  } finally {
    writing = false;
    playerLoading = false;
    render();
  }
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
$('logout').addEventListener('click', () => { TripShared.signOut(); sessionStorage.removeItem('trip-td-unlocked'); location.assign('login.html'); });
$('finish').addEventListener('click', () => { $('finish-confirm').hidden = false; });
$('finish-no').addEventListener('click', () => { $('finish-confirm').hidden = true; });
$('finish-yes').addEventListener('click', () => playerAction('finish'));
$('new-tournament').addEventListener('click', () => playerAction('new'));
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
  loadPlayers();
}
async function refresh() {
  if (writing) return;
  loadPlayers();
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
