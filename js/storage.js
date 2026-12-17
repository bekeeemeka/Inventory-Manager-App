const DB_KEYS = {
  users: 'inv_users',
  categories: 'inv_categories',
  locations: 'inv_locations',
  items: 'inv_items',
  requests: 'inv_requests',
  seeded: 'inv_seeded_v1',
};

function readTable(key) {
  const raw = localStorage.getItem(key);
  return raw ? JSON.parse(raw) : [];
}

function writeTable(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

function generateId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function seedDatabase() {
  if (localStorage.getItem(DB_KEYS.seeded)) return;

  const categories = [
    { id: generateId('cat'), name: 'Laptops & Computers' },
    { id: generateId('cat'), name: 'Audio/Video Equipment' },
    { id: generateId('cat'), name: 'Office Supplies' },
    { id: generateId('cat'), name: 'Furniture' },
  ];
  writeTable(DB_KEYS.categories, categories);

  const locations = [
    { id: generateId('loc'), name: 'Main Storeroom' },
    { id: generateId('loc'), name: 'IT Office' },
    { id: generateId('loc'), name: 'Conference Room A' },
  ];
  writeTable(DB_KEYS.locations, locations);

  const users = [
    { id: generateId('usr'), username: 'admin', password: 'admin123', fullName: 'System Administrator', role: 'admin' },
    { id: generateId('usr'), username: 'jane', password: 'user123', fullName: 'Jane Cooper', role: 'user' },
  ];
  writeTable(DB_KEYS.users, users);

  const items = [
    { id: generateId('itm'), name: 'Dell Latitude Laptop', categoryId: categories[0].id, locationId: locations[1].id, quantity: 8, lowStockThreshold: 3, description: 'Standard-issue laptop for staff use.' },
    { id: generateId('itm'), name: 'HDMI Projector', categoryId: categories[1].id, locationId: locations[2].id, quantity: 2, lowStockThreshold: 1, description: 'Portable projector for presentations.' },
    { id: generateId('itm'), name: 'Wireless Mouse', categoryId: categories[0].id, locationId: locations[0].id, quantity: 15, lowStockThreshold: 5, description: 'Bluetooth mouse, spare stock.' },
    { id: generateId('itm'), name: 'A4 Paper Ream', categoryId: categories[2].id, locationId: locations[0].id, quantity: 4, lowStockThreshold: 5, description: '500-sheet ream of A4 printer paper.' },
    { id: generateId('itm'), name: 'Folding Chair', categoryId: categories[3].id, locationId: locations[0].id, quantity: 20, lowStockThreshold: 5, description: 'Stackable folding chair.' },
  ];
  writeTable(DB_KEYS.items, items);

  writeTable(DB_KEYS.requests, []);

  localStorage.setItem(DB_KEYS.seeded, 'true');
}

function resetDatabase() {
  Object.values(DB_KEYS).forEach((key) => localStorage.removeItem(key));
  localStorage.removeItem('inv_session');
  seedDatabase();
}

const Categories = {
  all: () => readTable(DB_KEYS.categories),
  byId: (id) => Categories.all().find((c) => c.id === id),
  add: (name) => {
    const rows = Categories.all();
    rows.push({ id: generateId('cat'), name });
    writeTable(DB_KEYS.categories, rows);
  },
  remove: (id) => writeTable(DB_KEYS.categories, Categories.all().filter((c) => c.id !== id)),
};

const Locations = {
  all: () => readTable(DB_KEYS.locations),
  byId: (id) => Locations.all().find((l) => l.id === id),
  add: (name) => {
    const rows = Locations.all();
    rows.push({ id: generateId('loc'), name });
    writeTable(DB_KEYS.locations, rows);
  },
  remove: (id) => writeTable(DB_KEYS.locations, Locations.all().filter((l) => l.id !== id)),
};

const Items = {
  all: () => readTable(DB_KEYS.items),
  byId: (id) => Items.all().find((i) => i.id === id),
  add: (item) => {
    const rows = Items.all();
    rows.push({ id: generateId('itm'), ...item });
    writeTable(DB_KEYS.items, rows);
  },
  update: (id, changes) => {
    const rows = Items.all().map((i) => (i.id === id ? { ...i, ...changes } : i));
    writeTable(DB_KEYS.items, rows);
  },
  remove: (id) => writeTable(DB_KEYS.items, Items.all().filter((i) => i.id !== id)),
  adjustQuantity: (id, delta) => {
    const item = Items.byId(id);
    if (!item) return;
    Items.update(id, { quantity: item.quantity + delta });
  },
};

const Users = {
  all: () => readTable(DB_KEYS.users),
  byId: (id) => Users.all().find((u) => u.id === id),
  byUsername: (username) => Users.all().find((u) => u.username.toLowerCase() === username.toLowerCase()),
  update: (id, changes) => {
    const rows = Users.all().map((u) => (u.id === id ? { ...u, ...changes } : u));
    writeTable(DB_KEYS.users, rows);
  },
  remove: (id) => writeTable(DB_KEYS.users, Users.all().filter((u) => u.id !== id)),
  admins: () => Users.all().filter((u) => u.role === 'admin'),
};

const Requests = {
  all: () => readTable(DB_KEYS.requests),
  byId: (id) => Requests.all().find((r) => r.id === id),
  byUser: (userId) => Requests.all().filter((r) => r.userId === userId),
  pending: () => Requests.all().filter((r) => r.status === 'pending'),
  active: () => Requests.all().filter((r) => r.status === 'approved'),
  add: (request) => {
    const rows = Requests.all();
    rows.push({ id: generateId('req'), status: 'pending', requestDate: new Date().toISOString(), ...request });
    writeTable(DB_KEYS.requests, rows);
  },
  update: (id, changes) => {
    const rows = Requests.all().map((r) => (r.id === id ? { ...r, ...changes } : r));
    writeTable(DB_KEYS.requests, rows);
  },
};
