const fs = require('fs');
const path = require('path');

const STORE_PATH = path.join(__dirname, '..', '..', 'data', 'store.json');

function readStore() {
  const raw = fs.readFileSync(STORE_PATH, 'utf-8');
  return JSON.parse(raw);
}

function writeStore(data) {
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

// --- Items API (used by both Publisher and Requester) ---

function getItems() {
  return readStore().items;
}

function getItemById(id) {
  return readStore().items.find((item) => item.id === id);
}

function addItem({ title, category, condition, location, description, publisherName }) {
  const store = readStore();
  const newItem = {
    id: `item-${Date.now()}`,
    title: title.trim(),
    category: category || 'Other',
    condition: condition || 'Good',
    location: (location || '').trim(),
    description: (description || '').trim(),
    publisherName: publisherName || 'Alex (Publisher)',
    status: 'available',
    createdAt: new Date().toISOString(),
  };
  store.items.unshift(newItem);
  writeStore(store);
  return newItem;
}

function deleteItem(id) {
  const store = readStore();
  store.items = store.items.filter((item) => item.id !== id);
  store.requests = store.requests.filter((req) => req.itemId !== id);
  writeStore(store);
}

// --- Requests API (used by both Requester and Publisher) ---

function getRequests() {
  const store = readStore();
  return store.requests.map((req) => {
    const item = store.items.find((i) => i.id === req.itemId);
    return { ...req, itemTitle: item ? item.title : 'Removed item' };
  });
}

function createRequest({ itemId, requesterName, message }) {
  const store = readStore();
  const item = store.items.find((i) => i.id === itemId);
  if (!item || item.status !== 'available') {
    return null;
  }

  const newRequest = {
    id: `req-${Date.now()}`,
    itemId,
    requesterName: requesterName || 'Sam (Requester)',
    message: (message || '').trim(),
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  store.requests.unshift(newRequest);
  writeStore(store);
  return newRequest;
}

function updateRequestStatus(requestId, status) {
  const store = readStore();
  const request = store.requests.find((r) => r.id === requestId);
  if (!request) return null;

  request.status = status;

  if (status === 'approved') {
    const item = store.items.find((i) => i.id === request.itemId);
    if (item) item.status = 'claimed';
  }

  writeStore(store);
  return request;
}

module.exports = {
  getItems,
  getItemById,
  addItem,
  deleteItem,
  getRequests,
  createRequest,
  updateRequestStatus,
};
