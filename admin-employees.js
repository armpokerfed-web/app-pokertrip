'use strict';

const config = window.TRIP_SUPABASE || {};
const base = (config.url || '').replace(/\/+$/, '');
const positions = ['Դիլեր', 'Ադմինիստրատոր', 'Գանձապահ', 'Մատուցողուհի', 'Մենեջեր', 'Բարմեն', 'Տնտեսուհի', 'Պահակ'];
const requestTypes = { Vacation: 'Արձակուրդ', Sick: 'Հիվանդություն', Replacement: 'Փոխարինում', Late: 'Ուշացում' };
const requestStatuses = { Pending: 'Սպասման մեջ', Approved: 'Հաստատված', Rejected: 'Մերժված' };
const $ = id => document.getElementById(id);
let employees = [];
let shifts = [];
let requests = [];
let salaries = [];
let period = 'day';

function setStatus(message, error = false) {
  $('status').textContent = message;
  $('status').classList.toggle('error', error);
}

async function api(table, { method = 'GET', query = '', body } = {}) {
  if (!base || !config.anonKey) throw new Error('Supabase-ի կարգավորումները հասանելի չեն։');
  const response = await fetch(`${base}/rest/v1/${table}${query ? `?${query}` : ''}`, {
    method,
    headers: {
      apikey: config.anonKey,
      Authorization: 'Bearer ' + config.anonKey,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(method === 'GET' ? {} : { Prefer: 'return=minimal' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!response.ok) {
    let message = '';
    try {
      const error = await response.json();
      message = error.message || error.msg || '';
    } catch {}
    throw new Error(message || `Supabase-ի հարցումը ձախողվեց (${response.status})։`);
  }
  if (response.status === 204 || method !== 'GET') return null;
  return response.json();
}

function option(value, label) {
  const element = document.createElement('option');
  element.value = value;
  element.textContent = label;
  return element;
}

function fillEmployeeSelect(select, prompt) {
  const previous = select.value;
  select.replaceChildren(option('', prompt));
  employees.forEach(employee => select.append(option(employee.id, `${employee.first_name} ${employee.last_name}`)));
  if (employees.some(employee => employee.id === previous)) select.value = previous;
}

function employeeName(id) {
  const employee = employees.find(item => item.id === id);
  return employee ? `${employee.first_name} ${employee.last_name}` : 'Աշխատակիցը չի գտնվել';
}

function item(main, details, actions = []) {
  const row = document.createElement('div');
  row.className = 'item';
  const content = document.createElement('div');
  content.className = 'item-main';
  const title = document.createElement('strong');
  title.textContent = main;
  content.append(title);
  const description = document.createElement('small');
  description.textContent = details;
  content.append(description);
  row.append(content);
  if (actions.length) {
    const buttons = document.createElement('div');
    buttons.className = 'item-actions';
    actions.forEach(({ label, handler, secondary = false }) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      if (secondary) button.className = 'secondary';
      button.addEventListener('click', handler);
      buttons.append(button);
    });
    row.append(buttons);
  }
  return row;
}

function showEmpty(container, message) {
  const empty = document.createElement('p');
  empty.className = 'empty';
  empty.textContent = message;
  container.append(empty);
}

function renderEmployees() {
  const list = $('employees-list');
  list.replaceChildren();
  if (!employees.length) showEmpty(list, 'Աշխատակիցներ դեռ ավելացված չեն։');
  employees.forEach(employee => list.append(item(
    `${employee.first_name} ${employee.last_name} · ${employee.position}`,
    `${employee.phone || 'Հեռախոսը նշված չէ'} · ${Number(employee.hourly_rate).toLocaleString('hy-AM')} ֏ / ժամ`,
    [
      { label: 'Խմբագրել', handler: () => editEmployee(employee) },
      { label: 'Ջնջել', secondary: true, handler: () => removeEmployee(employee) },
    ],
  )));
}

function dateString(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function dateRange() {
  const selected = $('schedule-date').value || dateString(new Date());
  if (period === 'month') return [selected.slice(0, 7) + '-01', selected.slice(0, 7) + '-31'];
  const date = new Date(`${selected}T00:00:00`);
  if (period === 'week') {
    const start = new Date(date);
    start.setDate(date.getDate() - ((date.getDay() + 6) % 7));
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return [dateString(start), dateString(end)];
  }
  return [selected, selected];
}

function renderShifts() {
  const list = $('shifts-list');
  list.replaceChildren();
  const [start, end] = dateRange();
  const visible = shifts.filter(shift => shift.date >= start && shift.date <= end)
    .sort((a, b) => a.date.localeCompare(b.date) || a.start_time.localeCompare(b.start_time));
  if (!visible.length) showEmpty(list, 'Այս ժամանակահատվածում հերթափոխ չկա։');
  visible.forEach(shift => list.append(item(
    `${employeeName(shift.employee_id)} · ${shift.date}`,
    `${shift.start_time.slice(0, 5)} – ${shift.end_time.slice(0, 5)}`,
    [{ label: 'Ջնջել', secondary: true, handler: () => removeRecord('shifts', shift.id) }],
  )));
}

function renderRequests() {
  const list = $('requests-list');
  list.replaceChildren();
  if (!requests.length) showEmpty(list, 'Նոր հայտեր չկան։');
  requests.forEach(request => {
    const type = requestTypes[request.type] || request.type;
    const status = requestStatuses[request.status] || request.status;
    const details = [request.date, request.reason, status].filter(Boolean).join(' · ');
    const actions = request.status === 'Pending' ? [
      { label: 'Հաստատել', handler: () => updateRecord('requests', request.id, { status: 'Approved' }) },
      { label: 'Մերժել', secondary: true, handler: () => updateRecord('requests', request.id, { status: 'Rejected' }) },
    ] : [];
    list.append(item(`${employeeName(request.employee_id)} · ${type}`, details, actions));
  });
}

function renderSalaries() {
  const list = $('salary-list');
  list.replaceChildren();
  if (!salaries.length) showEmpty(list, 'Աշխատավարձի տվյալներ դեռ չկան։');
  salaries.forEach(salary => {
    const paid = Boolean(salary.paid);
    const hours = Number(salary.hours) || 0;
    const total = Number(salary.total) || 0;
    const rate = hours ? total / hours : hourlyRate(salary.employee_id);
    list.append(item(
      `${employeeName(salary.employee_id)} · ${salary.month}`,
      `${hours.toLocaleString('hy-AM')} ժամ × ${rate.toLocaleString('hy-AM')} ֏ = ${total.toLocaleString('hy-AM')} ֏ · ${paid ? 'Վճարված է' : 'Վճարված չէ'}`,
      [{
        label: paid ? 'Նշել չվճարված' : 'Նշել վճարված',
        handler: () => updateRecord('salary', salary.id, { paid: !paid }),
      }],
    ));
  });
}

function render() {
  renderEmployees();
  fillEmployeeSelect($('shift-employee'), 'Ընտրել աշխատակցին');
  fillEmployeeSelect($('salary-employee'), 'Ընտրել աշխատակցին');
  renderShifts();
  renderRequests();
  renderSalaries();
  updateCalculation();
}

async function loadAll() {
  [employees, shifts, requests, salaries] = await Promise.all([
    api('employees', { query: 'select=id,first_name,last_name,phone,position,hourly_rate&order=last_name.asc' }),
    api('shifts', { query: 'select=id,employee_id,date,start_time,end_time&order=date.desc' }),
    api('requests', { query: 'select=id,employee_id,type,date,reason,status&order=created_at.desc' }),
    api('salary', { query: 'select=id,employee_id,month,hours,total,paid&order=month.desc' }),
  ]);
  render();
}

function editEmployee(employee) {
  $('employee-id').value = employee.id;
  $('first-name').value = employee.first_name;
  $('last-name').value = employee.last_name;
  $('phone').value = employee.phone || '';
  $('position').value = employee.position;
  $('hourly-rate').value = employee.hourly_rate;
  $('employee-submit').textContent = 'Պահպանել փոփոխությունները';
  $('employee-cancel').hidden = false;
  $('first-name').focus();
}

function resetEmployeeForm() {
  $('employee-form').reset();
  $('employee-id').value = '';
  $('employee-submit').textContent = 'Ավելացնել աշխատակից';
  $('employee-cancel').hidden = true;
}

async function mutate(action) {
  setStatus('Պահպանում է…');
  try {
    await action();
    await loadAll();
    setStatus('Տվյալները պահպանված են։');
  } catch (error) {
    setStatus(`Չհաջողվեց պահպանել տվյալները։ ${error.message}`, true);
  }
}

async function updateRecord(table, id, values) {
  await mutate(() => api(table, {
    method: 'PATCH',
    query: `id=eq.${encodeURIComponent(id)}`,
    body: values,
  }));
}

async function removeRecord(table, id) {
  if (!window.confirm('Ջնջե՞լ այս գրառումը։')) return;
  await mutate(() => api(table, { method: 'DELETE', query: `id=eq.${encodeURIComponent(id)}` }));
}

async function removeEmployee(employee) {
  if (!window.confirm(`Ջնջե՞լ ${employee.first_name} ${employee.last_name}-ին։ Կապված գրառումների դեպքում ջնջումը կարող է չհաջողվել։`)) return;
  await mutate(() => api('employees', { method: 'DELETE', query: `id=eq.${encodeURIComponent(employee.id)}` }));
}

function hourlyRate(id) {
  return Number(employees.find(employee => employee.id === id)?.hourly_rate) || 0;
}

function updateCalculation() {
  const total = Number($('salary-hours').value || 0) * hourlyRate($('salary-employee').value);
  $('salary-calculation').textContent = `Ընդհանուր՝ ${(Math.round((total + Number.EPSILON) * 100) / 100).toLocaleString('hy-AM', { minimumFractionDigits: 2 })} ֏`;
}

positions.forEach(position => $('position').append(option(position, position)));
$('employee-form').addEventListener('submit', event => {
  event.preventDefault();
  const id = $('employee-id').value;
  const values = {
    first_name: $('first-name').value.trim(),
    last_name: $('last-name').value.trim(),
    phone: $('phone').value.trim(),
    position: $('position').value,
    hourly_rate: Number($('hourly-rate').value),
  };
  mutate(async () => {
    if (id) await api('employees', { method: 'PATCH', query: `id=eq.${encodeURIComponent(id)}`, body: values });
    else await api('employees', { method: 'POST', body: values });
    resetEmployeeForm();
  });
});
$('employee-cancel').addEventListener('click', resetEmployeeForm);
$('shift-form').addEventListener('submit', event => {
  event.preventDefault();
  mutate(() => api('shifts', { method: 'POST', body: {
    employee_id: $('shift-employee').value,
    date: $('shift-date').value,
    start_time: $('shift-start').value,
    end_time: $('shift-end').value,
  } }));
});
$('salary-form').addEventListener('submit', event => {
  event.preventDefault();
  const employeeId = $('salary-employee').value;
  const hours = Number($('salary-hours').value);
  const total = Math.round((hours * hourlyRate(employeeId) + Number.EPSILON) * 100) / 100;
  mutate(() => api('salary', { method: 'POST', body: {
    employee_id: employeeId,
    month: $('salary-month').value,
    hours,
    total,
    paid: false,
  } }));
});
$('salary-hours').addEventListener('input', updateCalculation);
$('salary-employee').addEventListener('change', updateCalculation);
$('schedule-date').addEventListener('change', renderShifts);
document.querySelectorAll('[data-period]').forEach(button => button.addEventListener('click', () => {
  period = button.dataset.period;
  document.querySelectorAll('[data-period]').forEach(item => item.classList.toggle('selected', item === button));
  renderShifts();
}));

const today = dateString(new Date());
$('shift-date').value = today;
$('schedule-date').value = today;
$('salary-month').value = today.slice(0, 7);
loadAll().then(() => setStatus('Միացված է։')).catch(error => setStatus(`Կապը ձախողվեց։ ${error.message}`, true));
