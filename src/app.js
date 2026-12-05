const path = require('path');
const express = require('express');
const db = require('./shared/db');
const roleMiddleware = require('./shared/middleware/roleMiddleware');

// Feature routers (each developer owns their own feature folder)
const publisherRoutes = require('./features/publisher/publisher.routes');
const requesterRoutes = require('./features/requester/requester.routes');

const app = express();

// View engine setup: shared views + feature views
app.set('view engine', 'ejs');
app.set('views', [
  path.join(__dirname, 'shared', 'views'),
  path.join(__dirname, 'features'),
]);

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use(roleMiddleware);

// Shared home page
app.get('/', (req, res) => {
  const availableItems = db.getItems().filter((item) => item.status === 'available');
  const requests = db.getRequests();
  res.render('home', {
    title: 'ReLife — Give Items a Second Life',
    pageCss: 'home.css',
    items: availableItems.slice(0, 4),
    requests: requests.slice(0, 4),
  });
});

// Switch active demo role (publisher <-> requester)
app.get('/switch-role/:role', (req, res) => {
  const { role } = req.params;
  if (role === 'publisher' || role === 'requester') {
    res.setHeader('Set-Cookie', `relife_role=${role}; Path=/; HttpOnly; SameSite=Lax`);
  }
  const backUrl = req.get('Referer') || (role === 'publisher' ? '/publisher' : '/requester');
  res.redirect(backUrl);
});

// Mount feature routes
// Developer 1 (Publisher): edit files in src/features/publisher/
app.use('/publisher', publisherRoutes);

// Developer 2 (Requester): edit files in src/features/requester/
app.use('/requester', requesterRoutes);

// 404 fallback
app.use((req, res) => {
  res.status(404).render('404', {
    title: 'Page Not Found — ReLife',
    pageCss: null,
  });
});

module.exports = app;
