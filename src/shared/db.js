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

// --- Generic Category Item Requests (Additional Requester Feature) ---

const ITEM_CATALOG = [
  {
    id: 'furniture',
    name: 'Furniture',
    icon: '🛋️',
    suggestions: ['Sofa', 'Chairs', 'Dining Table', 'Study Desk', 'Bookshelf', 'Bed Frame', 'Cabinet'],
  },
  {
    id: 'clothes',
    name: 'Clean Clothes',
    icon: '👕',
    suggestions: ['Adult Clothing', "Children's Clothing", 'Winter Coats', 'Shoes', 'Uniforms'],
  },
  {
    id: 'appliances',
    name: 'Working Home Appliances',
    icon: '🔌',
    suggestions: ['Standing Fan', 'Rice Cooker', 'Microwave', 'Electric Kettle', 'Washing Machine', 'Refrigerator'],
  },
  {
    id: 'books',
    name: 'Books',
    icon: '📚',
    suggestions: ["Children's Storybooks", 'School Textbooks', 'Novels', 'Magazines', 'Activity Books'],
  },
  {
    id: 'toys',
    name: 'Toys',
    icon: '🧸',
    suggestions: ['Educational Toys', 'Board Games', 'Building Blocks', 'Plush Toys', 'Puzzles', 'Bicycles'],
  },
  {
    id: 'bedding',
    name: 'Bedding & Linens',
    icon: '🛏️',
    suggestions: ['Blankets', 'Bed Sheets', 'Pillows', 'Towels'],
  },
  {
    id: 'kitchenware',
    name: 'Kitchenware',
    icon: '🍽️',
    suggestions: ['Plates & Bowls', 'Pots & Pans', 'Cutlery Sets', 'Food Containers'],
  },
  {
    id: 'care',
    name: 'Care & Mobility Aids',
    icon: '♿',
    suggestions: ['Wheelchair', 'Walking Cane', 'Walker', 'First Aid Supplies'],
  },
];

function getRequesters() {
  return readStore().requesters || [];
}

function getRequesterById(id) {
  return getRequesters().find((r) => r.id === id);
}

function getCategoryRequests() {
  return readStore().categoryRequests || [];
}

function getCategoryRequestById(id) {
  return getCategoryRequests().find((r) => r.id === id);
}

function createCategoryRequest({
  requesterId,
  requesterName,
  title,
  categories,
  specificItems,
  urgency,
  condition,
  location,
  notes,
}) {
  const store = readStore();
  const normalizedCategories = Array.isArray(categories)
    ? categories.filter(Boolean)
    : categories
    ? [categories]
    : [];

  const normalizedSpecific = Array.isArray(specificItems)
    ? specificItems.map((s) => s.trim()).filter(Boolean)
    : [];

  const newReq = {
    id: `catreq-${Date.now()}`,
    requesterId: requesterId || 'req-custom',
    requesterName: (requesterName || 'Community Requester').trim(),
    title: (title || `${normalizedCategories.join(' & ')} Needed`).trim(),
    categories: normalizedCategories,
    specificItems: normalizedSpecific,
    urgency: urgency || 'Medium',
    condition: condition || 'Good / Working',
    location: (location || '').trim(),
    notes: (notes || '').trim(),
    status: 'open',
    createdAt: new Date().toISOString(),
  };

  store.categoryRequests = store.categoryRequests || [];
  store.categoryRequests.unshift(newReq);
  writeStore(store);
  return newReq;
}

function updateCategoryRequest(id, updates) {
  const store = readStore();
  const idx = (store.categoryRequests || []).findIndex((r) => r.id === id);
  if (idx === -1) return null;

  store.categoryRequests[idx] = {
    ...store.categoryRequests[idx],
    ...updates,
  };
  writeStore(store);
  return store.categoryRequests[idx];
}

function setCategoryRequestStatus(id, status) {
  const store = readStore();
  const req = (store.categoryRequests || []).find((r) => r.id === id);
  if (!req) return null;
  req.status = status;
  writeStore(store);
  return req;
}

function deleteCategoryRequest(id) {
  const store = readStore();
  store.categoryRequests = (store.categoryRequests || []).filter((r) => r.id !== id);
  writeStore(store);
}

module.exports = {
  getItems,
  getItemById,
  addItem,
  deleteItem,
  getRequests,
  createRequest,
  updateRequestStatus,
  ITEM_CATALOG,
  getRequesters,
  getRequesterById,
  getCategoryRequests,
  getCategoryRequestById,
  createCategoryRequest,
  updateCategoryRequest,
  setCategoryRequestStatus,
  deleteCategoryRequest,
};
