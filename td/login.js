const messages = {
  en: { players: 'Players', director: 'TOURNAMENT DIRECTOR', welcome: 'Tournament director', intro: 'Enter your password to manage the tournament.', setup: 'Set TD password', password: 'TD password', enter: 'Enter', error: 'Wrong password.', loading: 'Connecting to tournament…', connected: 'Connected', unavailable: 'Connection unavailable', missing: 'Tournament row not found.' },
  ru: { players: 'Игроки', director: 'ТУРНИРНЫЙ ДИРЕКТОР', welcome: 'Турнирный директор', intro: 'Введите пароль для управления турниром.', setup: 'Установить пароль TD', password: 'Пароль TD', enter: 'Войти', error: 'Неверный пароль.', loading: 'Подключение к турниру…', connected: 'Подключено', unavailable: 'Нет соединения', missing: 'Турнир не найден.' },
  hy: { players: 'Խաղացողներ', director: 'ՄՐՑԱՇԱՐԻ ՏՆՕՐԵՆ', welcome: 'Մրցաշարի տնօրեն', intro: 'Մրցաշարը կառավարելու համար մուտքագրեք գաղտնաբառը։', setup: 'Սահմանել TD գաղտնաբառ', password: 'TD գաղտնաբառ', enter: 'Մուտք', error: 'Սխալ գաղտնաբառ։', loading: 'Միանում է մրցաշարին…', connected: 'Միացված է', unavailable: 'Կապը հասանելի չէ', missing: 'Մրցաշարը չի գտնվել։' }
};
const passwordKey = 'trip-td-password';
const sessionKey = 'trip-td-unlocked';
let connection = 'loading';
let language = localStorage.getItem('trip-td-language') || 'en';
if (!messages[language]) language = 'en';
function translate() {
  document.documentElement.lang = language;
  document.querySelectorAll('[data-i18n]').forEach(element => { element.textContent = messages[language][element.dataset.i18n]; });
  if (localStorage.getItem(passwordKey) === null) document.querySelector('[data-i18n="welcome"]').textContent = messages[language].setup;
  document.getElementById('connection').textContent = messages[language][connection];
  document.querySelectorAll('[data-lang]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.lang === language)));
}
document.querySelectorAll('[data-lang]').forEach(button => button.addEventListener('click', () => {
  language = button.dataset.lang;
  localStorage.setItem('trip-td-language', language);
  translate();
}));
document.getElementById('login-form').addEventListener('submit', event => {
  event.preventDefault();
  const error = document.getElementById('error');
  error.textContent = '';
  const input = document.getElementById('password');
  const password = input.value;
  input.value = '';
  if (!password) return;
  const saved = localStorage.getItem(passwordKey);
  if (saved !== null && saved !== password) { error.textContent = messages[language].error; return; }
  if (saved === null) localStorage.setItem(passwordKey, password);
  sessionStorage.setItem(sessionKey, '1');
  location.assign('./');
});
translate();
TripShared.read().then(row => { connection = row ? 'connected' : 'missing'; translate(); })
  .catch(() => { connection = 'unavailable'; translate(); });
