const express = require('express');
const controller = require('./publisher.controller');

const router = express.Router();

// Pages (all prefixed with /publisher)
router.get('/', controller.renderDashboard);
router.get('/new', controller.renderNewItemForm);

// Actions
router.post('/items', controller.createItem);
router.post('/items/:id/delete', controller.removeItem);
router.post('/requests/:id/approve', controller.approveRequest);
router.post('/requests/:id/decline', controller.declineRequest);

module.exports = router;
