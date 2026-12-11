const words = {
  en: { level: 'Level', players: 'Players remaining', chips: 'Total chips', average: 'Average stack', points: 'points', unavailable: 'Connection unavailable', loading: 'Connecting to tournament…', missing: 'Tournament row not found.' },
  ru: { level: 'Уровень', players: 'Игроков играет', chips: 'Всего фишек', average: 'Средний стек', points: 'очков', unavailable: 'Нет соединения', loading: 'Подключение к турниру…', missing: 'Турнир не найден.' },
  hy: { level: 'Մակարդակ', players: 'Խաղացողներ', chips: 'Ընդամենը ֆիշկա', average: 'Միջին ստեկ', points: 'միավոր', unavailable: 'Կապը հասանելի չէ', loading: 'Միանում է մրցաշարին…', missing: 'Մրցաշարը չի գտնվել։' }
};
const language = new URLSearchParams(location.search).get('lang');
const lang = words[language] ? language : 'en';
const t = key => words[lang][key];
document.documentElement.lang = lang;
document.querySelector(`nav a[href="?lang=${lang}"]`).setAttribute('aria-current', 'page');
const $ = id => document.getElementById(id);
function render(row, players) {
  const seconds = row && Number.isFinite(row.timer_seconds) ? Math.max(0, Math.floor(row.timer_seconds)) : null;
  $('clock').textContent = seconds === null ? '--:--' : `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  $('stage').textContent = row?.is_break ? 'BREAK' : row && row.level != null ? `${t('level')} ${row.level}` : '';
  const blinds = { 1: '100 / 200', 2: '200 / 400', 3: '300 / 600', 4: '400 / 800' };
  $('blinds').textContent = row ? blinds[row.level] || '' : '';
  for (const [label, key] of [['players-label', 'players'], ['chips-label', 'chips'], ['average-label', 'average']]) $(label).textContent = t(key);
  if (players) {
    const remaining = players.filter(player => !player.is_eliminated).length;
    const chips = players.reduce((total, player) => total + (1 + (Number(player.rebuy_count) || 0) + (Number(player.addon_count) || 0)) * 20000, 0);
    $('players-left').textContent = `${remaining} / ${players.length}`;
    $('total-chips').textContent = chips.toLocaleString(lang);
    $('avg-stack').textContent = remaining ? Math.round(chips / remaining).toLocaleString(lang) : '—';
  }
  $('final').hidden = row?.status !== 'finished';
  const places = $('final-places');
  places.replaceChildren();
  if (row?.status === 'finished' && players) {
    players.filter(player => player.place >= 1 && player.place <= 5).sort((a, b) => a.place - b.place).forEach(player => {
      const line = document.createElement('div');
      line.className = 'seat';
      line.textContent = `${player.place}. ${player.name} — ${player.points} ${t('points')}`;
      places.append(line);
    });
  }
}
let row = null;
let players = null;
let refreshingTimer = false;
let refreshingPlayers = false;
async function refresh() {
  const pending = [];
  if (!refreshingTimer) {
    refreshingTimer = true;
    pending.push(TripShared.read().then(latest => {
      row = latest;
      $('connection').textContent = row ? '' : t('missing');
      render(row, players);
    }).catch(() => { $('connection').textContent = t('unavailable'); })
      .finally(() => { refreshingTimer = false; }));
  }
  if (!refreshingPlayers) {
    refreshingPlayers = true;
    pending.push(TripShared.tournamentPlayers().then(latest => {
      players = latest;
      render(row, players);
    }).catch(() => {}).finally(() => { refreshingPlayers = false; }));
  }
  await Promise.all(pending);
}
$('connection').textContent = t('loading');
refresh();
setInterval(refresh, 1000);
