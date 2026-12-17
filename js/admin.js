let currentUser = null;

document.addEventListener('DOMContentLoaded', () => {
  currentUser = requireAdmin();
  if (!currentUser) return;
  document.getElementById('welcomeText').textContent = `${currentUser.fullName} (${currentUser.username})`;
  renderAll();
});

function renderAll() {
  renderStats();
  renderItemsTable();
  renderCatalog();
  renderRequests();
  renderUsersTable();
  refreshItemFormOptions();
}

function showTab(tab, evt) {
  document.querySelectorAll('.tab-panel').forEach((el) => el.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach((el) => el.classList.remove('active'));
  document.getElementById(`tab-${tab}`).classList.add('active');
  evt.target.classList.add('active');
}

function closeModal(id) {
  document.getElementById(id).classList.remove('open');
}

/* ---------- Stats ---------- */
function reservedQuantity(itemId) {
  return Requests.all()
    .filter((r) => r.itemId === itemId && r.status === 'approved')
    .reduce((sum, r) => sum + r.quantity, 0);
}

function renderStats() {
  const items = Items.all();
  const lowStock = items.filter((i) => (i.quantity - reservedQuantity(i.id)) <= i.lowStockThreshold);
  const pending = Requests.pending().length;
  const activeCheckouts = Requests.active().length;

  const stats = [
    { label: 'Total Items', value: items.length },
    { label: 'Low Stock Alerts', value: lowStock.length },
    { label: 'Pending Requests', value: pending },
    { label: 'Active Checkouts', value: activeCheckouts },
    { label: 'Registered Users', value: Users.all().length },
  ];

  document.getElementById('statGrid').innerHTML = stats.map((s) => `
    <div class="stat-card">
      <div class="stat-value">${s.value}</div>
      <div class="stat-label">${s.label}</div>
    </div>`).join('');
}

/* ---------- Items ---------- */
function refreshItemFormOptions() {
  document.getElementById('itemCategory').innerHTML = Categories.all().map((c) => `<option value="${c.id}">${c.name}</option>`).join('');
  document.getElementById('itemLocation').innerHTML = Locations.all().map((l) => `<option value="${l.id}">${l.name}</option>`).join('');
}

function renderItemsTable() {
  const body = document.getElementById('itemsBody');
  const items = Items.all();
  if (items.length === 0) {
    body.innerHTML = '<tr><td colspan="6" class="empty-state">No items yet. Add your first one.</td></tr>';
    return;
  }
  body.innerHTML = items.map((item) => {
    const available = item.quantity - reservedQuantity(item.id);
    const low = available <= item.lowStockThreshold;
    const category = Categories.byId(item.categoryId);
    const location = Locations.byId(item.locationId);
    return `
      <tr>
        <td>${item.name}</td>
        <td>${category ? category.name : '—'}</td>
        <td>${location ? location.name : '—'}</td>
        <td>${available} / ${item.quantity}</td>
        <td>${low ? '<span class="badge stock-low">Low stock</span>' : '<span class="badge status-approved">OK</span>'}</td>
        <td class="text-right">
          <button class="btn btn-sm btn-secondary" onclick="openItemModal('${item.id}')">Edit</button>
          <button class="btn btn-sm btn-danger" onclick="deleteItem('${item.id}')">Delete</button>
        </td>
      </tr>`;
  }).join('');
}

function openItemModal(itemId) {
  refreshItemFormOptions();
  const isEdit = !!itemId;
  document.getElementById('itemModalTitle').textContent = isEdit ? 'Edit Item' : 'Add Item';
  document.getElementById('itemId').value = itemId || '';
  if (isEdit) {
    const item = Items.byId(itemId);
    document.getElementById('itemName').value = item.name;
    document.getElementById('itemCategory').value = item.categoryId;
    document.getElementById('itemLocation').value = item.locationId;
    document.getElementById('itemQuantity').value = item.quantity;
    document.getElementById('itemThreshold').value = item.lowStockThreshold;
    document.getElementById('itemDescription').value = item.description || '';
  } else {
    document.getElementById('itemForm').reset();
    refreshItemFormOptions();
  }
  document.getElementById('itemModal').classList.add('open');
}

function saveItem(event) {
  event.preventDefault();
  const id = document.getElementById('itemId').value;
  const data = {
    name: document.getElementById('itemName').value.trim(),
    categoryId: document.getElementById('itemCategory').value,
    locationId: document.getElementById('itemLocation').value,
    quantity: parseInt(document.getElementById('itemQuantity').value, 10),
    lowStockThreshold: parseInt(document.getElementById('itemThreshold').value, 10),
    description: document.getElementById('itemDescription').value.trim(),
  };
  if (id) {
    Items.update(id, data);
  } else {
    Items.add(data);
  }
  closeModal('itemModal');
  renderItemsTable();
  renderStats();
}

function deleteItem(itemId) {
  if (!confirm('Delete this item? This cannot be undone.')) return;
  Items.remove(itemId);
  renderItemsTable();
  renderStats();
}

/* ---------- Categories & Locations ---------- */
function renderCatalog() {
  document.getElementById('categoriesBody').innerHTML = Categories.all().map((c) => `
    <tr><td>${c.name}</td><td class="text-right"><button class="btn btn-sm btn-danger" onclick="removeCategory('${c.id}')">Remove</button></td></tr>
  `).join('') || '<tr><td class="empty-state">No categories yet.</td></tr>';

  document.getElementById('locationsBody').innerHTML = Locations.all().map((l) => `
    <tr><td>${l.name}</td><td class="text-right"><button class="btn btn-sm btn-danger" onclick="removeLocation('${l.id}')">Remove</button></td></tr>
  `).join('') || '<tr><td class="empty-state">No locations yet.</td></tr>';
}

function addCategory() {
  const input = document.getElementById('newCategoryName');
  if (!input.value.trim()) return;
  Categories.add(input.value.trim());
  input.value = '';
  renderCatalog();
  refreshItemFormOptions();
}

function removeCategory(id) {
  if (Items.all().some((i) => i.categoryId === id)) {
    alert('This category is in use by at least one item. Reassign or delete those items first.');
    return;
  }
  Categories.remove(id);
  renderCatalog();
  refreshItemFormOptions();
}

function addLocation() {
  const input = document.getElementById('newLocationName');
  if (!input.value.trim()) return;
  Locations.add(input.value.trim());
  input.value = '';
  renderCatalog();
  refreshItemFormOptions();
}

function removeLocation(id) {
  if (Items.all().some((i) => i.locationId === id)) {
    alert('This location is in use by at least one item. Reassign or delete those items first.');
    return;
  }
  Locations.remove(id);
  renderCatalog();
  refreshItemFormOptions();
}

/* ---------- Requests ---------- */
function renderRequests() {
  const pending = Requests.pending().sort((a, b) => new Date(a.requestDate) - new Date(b.requestDate));
  const pendingBody = document.getElementById('pendingRequestsBody');
  const pendingEmpty = document.getElementById('pendingEmpty');

  if (pending.length === 0) {
    pendingBody.innerHTML = '';
    pendingEmpty.style.display = 'block';
  } else {
    pendingEmpty.style.display = 'none';
    pendingBody.innerHTML = pending.map((r) => {
      const user = Users.byId(r.userId);
      const item = Items.byId(r.itemId);
      return `
        <tr>
          <td>${user ? user.fullName : 'Unknown'}</td>
          <td>${item ? item.name : 'Deleted item'}</td>
          <td>${r.quantity}</td>
          <td>${new Date(r.requestDate).toLocaleDateString()}</td>
          <td>${r.note || '—'}</td>
          <td class="text-right">
            <button class="btn btn-sm btn-success" onclick="decideRequest('${r.id}', 'approved')">Approve</button>
            <button class="btn btn-sm btn-danger" onclick="decideRequest('${r.id}', 'rejected')">Reject</button>
          </td>
        </tr>`;
    }).join('');
  }

  const all = Requests.all().sort((a, b) => new Date(b.requestDate) - new Date(a.requestDate));
  document.getElementById('allRequestsBody').innerHTML = all.map((r) => {
    const user = Users.byId(r.userId);
    const item = Items.byId(r.itemId);
    const decidedBy = r.decidedBy ? Users.byId(r.decidedBy) : null;
    return `
      <tr>
        <td>${user ? user.fullName : 'Unknown'}</td>
        <td>${item ? item.name : 'Deleted item'}</td>
        <td>${r.quantity}</td>
        <td><span class="badge status-${r.status}">${r.status}</span></td>
        <td>${decidedBy ? decidedBy.fullName : '—'}</td>
        <td>${new Date(r.requestDate).toLocaleDateString()}</td>
      </tr>`;
  }).join('') || '<tr><td colspan="6" class="empty-state">No requests yet.</td></tr>';
}

function decideRequest(requestId, status) {
  const request = Requests.byId(requestId);
  if (status === 'approved') {
    const item = Items.byId(request.itemId);
    const available = item.quantity - reservedQuantity(item.id);
    if (request.quantity > available) {
      alert('Not enough stock available to approve this request.');
      return;
    }
  }
  Requests.update(requestId, { status, decidedBy: currentUser.id, decisionDate: new Date().toISOString() });
  renderRequests();
  renderItemsTable();
  renderStats();
}

/* ---------- Users ---------- */
function renderUsersTable() {
  document.getElementById('usersBody').innerHTML = Users.all().map((u) => `
    <tr>
      <td>${u.fullName}</td>
      <td>${u.username}</td>
      <td><span class="badge role-${u.role}">${u.role}</span></td>
      <td class="text-right">
        ${u.id === currentUser.id
          ? '<span class="text-muted">You</span>'
          : `<button class="btn btn-sm btn-secondary" onclick="toggleRole('${u.id}')">Make ${u.role === 'admin' ? 'User' : 'Admin'}</button>
             <button class="btn btn-sm btn-danger" onclick="deleteUser('${u.id}')">Delete</button>`}
      </td>
    </tr>`).join('');
}

function toggleRole(userId) {
  const user = Users.byId(userId);
  Users.update(userId, { role: user.role === 'admin' ? 'user' : 'admin' });
  renderUsersTable();
  renderStats();
}

function deleteUser(userId) {
  const user = Users.byId(userId);
  if (user.role === 'admin' && Users.admins().length <= 1) {
    alert('You cannot delete the last remaining admin.');
    return;
  }
  if (!confirm(`Delete user "${user.fullName}"? Their request history will remain on record.`)) return;
  Users.remove(userId);
  renderUsersTable();
  renderStats();
}

function openUserModal() {
  document.getElementById('userForm').reset();
  document.getElementById('userModal').classList.add('open');
}

function saveUser(event) {
  event.preventDefault();
  const fullName = document.getElementById('userFullName').value.trim();
  const username = document.getElementById('userUsername').value.trim();
  const password = document.getElementById('userPassword').value;
  const role = document.getElementById('userRole').value;

  if (Users.byUsername(username)) {
    alert('That username is already taken.');
    return;
  }

  const rows = Users.all();
  rows.push({ id: generateId('usr'), fullName, username, password, role });
  writeTable(DB_KEYS.users, rows);

  closeModal('userModal');
  renderUsersTable();
  renderStats();
}
