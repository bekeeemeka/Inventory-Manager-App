function getCurrentUser() {
  const id = localStorage.getItem('inv_session');
  if (!id) return null;
  return Users.byId(id) || null;
}

function login(username, password) {
  const user = Users.byUsername(username);
  if (!user || user.password !== password) {
    return { ok: false, error: 'Invalid username or password.' };
  }
  localStorage.setItem('inv_session', user.id);
  return { ok: true, user };
}

function registerUser(username, password, fullName) {
  if (!username.trim() || !password.trim() || !fullName.trim()) {
    return { ok: false, error: 'Please fill in every field.' };
  }
  if (Users.byUsername(username)) {
    return { ok: false, error: 'That username is already taken.' };
  }
  const rows = Users.all();
  const user = { id: generateId('usr'), username: username.trim(), password, fullName: fullName.trim(), role: 'user' };
  rows.push(user);
  writeTable(DB_KEYS.users, rows);
  localStorage.setItem('inv_session', user.id);
  return { ok: true, user };
}

function logout() {
  localStorage.removeItem('inv_session');
  window.location.href = 'index.html';
}

function requireLogin() {
  seedDatabase();
  const user = getCurrentUser();
  if (!user) {
    window.location.href = 'index.html';
    return null;
  }
  return user;
}

function requireAdmin() {
  const user = requireLogin();
  if (user && user.role !== 'admin') {
    window.location.href = 'dashboard.html';
    return null;
  }
  return user;
}
