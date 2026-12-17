let currentUser = null;

document.addEventListener('DOMContentLoaded', () => {
  currentUser = requireLogin();
  if (!currentUser) return;
  document.getElementById('welcomeText').textContent = `${currentUser.fullName} (${currentUser.username})`;
  populateCategoryFilter();
  renderItems();
  renderMyRequests();
});

function populateCategoryFilter() {
  const select = document.getElementById('categoryFilter');
  select.innerHTML = '<option value="">All categories</option>' +
    Categories.all().map((c) => `<option value="${c.id}">${c.name}</option>`).join('');
}

function availableQuantity(itemId) {
  const item = Items.byId(itemId);
  if (!item) return 0;
  const reserved = Requests.all()
    .filter((r) => r.itemId === itemId && r.status === 'approved')
    .reduce((sum, r) => sum + r.quantity, 0);
  return item.quantity - reserved;
}

function renderItems() {
  const search = document.getElementById('searchInput').value.trim().toLowerCase();
  const categoryId = document.getElementById('categoryFilter').value;
  const grid = document.getElementById('itemGrid');

  const items = Items.all().filter((item) => {
    const matchesSearch = !search || item.name.toLowerCase().includes(search);
    const matchesCategory = !categoryId || item.categoryId === categoryId;
    return matchesSearch && matchesCategory;
  });

  if (items.length === 0) {
    grid.innerHTML = '<div class="empty-state">No items match your search.</div>';
    return;
  }

  grid.innerHTML = items.map((item) => {
    const available = availableQuantity(item.id);
    const category = Categories.byId(item.categoryId);
    const location = Locations.byId(item.locationId);
    return `
      <div class="item-card">
        <h3>${item.name}</h3>
        <div class="meta">${category ? category.name : '—'} · ${location ? location.name : '—'}</div>
        <div class="desc">${item.description || ''}</div>
        <div class="qty-row">
          <span class="${available <= 0 ? 'text-muted' : ''}">${available} available</span>
          <button class="btn btn-sm" ${available <= 0 ? 'disabled' : ''} onclick="openRequestModal('${item.id}')">Request</button>
        </div>
      </div>`;
  }).join('');
}

function openRequestModal(itemId) {
  const item = Items.byId(itemId);
  document.getElementById('requestItemId').value = itemId;
  document.getElementById('requestItemName').textContent = item.name;
  document.getElementById('requestQty').max = availableQuantity(itemId);
  document.getElementById('requestQty').value = 1;
  document.getElementById('requestNote').value = '';
  document.getElementById('requestModal').classList.add('open');
}

function closeModal() {
  document.getElementById('requestModal').classList.remove('open');
}

function submitRequest(event) {
  event.preventDefault();
  const itemId = document.getElementById('requestItemId').value;
  const qty = parseInt(document.getElementById('requestQty').value, 10);
  const note = document.getElementById('requestNote').value.trim();
  const available = availableQuantity(itemId);

  if (qty < 1 || qty > available) {
    alert(`Please choose a quantity between 1 and ${available}.`);
    return;
  }

  Requests.add({ itemId, userId: currentUser.id, quantity: qty, note });
  closeModal();
  renderItems();
  renderMyRequests();
}

function renderMyRequests() {
  const rows = Requests.byUser(currentUser.id).sort((a, b) => new Date(b.requestDate) - new Date(a.requestDate));
  const body = document.getElementById('myRequestsBody');
  const empty = document.getElementById('myRequestsEmpty');

  if (rows.length === 0) {
    body.innerHTML = '';
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';

  body.innerHTML = rows.map((r) => {
    const item = Items.byId(r.itemId);
    const decidedBy = r.decidedBy ? Users.byId(r.decidedBy) : null;
    const canReturn = r.status === 'approved';
    return `
      <tr>
        <td>${item ? item.name : 'Deleted item'}</td>
        <td>${r.quantity}</td>
        <td>${new Date(r.requestDate).toLocaleDateString()}</td>
        <td><span class="badge status-${r.status}">${r.status}</span></td>
        <td>${decidedBy ? decidedBy.fullName : '—'}</td>
        <td class="text-right">${canReturn ? `<button class="btn btn-sm btn-secondary" onclick="returnItem('${r.id}')">Return</button>` : ''}</td>
      </tr>`;
  }).join('');
}

function returnItem(requestId) {
  Requests.update(requestId, { status: 'returned', returnDate: new Date().toISOString() });
  renderItems();
  renderMyRequests();
}
