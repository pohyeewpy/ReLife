const express = require('express');
const controller = require('./requester.controller');

const router = express.Router();

// Pages (all prefixed with /requester)
router.get('/', controller.renderBrowse);
router.get('/my-requests', controller.renderMyRequests);

// Actions
router.post('/request/:itemId', controller.submitRequest);

// Additional Mobile Feature: Request items by generic categories
router.get('/category-requests', controller.renderCategoryRequests);
router.get('/category-requests/new', controller.renderNewCategoryRequest);
router.post('/category-requests', controller.createCategoryRequest);
router.get('/category-requests/:id/edit', controller.renderEditCategoryRequest);
router.post('/category-requests/:id/edit', controller.updateCategoryRequest);
router.post('/category-requests/:id/status', controller.changeCategoryRequestStatus);
router.post('/category-requests/:id/delete', controller.removeCategoryRequest);

module.exports = router;
