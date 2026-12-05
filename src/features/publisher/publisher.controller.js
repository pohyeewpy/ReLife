const db = require('../../shared/db');

function renderDashboard(req, res) {
  const items = db.getItems();
  const requests = db.getRequests();

  res.render('publisher/views/dashboard', {
    title: 'Publisher Dashboard — ReLife',
    pageCss: 'publisher.css',
    items,
    requests,
  });
}

function renderNewItemForm(req, res) {
  res.render('publisher/views/new-item', {
    title: 'Publish New Item — ReLife',
    pageCss: 'publisher.css',
    error: null,
  });
}

function createItem(req, res) {
  const { title, category, condition, location, description } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).render('publisher/views/new-item', {
      title: 'Publish New Item — ReLife',
      pageCss: 'publisher.css',
      error: 'Item title is required.',
    });
  }

  db.addItem({
    title,
    category,
    condition,
    location,
    description,
    publisherName: req.currentUser.name,
  });

  res.redirect('/publisher');
}

function removeItem(req, res) {
  db.deleteItem(req.params.id);
  res.redirect('/publisher');
}

function approveRequest(req, res) {
  db.updateRequestStatus(req.params.id, 'approved');
  res.redirect('/publisher');
}

function declineRequest(req, res) {
  db.updateRequestStatus(req.params.id, 'declined');
  res.redirect('/publisher');
}

module.exports = {
  renderDashboard,
  renderNewItemForm,
  createItem,
  removeItem,
  approveRequest,
  declineRequest,
};
