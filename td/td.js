const translations = {
  en: {
    playersTab: 'Players', soon: 'soon', director: 'TOURNAMENT DIRECTOR', localNote: 'Tournament data is saved only in this browser on this device.', logout: 'Log out',
    startingStack: 'Starting stack', levelLength: 'Level', breakLength: 'Break after 4 levels', minutes20: '20 min', minutes15: '15 min',
    start: 'Start', pause: 'Pause', previous: 'Previous', next: 'Next', minute: 'min', seating: 'SEATING', players: 'Players', playerName: 'Player name', addPlayer: 'Add player',
    seatingHelp: 'Players are seated and tables balanced automatically. At 9 players, everyone moves to the final table.', standings: 'STANDINGS', results: 'Places & points',
    pointsHelp: 'Enter points for each finished player according to your tournament rules.', reset: 'Reset tournament', level: 'Level', break: 'Break', blinds: 'Blinds',
    nextUp: 'Next', finished: 'Structure complete', table: 'Table', finalTable: 'Final table', empty: 'No players seated', seat: 'Seat', rebuy: 'Rebuy', addon: 'Add-on',
    eliminate: 'Eliminate', noResults: 'No finished players yet.', points: 'Points', confirmEliminate: 'Eliminate this player?', confirmReset: 'Reset the entire tournament? This cannot be undone.',
    registrationClosed: 'Registration closes after the first elimination.', full: 'Maximum 27 players.', winner: 'Winner',
    sharedNote: 'Tournament is shared with TV.', syncError: 'Sync failed. Changes remain on this device and will be retried.', loading: 'Connecting to the shared tournament…',
    registered: 'Registered players', deletePlayer: 'Delete', seatPlayer: 'Seat', confirmDelete: 'Delete this registration?', registrationError: 'Unable to load registrations.'
  },
  ru: {
    playersTab: 'Игроки', soon: 'скоро', director: 'ТУРНИРНЫЙ ДИРЕКТОР', localNote: 'Данные турнира сохраняются только в этом браузере на этом устройстве.', logout: 'Выйти',
    startingStack: 'Стартовый стек', levelLength: 'Уровень', breakLength: 'Перерыв после 4 уровней', minutes20: '20 мин', minutes15: '15 мин',
    start: 'Старт', pause: 'Пауза', previous: 'Назад', next: 'Далее', minute: 'мин', seating: 'РАССАДКА', players: 'Игроки', playerName: 'Имя игрока', addPlayer: 'Добавить',
    seatingHelp: 'Игроки рассаживаются, а столы балансируются автоматически. При 9 игроках все переходят за финальный стол.', standings: 'РЕЗУЛЬТАТЫ', results: 'Места и очки',
    pointsHelp: 'Введите очки каждого игрока согласно правилам вашего турнира.', reset: 'Сбросить турнир', level: 'Уровень', break: 'Перерыв', blinds: 'Блайнды',
    nextUp: 'Далее', finished: 'Структура завершена', table: 'Стол', finalTable: 'Финальный стол', empty: 'Нет игроков', seat: 'Место', rebuy: 'Ребай', addon: 'Аддон',
    eliminate: 'Выбыл', noResults: 'Пока нет результатов.', points: 'Очки', confirmEliminate: 'Игрок выбыл?', confirmReset: 'Сбросить весь турнир? Это действие нельзя отменить.',
    registrationClosed: 'Регистрация закрывается после первого выбывания.', full: 'Максимум 27 игроков.', winner: 'Победитель',
    sharedNote: 'Турнир синхронизирован с TV.', syncError: 'Ошибка синхронизации. Изменения сохранены на устройстве; повторная попытка.', loading: 'Подключение к турниру…',
    registered: 'Зарегистрированные игроки', deletePlayer: 'Удалить', seatPlayer: 'Посадить', confirmDelete: 'Удалить регистрацию?', registrationError: 'Не удалось загрузить регистрации.'
  },
  hy: {
    playersTab: 'Խաղացողներ', soon: 'շուտով', director: 'ՄՐՑԱՇԱՐԻ ՏՆՕՐԵՆ', localNote: 'Մրցաշարի տվյալները պահվում են միայն այս սարքի դիտարկչում։', logout: 'Դուրս գալ',
    startingStack: 'Սկզբնական ստեկ', levelLength: 'Մակարդակ', breakLength: 'Ընդմիջում՝ 4 մակարդակից հետո', minutes20: '20 րոպե', minutes15: '15 րոպե',
    start: 'Սկսել', pause: 'Դադար', previous: 'Նախորդ', next: 'Հաջորդ', minute: 'րոպե', seating: 'ՆՍՏԵՑՈՒՄ', players: 'Խաղացողներ', playerName: 'Խաղացողի անունը', addPlayer: 'Ավելացնել',
    seatingHelp: 'Խաղացողները նստեցվում են, իսկ սեղանները հավասարակշռվում են ավտոմատ։ 9 խաղացողի դեպքում բոլորը անցնում են եզրափակիչ սեղան։', standings: 'ԱՐԴՅՈՒՆՔՆԵՐ', results: 'Տեղեր և միավորներ',
    pointsHelp: 'Մուտքագրեք ավարտած խաղացողների միավորները՝ ըստ մրցաշարի կանոնների։', reset: 'Վերակայել մրցաշարը', level: 'Մակարդակ', break: 'Ընդմիջում', blinds: 'Բլայնդներ',
    nextUp: 'Հաջորդը', finished: 'Կառուցվածքն ավարտված է', table: 'Սեղան', finalTable: 'Եզրափակիչ սեղան', empty: 'Խաղացողներ չկան', seat: 'Տեղ', rebuy: 'Ռիբայ', addon: 'Ադդոն',
    eliminate: 'Դուրս է մնացել', noResults: 'Դեռ արդյունքներ չկան։', points: 'Միավորներ', confirmEliminate: 'Խաղացողը դո՞ւրս է մնացել։', confirmReset: 'Վերակայե՞լ ամբողջ մրցաշարը։ Գործողությունը հնարավոր չէ հետարկել։',
    registrationClosed: 'Գրանցումը փակվում է առաջին դուրս մնալուց հետո։', full: 'Առավելագույնը՝ 27 խաղացող։', winner: 'Հաղթող',
    sharedNote: 'Մրցաշարը համաժամացվում է TV-ի հետ։', syncError: 'Համաժամացումը ձախողվեց։ Փոփոխությունները պահված են սարքում, կրկին կփորձենք։', loading: 'Միանում է մրցաշարին…',
    registered: 'Գրանցված խաղացողներ', deletePlayer: 'Ջնջել', seatPlayer: 'Նստեցնել', confirmDelete: 'Ջնջե՞լ գրանցումը։', registrationError: 'Չհաջողվեց բեռնել գրանցումները։'
  }
};
const levels = [[100,200],[200,400],[300,600],[400,800],[500,1000],[600,1200],[800,1600],[1000,2000],[1500,3000],[2000,4000],[3000,6000],[4000,8000],[5000,10000],[6000,12000],[8000,16000],[10000,20000],[15000,30000],[20000,40000],[30000,60000],[40000,80000],[50000,100000],[60000,120000],[80000,160000],[100000,200000]];
const stages = [];
levels.forEach((blinds, index) => {
  stages.push({ level: index + 1, blinds, duration: 20 * 60 });
  if ((index + 1) % 4 === 0 && index < levels.length - 1) stages.push({ after: index + 1, duration: 15 * 60 });
});
const storageKey = 'trip-td-tournament-v1';
const $ = id => document.getElementById(id);
let language = localStorage.getItem('trip-td-language') || 'en';
if (!translations[language]) language = 'en';
const t = key => translations[language][key];
function freshState() { return { stage: 0, remaining: 1200, end: null, players: [] }; }
let state = freshState();
let registrations = [];
let pending = null;
const pendingKey = 'trip-td-pending-sync-v1';
let writing = false;
let syncStatus = 'loading';
function status(key) {
  syncStatus = key;
  document.querySelector('[data-i18n="localNote"]').textContent = t(key);
}
async function flush() {
  if (writing || !pending) return;
  writing = true;
  const snapshot = pending;
  try {
    await TripShared.write(JSON.parse(snapshot));
    if (pending === snapshot) { pending = null; localStorage.removeItem(pendingKey); }
    status('sharedNote');
  } catch {
    status('syncError');
  } finally {
    writing = false;
  }
  if (pending && pending !== snapshot) flush();
}
function save() {
  const snapshot = JSON.stringify(state);
  localStorage.setItem(storageKey, snapshot);
  if (TripShared.configured) { pending = snapshot; localStorage.setItem(pendingKey, snapshot); flush(); }
}
function activePlayers() { return state.players.filter(player => !player.place); }
function formatBlinds(blinds) { return blinds.map(number => number.toLocaleString('en-US')).join(' / '); }
function stageName(stage) { return stage.level ? `${t('level')} ${stage.level}` : `${t('break')} · ${t('level')} ${stage.after}`; }
function currentSeconds() { return state.end === null ? state.remaining : Math.max(0, Math.ceil((state.end - Date.now()) / 1000)); }
function advanceClock() {
  while (state.end !== null && state.end <= Date.now()) {
    if (state.stage === stages.length - 1) { state.remaining = 0; state.end = null; break; }
    state.stage++;
    state.end += stages[state.stage].duration * 1000;
  }
}
function renderClock() {
  advanceClock();
  const stage = stages[state.stage];
  const seconds = currentSeconds();
  $('clock').textContent = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  $('stage-label').textContent = stageName(stage);
  $('blinds').textContent = stage.blinds ? `${t('blinds')} ${formatBlinds(stage.blinds)}` : t('break');
  const next = stages[state.stage + 1];
  $('next-stage').textContent = next ? `${t('nextUp')}: ${stageName(next)}${next.blinds ? ` · ${formatBlinds(next.blinds)}` : ''}` : t('finished');
  $('start').disabled = state.end !== null || seconds === 0;
  $('pause').disabled = state.end === null;
  $('previous').disabled = state.stage === 0;
  $('next').disabled = !next;
}
function changeStage(index) {
  const running = state.end !== null;
  state.stage = index;
  state.remaining = stages[index].duration;
  state.end = running ? Date.now() + state.remaining * 1000 : null;
  save(); renderClock();
}
function balance() {
  const active = activePlayers();
  const tableCount = active.length <= 9 ? 1 : Math.ceil(active.length / 9);
  active.filter(player => player.table >= tableCount).forEach(player => { player.table = -1; player.seat = null; });
  function counts() { return Array.from({ length: tableCount }, (_, table) => active.filter(player => player.table === table).length); }
  active.filter(player => player.table === -1).forEach(player => {
    const sizes = counts();
    player.table = sizes.indexOf(Math.min(...sizes));
  });
  let sizes = counts();
  while (Math.max(...sizes) - Math.min(...sizes) > 1) {
    const from = sizes.indexOf(Math.max(...sizes));
    const to = sizes.indexOf(Math.min(...sizes));
    const player = active.find(player => player.table === from);
    player.table = to;
    player.seat = null;
    sizes = counts();
  }
  for (let table = 0; table < tableCount; table++) {
    const seated = active.filter(player => player.table === table);
    const occupied = new Set();
    seated.forEach(player => {
      if (Number.isInteger(player.seat) && player.seat >= 1 && player.seat <= 9 && !occupied.has(player.seat)) occupied.add(player.seat);
      else player.seat = null;
    });
    seated.filter(player => player.seat === null).forEach(player => {
      for (let seat = 1; seat <= 9; seat++) {
        if (!occupied.has(seat)) { player.seat = seat; occupied.add(seat); break; }
      }
    });
  }
}
function makeButton(label, action, className) {
  const button = document.createElement('button');
  button.type = 'button'; button.textContent = label;
  if (className) button.className = className;
  button.addEventListener('click', action);
  return button;
}
function renderPlayers() {
  const active = activePlayers();
  $('player-count').textContent = `${active.length} / 27`;
  const closed = state.players.some(player => player.place);
  $('player-name').disabled = closed || state.players.length >= 27;
  $('player-form').querySelector('button').disabled = closed || state.players.length >= 27;
  const tables = $('tables');
  tables.replaceChildren();
  const count = active.length <= 9 ? 1 : Math.ceil(active.length / 9);
  for (let table = 0; table < count; table++) {
    const container = document.createElement('div'); container.className = 'table';
    const heading = document.createElement('h3');
    const seated = active.filter(player => player.table === table).sort((a, b) => a.seat - b.seat);
    heading.textContent = active.length <= 9 && closed ? t('finalTable') : `${t('table')} ${table + 1}`;
    const counter = document.createElement('small'); counter.textContent = `${seated.length} / 9`; heading.append(counter); container.append(heading);
    if (!seated.length) { const empty = document.createElement('p'); empty.className = 'table-empty'; empty.textContent = t('empty'); container.append(empty); }
    seated.forEach(player => {
      const row = document.createElement('div'); row.className = 'player';
      const name = document.createElement('div'); name.className = 'player-name'; name.textContent = `${t('seat')} ${player.seat} · ${player.name}`;
      const meta = document.createElement('div'); meta.className = 'player-meta'; meta.textContent = `${t('rebuy')}: ${player.rebuys} · ${t('addon')}: ${player.addons}`;
      const actions = document.createElement('div'); actions.className = 'player-actions';
      actions.append(makeButton(t('rebuy'), () => { player.rebuys++; save(); renderPlayers(); }), makeButton(t('addon'), () => { player.addons++; save(); renderPlayers(); }));
      if (active.length > 1) actions.append(makeButton(t('eliminate'), () => {
        if (!confirm(`${t('confirmEliminate')} ${player.name}`)) return;
        player.place = active.length;
        if (active.length === 2) active.find(other => other !== player).place = 1;
        balance(); save(); renderPlayers(); renderResults();
      }, 'eliminate'));
      row.append(name, meta, actions); container.append(row);
    });
    tables.append(container);
  }
}
function renderResults() {
  const results = $('results'); results.replaceChildren();
  const finished = state.players.filter(player => player.place).sort((a, b) => a.place - b.place);
  if (!finished.length) { const empty = document.createElement('p'); empty.className = 'muted'; empty.textContent = t('noResults'); results.append(empty); return; }
  finished.forEach(player => {
    const row = document.createElement('div'); row.className = 'result';
    const place = document.createElement('span'); place.textContent = `#${player.place}`;
    const name = document.createElement('strong'); name.textContent = player.name;
    const label = document.createElement('label'); label.textContent = t('points');
    const input = document.createElement('input'); input.type = 'number'; input.min = '0'; input.max = '1000000'; input.step = '1'; input.value = player.points ?? ''; input.setAttribute('aria-label', `${t('points')} · ${player.name}`);
    input.addEventListener('change', () => { if (input.validity.valid) { player.points = input.value === '' ? null : Number(input.value); save(); } });
    label.append(input); row.append(place, name, label); results.append(row);
  });
}
function renderRegistrations() {
  const list = $('registrations');
  list.replaceChildren();
  registrations.forEach(player => {
    const row = document.createElement('div'); row.className = 'player';
    const info = document.createElement('div'); info.className = 'player-name';
    info.textContent = `${player.name} · ${player.phone}`;
    const actions = document.createElement('div'); actions.className = 'player-actions';
    const seat = makeButton(t('seatPlayer'), () => {
      if (state.players.length >= 27 || state.players.some(item => item.place || item.registrationId === player.id)) return;
      state.players.push({ registrationId: player.id, name: player.name, table: -1, seat: null, rebuys: 0, addons: 0, place: null, points: null });
      balance(); save(); renderPlayers(); renderRegistrations();
    });
    seat.disabled = state.players.length >= 27 || state.players.some(item => item.place || item.registrationId === player.id);
    actions.append(seat, makeButton(t('deletePlayer'), async () => {
      if (!confirm(`${t('confirmDelete')} ${player.name}`)) return;
      try { await TripShared.deletePlayer(player.id); await refreshRegistrations(); }
      catch { $('registration-status').textContent = t('registrationError'); }
    }, 'eliminate'));
    row.append(info, actions); list.append(row);
  });
}
async function refreshRegistrations() {
  try {
    registrations = await TripShared.players(true);
    $('registration-status').textContent = '';
    renderRegistrations();
  } catch { $('registration-status').textContent = t('registrationError'); }
}
function translate() {
  document.documentElement.lang = language;
  document.querySelectorAll('[data-i18n]').forEach(element => { element.textContent = t(element.dataset.i18n); });
  status(syncStatus);
  document.querySelectorAll('[data-placeholder]').forEach(element => { element.placeholder = t(element.dataset.placeholder); });
  document.querySelectorAll('[data-lang]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.lang === language)));
  renderClock(); renderPlayers(); renderResults(); renderRegistrations();
}
document.querySelectorAll('[data-lang]').forEach(button => button.addEventListener('click', () => { language = button.dataset.lang; localStorage.setItem('trip-td-language', language); translate(); }));
$('start').addEventListener('click', () => { if (state.end === null && state.remaining > 0) { state.end = Date.now() + state.remaining * 1000; save(); renderClock(); } });
$('pause').addEventListener('click', () => { advanceClock(); if (state.end !== null) { state.remaining = currentSeconds(); state.end = null; save(); renderClock(); } });
$('previous').addEventListener('click', () => { if (state.stage > 0) changeStage(state.stage - 1); });
$('next').addEventListener('click', () => { if (state.stage < stages.length - 1) changeStage(state.stage + 1); });
function adjust(seconds) {
  advanceClock();
  const remaining = Math.max(0, currentSeconds() + seconds);
  state.remaining = remaining;
  if (state.end !== null) state.end = Date.now() + remaining * 1000;
  save(); renderClock();
}
$('plus').addEventListener('click', () => adjust(60));
$('minus').addEventListener('click', () => adjust(-60));
$('player-form').addEventListener('submit', event => {
  event.preventDefault();
  const name = $('player-name').value.trim();
  if (!name || state.players.length >= 27 || state.players.some(player => player.place)) return;
  state.players.push({ name, table: -1, seat: null, rebuys: 0, addons: 0, place: null, points: null });
  balance(); save(); renderPlayers(); $('player-name').value = ''; $('player-name').focus();
});
$('reset').addEventListener('click', () => { if (confirm(t('confirmReset'))) { state = freshState(); save(); translate(); } });
$('logout').addEventListener('click', async () => {
  if (TripShared.configured) {
    if (pending) { status('syncError'); return; }
    TripShared.signOut();
    try { await fetch('logout', { method: 'POST' }); } catch {}
    location.assign('login.html');
    return;
  }
  try { const response = await fetch('/td/logout', { method: 'POST' }); if (response.ok) location.assign('/td/login.html'); }
  catch { alert('Unable to connect. Please try again.'); }
});
async function initialize() {
  $('dashboard').inert = true;
  if (!TripShared.configured) { status('syncError'); return; }
  if (TripShared.configured) {
    translate();
    try {
      await TripShared.token();
    } catch {
      location.assign('login.html');
      return;
    }
    try {
      const remote = await TripShared.read();
      if (!remote || !Array.isArray(remote.players) || !stages[remote.stage] || !Number.isFinite(remote.remaining) || (remote.end !== null && !Number.isFinite(remote.end))) throw new Error('Invalid tournament');
      const saved = localStorage.getItem(pendingKey);
      state = saved ? JSON.parse(saved) : remote;
      if (!Array.isArray(state.players) || !stages[state.stage] || !Number.isFinite(state.remaining)) throw new Error('Invalid local tournament');
      pending = saved;
      localStorage.setItem(storageKey, JSON.stringify(state));
      status('sharedNote');
      $('dashboard').inert = false;
      await refreshRegistrations();
      setInterval(refreshRegistrations, 3000);
      if (pending) flush();
    } catch {
      status('syncError');
      setTimeout(initialize, 3000);
      return;
    }
  }
  translate();
  setInterval(() => { const stage = state.stage; const running = state.end !== null; renderClock(); if (stage !== state.stage || running !== (state.end !== null)) save(); }, 1000);
  if (TripShared.configured) setInterval(flush, 3000);
}
initialize();
