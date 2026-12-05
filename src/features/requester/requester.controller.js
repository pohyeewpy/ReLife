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

module.exports = {
  renderBrowse,
  renderMyRequests,
  submitRequest,
};
