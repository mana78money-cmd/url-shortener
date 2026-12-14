if (getToken()) location.href = '/links.html';

const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const msg = document.getElementById('msg');
const tabLogin = document.getElementById('tabLogin');
const tabRegister = document.getElementById('tabRegister');

function switchTab(toLogin) {
  loginForm.hidden = !toLogin;
  registerForm.hidden = toLogin;
  tabLogin.classList.toggle('active', toLogin);
  tabRegister.classList.toggle('active', !toLogin);
  showMsg(msg, '');
  setErrors(loginForm); setErrors(registerForm);
}
tabLogin.addEventListener('click', () => switchTab(true));
tabRegister.addEventListener('click', () => switchTab(false));

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function doLogin(email, password) {
  const data = await api('/auth/login', { method: 'POST', body: { email, password } });
  setAuth(data.token, data.user);
  location.href = '/links.html';
}

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = loginForm.elements['email'].value.trim();
  const password = loginForm.elements['password'].value;
  const errs = {};
  if (!EMAIL_RE.test(email)) errs.email = 'Введите корректный email';
  if (!password) errs.password = 'Введите пароль';
  setErrors(loginForm, errs);
  if (Object.keys(errs).length) return;
  try { await doLogin(email, password); }
  catch (err) { showMsg(msg, err.message); }
});

registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = registerForm.elements['name'].value.trim();
  const email = registerForm.elements['email'].value.trim();
  const password = registerForm.elements['password'].value;
  const password2 = registerForm.elements['password2'].value;
  const errs = {};
  if (name.length < 2) errs.name = 'Имя не короче 2 символов';
  if (!EMAIL_RE.test(email)) errs.email = 'Введите корректный email';
  if (password.length < 6) errs.password = 'Пароль не короче 6 символов';
  if (password !== password2) errs.password2 = 'Пароли не совпадают';
  setErrors(registerForm, errs);
  if (Object.keys(errs).length) return;
  try {
    await api('/auth/register', { method: 'POST', body: { name, email, password } });
    await doLogin(email, password);
  } catch (err) {
    setErrors(registerForm, serverErrorsToMap(err));
    showMsg(msg, err.message);
  }
});
