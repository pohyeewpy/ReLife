# ReLife — Node.js Collaborative Template

A modular **Node.js + Express + EJS** starter template designed for **2 developers** working on separate features (**Publisher** and **Requester**) without stepping on each other's files.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser. Use the **Acting as: Publisher / Requester** toggle in the top bar to switch between the two user roles.

---

## Project Structure & Ownership

```
relife/
├── data/
│   └── store.json                    # Shared JSON storage (swap for DB later)
├── public/
│   ├── css/
│   │   ├── main.css                  # Shared styles & layout
│   │   ├── publisher.css             # Dev 1 styles
│   │   └── requester.css             # Dev 2 styles
│   └── js/main.js
└── src/
    ├── server.js                     # App entry point
    ├── app.js                        # Mounts feature routers
    ├── shared/
    │   ├── db.js                     # Shared data functions (items & requests)
    │   ├── middleware/
    │   │   └── roleMiddleware.js     # Demo role switcher (Publisher/Requester)
    │   └── views/
    │       ├── partials/             # Shared head, navbar, footer
    │       ├── home.ejs
    │       └── 404.ejs
    └── features/
        ├── publisher/                # <-- Developer 1 works here
        │   ├── publisher.routes.js
        │   ├── publisher.controller.js
        │   └── views/
        │       ├── dashboard.ejs
        │       └── new-item.ejs
        └── requester/                # <-- Developer 2 works here
            ├── requester.routes.js
            ├── requester.controller.js
            └── views/
                ├── browse.ejs
                └── my-requests.ejs
```

---

## How to Add a New Page (Without Merge Conflicts)

Each developer only needs to edit files inside their own feature folder:

1. **Create your view** inside your feature's `views/` folder, e.g.:
   - Dev 1: `src/features/publisher/views/item-history.ejs`
   - Dev 2: `src/features/requester/views/saved-items.ejs`
   Start it with `<%- include('partials/head') %>` and end with `<%- include('partials/footer') %>` to reuse the shared navbar and layout.

2. **Add a controller handler** in `publisher.controller.js` or `requester.controller.js`:
   ```js
   function renderSavedItems(req, res) {
     res.render('requester/views/saved-items', {
       title: 'Saved Items — ReLife',
       pageCss: 'requester.css',
     });
   }
   ```

3. **Register the route** in `publisher.routes.js` or `requester.routes.js`:
   ```js
   router.get('/saved', controller.renderSavedItems);
   ```
   That page is now live at `/requester/saved` without touching `app.js`!

---

## Recommended Git Workflow for 2 Developers

- Keep `main` always working.
- Dev 1 works on a branch like `feature/publisher-...`
- Dev 2 works on a branch like `feature/requester-...`
- Only coordinate when modifying files in `src/shared/` (like `db.js` or `navbar.ejs`).
