const messages = {
  en: { players: 'Players', director: 'TOURNAMENT DIRECTOR', welcome: 'Tournament director', intro: 'Enter your password to manage the tournament.', setup: 'Set TD password', password: 'TD password', enter: 'Enter', error: 'Wrong password.', storageError: 'Unable to access browser password storage.', loading: 'Connecting to tournament…', connected: 'Connected', unavailable: 'Connection unavailable', missing: 'Tournament row not found.' },
  ru: { players: 'Игроки', director: 'ТУРНИРНЫЙ ДИРЕКТОР', welcome: 'Турнирный директор', intro: 'Введите пароль для управления турниром.', setup: 'Установить пароль TD', password: 'Пароль TD', enter: 'Войти', error: 'Неверный пароль.', storageError: 'Нет доступа к хранилищу пароля.', loading: 'Подключение к турниру…', connected: 'Подключено', unavailable: 'Нет соединения', missing: 'Турнир не найден.' },
  hy: { players: 'Խաղացողներ', director: 'ՄՐՑԱՇԱՐԻ ՏՆՕՐԵՆ', welcome: 'Մրցաշարի տնօրեն', intro: 'Մրցաշարը կառավարելու համար մուտքագրեք գաղտնաբառը։', setup: 'Սահմանել TD գաղտնաբառ', password: 'TD գաղտնաբառ', enter: 'Մուտք', error: 'Սխալ գաղտնաբառ։', storageError: 'Գաղտնաբառի պահոցն անհասանելի է։', loading: 'Միանում է մրցաշարին…', connected: 'Միացված է', unavailable: 'Կապը հասանելի չէ', missing: 'Մրցաշարը չի գտնվել։' }
};
messages.en.authError = 'Director sign-in failed. Check the Supabase account and password.';
messages.ru.authError = 'Не удалось войти. Проверьте учётную запись Supabase и пароль.';
messages.hy.authError = 'Մուտքը չհաջողվեց։ Ստուգեք Supabase հաշիվը և գաղտնաբառը։';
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
async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new Uint8Array(salt), iterations: 210000, hash: 'SHA-256' }, key, 256);
  return Array.from(new Uint8Array(bits), byte => byte.toString(16).padStart(2, '0')).join('');
}
document.getElementById('login-form').addEventListener('submit', async event => {
  event.preventDefault();
  const error = document.getElementById('error');
  error.textContent = '';
  const input = document.getElementById('password');
  const password = input.value;
  input.value = '';
  if (!password) return;
  const button = event.currentTarget.querySelector('button');
  button.disabled = true;
  try {
    const saved = localStorage.getItem(passwordKey);
    const verifier = saved === null ? { salt: Array.from(crypto.getRandomValues(new Uint8Array(16))) } : JSON.parse(saved);
    const hash = await passwordHash(password, verifier.salt);
    if (saved !== null && verifier.hash !== hash) { error.textContent = messages[language].error; return; }
    if (window.TRIP_SUPABASE?.directorEmail) {
      try { await TripShared.signIn(password); }
      catch { error.textContent = messages[language].authError; return; }
    }
    if (saved === null) localStorage.setItem(passwordKey, JSON.stringify({ salt: verifier.salt, hash }));
    sessionStorage.setItem(sessionKey, '1');
    location.assign('./');
  } catch {
    error.textContent = messages[language].storageError;
  } finally {
    button.disabled = false;
  }
});
translate();
TripShared.read().then(row => { connection = row ? 'connected' : 'missing'; translate(); })
  .catch(() => { connection = 'unavailable'; translate(); });
