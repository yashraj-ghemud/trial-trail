const CACHE_NAME = 'rembish-v1';
const urlsToCache = [
  '/',
  '/employee/submit',
  '/employee/expenses',
  '/manager/queue',
  '/admin/dashboard',
  '/static/js/bundle.js',
  '/static/css/main.css',
  '/manifest.json'
];

// Install Service Worker
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Opened cache');
        return cache.addAll(urlsToCache);
      })
      .then(() => {
        console.log('Service Worker: Cached all files');
        self.skipWaiting();
      })
  );
});

// Activate Service Worker
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('Service Worker: Clearing old cache', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      console.log('Service Worker: Activated');
      return self.clients.claim();
    })
  );
});

// Fetch Event - Network first, falling back to cache
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Only cache GET requests to same origin
  if (request.method !== 'GET' || url.origin !== self.location.origin) {
    return event.respondWith(fetch(request));
  }

  // Don't cache API calls
  if (url.pathname.startsWith('/api/')) {
    return event.respondWith(fetch(request));
  }

  event.respondWith(
    caches.open(CACHE_NAME)
      .then((cache) => {
        return cache.match(request)
          .then((response) => {
            // Return cached version or fetch from network
            return response || fetch(request)
              .then((fetchResponse) => {
                // Cache successful network responses
                if (fetchResponse && fetchResponse.status === 200) {
                  cache.put(request, fetchResponse.clone());
                }
                return fetchResponse;
              })
              .catch(() => {
                // Return offline page if network fails
                return new Response(
                  '<!DOCTYPE html><html><head><title>Offline</title></head><body><h1>You are offline</h1><p>Please check your internet connection.</p></body></html>',
                  { status: 503, statusText: 'Service Unavailable' }
                );
              });
          });
      })
  );
});

// Background Sync for offline actions
self.addEventListener('sync', (event) => {
  if (event.tag === 'background-sync-expenses') {
    event.waitUntil(
      // Process queued expenses when back online
      processOfflineExpenses()
    );
  }
});

// Process offline expenses
async function processOfflineExpenses() {
  try {
    const offlineExpenses = await getOfflineExpenses();
    
    for (const expense of offlineExpenses) {
      try {
        // Try to submit the expense
        const response = await fetch('/api/expenses', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('rembish_token')}`
          },
          body: JSON.stringify(expense.data)
        });

        if (response.ok) {
          // Remove from offline storage if successful
          await removeOfflineExpense(expense.id);
          
          // Show notification
          self.registration.showNotification('Expense Submitted', {
            body: `Your expense "${expense.data.title}" has been submitted successfully.`,
            icon: '/icons/icon-96x96.png',
            tag: 'expense-submitted'
          });
        }
      } catch (error) {
        console.error('Failed to submit offline expense:', error);
      }
    }
  } catch (error) {
    console.error('Error processing offline expenses:', error);
  }
}

// Offline storage helpers
async function getOfflineExpenses() {
  return new Promise((resolve) => {
    const request = indexedDB.open('RembishOfflineDB', 1);
    request.onsuccess = (event) => {
      const db = event.target.result;
      const transaction = db.transaction(['expenses'], 'readonly');
      const store = transaction.objectStore('expenses');
      const getRequest = store.getAll();
      getRequest.onsuccess = (event) => {
        resolve(event.target.result || []);
      };
    };
  });
}

async function removeOfflineExpense(expenseId) {
  return new Promise((resolve) => {
    const request = indexedDB.open('RembishOfflineDB', 1);
    request.onsuccess = (event) => {
      const db = event.target.result;
      const transaction = db.transaction(['expenses'], 'readwrite');
      const store = transaction.objectStore('expenses');
      const deleteRequest = store.delete(expenseId);
      deleteRequest.onsuccess = () => resolve();
    };
  });
}

// Push notification handling
self.addEventListener('push', (event) => {
  const options = {
    body: event.data ? event.data.body : 'New notification',
    icon: '/icons/icon-96x96.png',
    badge: '/icons/icon-96x96.png',
    vibrate: [100, 50, 100],
    data: {
      dateOfArrival: Date.now(),
      primaryKey: 1
    }
  };

  event.waitUntil(
    self.registration.showNotification(event.data ? event.data.title : 'Rembish', options)
  );
});

// Notification click handling
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  
  // Open the app to the relevant page
  if (event.notification.data && event.notification.data.url) {
    event.waitUntil(
      clients.openWindow(event.notification.data.url)
    );
  } else {
    event.waitUntil(
      clients.openWindow('/')
    );
  }
});