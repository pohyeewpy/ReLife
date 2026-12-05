const USERS = {
  publisher: {
    id: 'user-publisher-1',
    name: 'Alex (Publisher)',
    role: 'publisher',
  },
  requester: {
    id: 'user-requester-1',
    name: 'Sam (Requester)',
    role: 'requester',
  },
};

function parseCookies(cookieHeader = '') {
  return cookieHeader.split(';').reduce((acc, part) => {
    const [key, ...val] = part.trim().split('=');
    if (key) acc[key] = decodeURIComponent(val.join('='));
    return acc;
  }, {});
}

/**
 * Attaches `req.currentUser` and `res.locals.currentUser` so any route or view
 * knows whether the active user is a Publisher or Requester.
 * Replace this middleware with real authentication when ready.
 */
function roleMiddleware(req, res, next) {
  const cookies = parseCookies(req.headers.cookie);
  const role = cookies.relife_role === 'requester' ? 'requester' : 'publisher';

  req.currentUser = USERS[role];
  res.locals.currentUser = USERS[role];
  res.locals.currentPath = req.path;
  next();
}

module.exports = roleMiddleware;
