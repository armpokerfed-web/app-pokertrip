const messages = {
  en: { players: 'Players', soon: 'soon', director: 'TOURNAMENT DIRECTOR', welcome: 'Tournament director', intro: 'Enter your password to manage the tournament.', password: 'TD password', enter: 'Enter', error: 'Unable to log in. Check your password and try again.', unavailable: 'Unable to connect. Please try again.' },
  ru: { players: 'Игроки', soon: 'скоро', director: 'ТУРНИРНЫЙ ДИРЕКТОР', welcome: 'Турнирный директор', intro: 'Введите пароль для управления турниром.', password: 'Пароль TD', enter: 'Войти', error: 'Не удалось войти. Проверьте пароль и попробуйте снова.', unavailable: 'Нет соединения. Попробуйте снова.' },
  hy: { players: 'Խաղացողներ', soon: 'շուտով', director: 'ՄՐՑԱՇԱՐԻ ՏՆՕՐԵՆ', welcome: 'Մրցաշարի տնօրեն', intro: 'Մրցաշարը կառավարելու համար մուտքագրեք գաղտնաբառը։', password: 'TD գաղտնաբառ', enter: 'Մուտք', error: 'Մուտքը չհաջողվեց։ Ստուգեք գաղտնաբառը և կրկին փորձեք։', unavailable: 'Կապը հասանելի չէ։ Կրկին փորձեք։' }
};
let language = localStorage.getItem('trip-td-language') || 'en';
if (!messages[language]) language = 'en';
function translate() {
  document.documentElement.lang = language;
  document.querySelectorAll('[data-i18n]').forEach(element => { element.textContent = messages[language][element.dataset.i18n]; });
  document.querySelectorAll('[data-lang]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.lang === language)));
}
document.querySelectorAll('[data-lang]').forEach(button => button.addEventListener('click', () => {
  language = button.dataset.lang;
  localStorage.setItem('trip-td-language', language);
  translate();
}));
document.getElementById('login-form').addEventListener('submit', async event => {
  event.preventDefault();
  const error = document.getElementById('error');
  const button = event.currentTarget.querySelector('button');
  button.disabled = true;
  error.textContent = '';
  try {
    const password = document.getElementById('password').value;
    if (TripShared.configured) await TripShared.signIn(password);
    const server = await fetch('session');
    const response = server.ok || !TripShared.configured
      ? await fetch('login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) })
      : null;
    document.getElementById('password').value = '';
    if ((response && response.ok) || (!response && TripShared.configured)) location.assign('./');
    else error.textContent = messages[language].error;
  } catch {
    error.textContent = messages[language].unavailable;
  } finally {
    button.disabled = false;
  }
});
translate();
