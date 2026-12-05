const express = require('express');
const controller = require('./requester.controller');

const router = express.Router();

// Pages (all prefixed with /requester)
router.get('/', controller.renderBrowse);
router.get('/my-requests', controller.renderMyRequests);

// Actions
router.post('/request/:itemId', controller.submitRequest);

module.exports = router;
