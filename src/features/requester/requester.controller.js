const db = require('../../shared/db');

function renderBrowse(req, res) {
  const query = (req.query.q || '').trim().toLowerCase();
  const category = req.query.category || '';

  let items = db.getItems().filter((item) => item.status === 'available');

  if (query) {
    items = items.filter(
      (item) =>
        item.title.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query)
    );
  }

  if (category) {
    items = items.filter((item) => item.category === category);
  }

  res.render('requester/views/browse', {
    title: 'Browse Items — ReLife',
    pageCss: 'requester.css',
    items,
    query: req.query.q || '',
    category,
  });
}

function renderMyRequests(req, res) {
  const requests = db.getRequests();

  res.render('requester/views/my-requests', {
    title: 'My Requests — ReLife',
    pageCss: 'requester.css',
    requests,
  });
}

function submitRequest(req, res) {
  const { itemId } = req.params;
  const { message } = req.body;

  db.createRequest({
    itemId,
    requesterName: req.currentUser.name,
    message,
  });

  res.redirect('/requester/my-requests');
}

function parseSpecificItems(body) {
  const checked = Array.isArray(body.specificItems)
    ? body.specificItems
    : body.specificItems
    ? [body.specificItems]
    : [];

  const custom = (body.customItems || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return [...new Set([...checked, ...custom])];
}

function renderCategoryRequests(req, res) {
  const requesters = db.getRequesters();
  const selectedRequesterId = req.query.requesterId || 'all';
  const allRequests = db.getCategoryRequests();

  const categoryRequests =
    selectedRequesterId === 'all'
      ? allRequests
      : allRequests.filter((r) => r.requesterId === selectedRequesterId);

  res.render('requester/views/category-requests', {
    title: 'Request by Category — ReLife Mobile',
    pageCss: 'requester.css',
    requesters,
    selectedRequesterId,
    categoryRequests,
    openCount: categoryRequests.filter((r) => r.status === 'open').length,
    pausedCount: categoryRequests.filter((r) => r.status === 'paused').length,
    fulfilledCount: categoryRequests.filter((r) => r.status === 'fulfilled').length,
    activeTab: 'category-requests',
  });
}

function renderNewCategoryRequest(req, res) {
  res.render('requester/views/new-category-request', {
    title: 'Request Items by Category — ReLife Mobile',
    pageCss: 'requester.css',
    catalog: db.ITEM_CATALOG,
    requesters: db.getRequesters(),
    error: null,
    activeTab: 'new',
  });
}

function createCategoryRequest(req, res) {
  const {
    requesterId,
    customRequesterName,
    title,
    urgency,
    condition,
    location,
    notes,
  } = req.body;

  const categories = Array.isArray(req.body.categories)
    ? req.body.categories
    : req.body.categories
    ? [req.body.categories]
    : [];

  if (categories.length === 0) {
    return res.status(400).render('requester/views/new-category-request', {
      title: 'Request Items by Category — ReLife Mobile',
      pageCss: 'requester.css',
      catalog: db.ITEM_CATALOG,
      requesters: db.getRequesters(),
      error: 'Please choose at least one generic item category to request.',
      activeTab: 'new',
    });
  }

  const preset = db.getRequesterById(requesterId);
  const requesterName =
    requesterId === 'custom' && customRequesterName && customRequesterName.trim()
      ? customRequesterName.trim()
      : preset
      ? preset.name
      : req.currentUser.name;

  const resolvedLocation =
    location && location.trim()
      ? location.trim()
      : preset
      ? preset.location
      : '';

  db.createCategoryRequest({
    requesterId: preset ? preset.id : 'req-custom',
    requesterName,
    title,
    categories,
    specificItems: parseSpecificItems(req.body),
    urgency,
    condition,
    location: resolvedLocation,
    notes,
  });

  const redirectQuery = preset ? `?requesterId=${preset.id}` : '';
  res.redirect(`/requester/category-requests${redirectQuery}`);
}

function renderEditCategoryRequest(req, res) {
  const requestItem = db.getCategoryRequestById(req.params.id);
  if (!requestItem) {
    return res.redirect('/requester/category-requests');
  }

  res.render('requester/views/edit-category-request', {
    title: 'Edit Category Request — ReLife Mobile',
    pageCss: 'requester.css',
    catalog: db.ITEM_CATALOG,
    requestItem,
    error: null,
    activeTab: 'category-requests',
  });
}

function updateCategoryRequest(req, res) {
  const requestItem = db.getCategoryRequestById(req.params.id);
  if (!requestItem) {
    return res.redirect('/requester/category-requests');
  }

  const categories = Array.isArray(req.body.categories)
    ? req.body.categories
    : req.body.categories
    ? [req.body.categories]
    : [];

  if (categories.length === 0) {
    return res.status(400).render('requester/views/edit-category-request', {
      title: 'Edit Category Request — ReLife Mobile',
      pageCss: 'requester.css',
      catalog: db.ITEM_CATALOG,
      requestItem,
      error: 'Please keep at least one generic item category selected.',
      activeTab: 'category-requests',
    });
  }

  db.updateCategoryRequest(req.params.id, {
    title: (req.body.title || requestItem.title).trim(),
    categories,
    specificItems: parseSpecificItems(req.body),
    urgency: req.body.urgency || requestItem.urgency,
    condition: req.body.condition || requestItem.condition,
    location: (req.body.location || '').trim(),
    notes: (req.body.notes || '').trim(),
  });

  res.redirect('/requester/category-requests');
}

function changeCategoryRequestStatus(req, res) {
  const allowed = ['open', 'paused', 'fulfilled'];
  if (allowed.includes(req.body.status)) {
    db.setCategoryRequestStatus(req.params.id, req.body.status);
  }
  res.redirect('/requester/category-requests');
}

function removeCategoryRequest(req, res) {
  db.deleteCategoryRequest(req.params.id);
  res.redirect('/requester/category-requests');
}

module.exports = {
  renderBrowse,
  renderMyRequests,
  submitRequest,
  renderCategoryRequests,
  renderNewCategoryRequest,
  createCategoryRequest,
  renderEditCategoryRequest,
  updateCategoryRequest,
  changeCategoryRequestStatus,
  removeCategoryRequest,
};
