const words = {
  en: { level: 'Level', break: 'Break', blinds: 'Blinds', playersLeft: 'Players left', averageStack: 'Average stack', nextLevel: 'Next level', table: 'Table', empty: 'Empty seat', finished: 'Complete', points: 'Points', unavailable: 'Connection unavailable', loading: 'Connecting to tournament…' },
  ru: { level: 'Уровень', break: 'Перерыв', blinds: 'Блайнды', playersLeft: 'Осталось игроков', averageStack: 'Средний стек', nextLevel: 'Следующий уровень', table: 'Стол', empty: 'Свободно', finished: 'Завершено', points: 'Очки', unavailable: 'Нет соединения', loading: 'Подключение к турниру…' },
  hy: { level: 'Մակարդակ', break: 'Ընդմիջում', blinds: 'Բլայնդներ', playersLeft: 'Մնացած խաղացողներ', averageStack: 'Միջին ստեկ', nextLevel: 'Հաջորդ մակարդակ', table: 'Սեղան', empty: 'Ազատ տեղ', finished: 'Ավարտված է', points: 'Միավորներ', unavailable: 'Կապը հասանելի չէ', loading: 'Միանում է մրցաշարին…' }
};
const language = new URLSearchParams(location.search).get('lang');
const lang = words[language] ? language : 'en';
const t = key => words[lang][key];
document.documentElement.lang = lang;
document.querySelector(`nav a[href="?lang=${lang}"]`).setAttribute('aria-current', 'page');
document.querySelectorAll('[data-text]').forEach(element => { element.textContent = t(element.dataset.text); });
const levels = [[100,200],[200,400],[300,600],[400,800],[500,1000],[600,1200],[800,1600],[1000,2000],[1500,3000],[2000,4000],[3000,6000],[4000,8000],[5000,10000],[6000,12000],[8000,16000],[10000,20000],[15000,30000],[20000,40000],[30000,60000],[40000,80000],[50000,100000],[60000,120000],[80000,160000],[100000,200000]];
const stages = [];
levels.forEach((blinds, index) => {
  stages.push({ level: index + 1, blinds, duration: 1200 });
  if ((index + 1) % 4 === 0 && index < levels.length - 1) stages.push({ after: index + 1, duration: 900 });
});
let state = null;
const $ = id => document.getElementById(id);
const format = number => Math.round(number).toLocaleString('en-US');
const stageName = stage => stage.level ? `${t('level')} ${stage.level}` : t('break');
const blindsName = blinds => blinds.map(format).join(' / ');
function render() {
  if (!state) return;
  let index = state.stage;
  let end = state.end;
  while (end !== null && end <= Date.now() && index < stages.length - 1) {
    index++;
    end += stages[index].duration * 1000;
  }
  const stage = stages[index];
  const seconds = end === null ? state.remaining : Math.max(0, Math.ceil((end - Date.now()) / 1000));
  $('clock').textContent = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  $('stage').textContent = stageName(stage);
  $('blinds').textContent = stage.blinds ? `${t('blinds')} ${blindsName(stage.blinds)}` : t('break');
  const next = stages[index + 1];
  $('next-level').textContent = next ? `${stageName(next)}${next.blinds ? ` · ${blindsName(next.blinds)}` : ''}` : t('finished');
  const active = state.players.filter(player => !player.place);
  $('players-left').textContent = `${active.length} / ${state.players.length}`;
  const chips = state.players.reduce((sum, player) => sum + 20000 * (1 + (Number(player.rebuys) || 0) + (Number(player.addons) || 0)), 0);
  $('average-stack').textContent = active.length ? format(chips / active.length) : '—';
  const tables = $('tables');
  tables.replaceChildren();
  for (let table = 0; table < 3; table++) {
    const section = document.createElement('section'); section.className = 'table';
    const heading = document.createElement('h2'); heading.textContent = `${t('table')} ${table + 1}`;
    const seated = active.filter(player => player.table === table);
    const count = document.createElement('span'); count.textContent = `${seated.length} / 9`; heading.append(count); section.append(heading);
    for (let seat = 1; seat <= 9; seat++) {
      const player = seated.find(item => item.seat === seat);
      const row = document.createElement('div'); row.className = 'seat';
      const number = document.createElement('span'); number.className = 'seat-number'; number.textContent = seat;
      const name = document.createElement('span'); name.className = player ? 'seat-name' : 'seat-name empty'; name.textContent = player ? player.name.trim().split(/\s+/)[0] : t('empty');
      row.append(number, name); section.append(row);
    }
    tables.append(section);
  }
  const results = $('results');
  results.replaceChildren();
  state.players.filter(player => player.points != null).forEach(player => {
    const row = document.createElement('p');
    row.textContent = `${player.name.trim().split(/\s+/)[0]} · ${format(player.points)}`;
    results.append(row);
  });
}
let refreshing = false;
async function refresh() {
  if (refreshing) return;
  refreshing = true;
  try {
    const remote = await TripShared.read();
    if (!remote || !Array.isArray(remote.players) || !stages[remote.stage] || !Number.isFinite(remote.remaining) || (remote.end !== null && !Number.isFinite(remote.end))) throw new Error('Invalid tournament');
    state = remote;
    $('connection').textContent = '';
    render();
  } catch {
    $('connection').textContent = t('unavailable');
  } finally {
    refreshing = false;
  }
}
if (TripShared.configured) { $('connection').textContent = t('loading'); refresh(); setInterval(refresh, 3000); }
else $('connection').textContent = t('unavailable');
render();
setInterval(render, 1000);
