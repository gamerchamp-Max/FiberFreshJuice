// top of app.js
const express = require('express');
const path = require('path');
const { db, init } = require('./db');

const app = express();
// ✅ use the host's provided port (falls back to 3000 locally)
const PORT = process.env.PORT || 3000;

// ...everything else stays the same...

// ✅ no HOST arg here
app.listen(PORT, () => {
  console.log(`FiberFresh Juice app listening on port ${PORT}`);
});

// app.js

const express = require('express');
const path = require('path');
const { db, init } = require('./db'); // lowdb setup

const app = express();
const PORT = 3000;
const HOST = '0.0.0.0'; // listen on all network interfaces

// Initialize lowdb before handling any routes
(async () => { await init(); })();

// In-memory store for assigning order numbers
let nextOrderNumber = 1;

// Middleware
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// ---------- Public Routes ---------- //

app.get('/', (req, res) => res.render('index'));  // Landing page
app.get('/order', (req, res) => res.render('order'));  // Order form
app.post('/order', (req, res) => {  // Submit order → Checkout
  const { fiberOption, quantity, addOn } = req.body;
  const orderNumber = nextOrderNumber++;
  res.render('checkout', { orderNumber, fiberOption, quantity, addOn });
});
app.post('/confirm', async (req, res) => {  // Confirm order → save to DB & thank-you
  const { name, address, phone, orderNumber, fiberOption, quantity, addOn } = req.body;
  await db.read();
  const newOrder = { orderNumber: Number(orderNumber), name, address, phone,
    fiberOption, quantity: Number(quantity), addOn: addOn === 'coaster',
    timestamp: Date.now() };
  db.data.orders.push(newOrder);
  await db.write();
  res.render('thankyou', { name, orderNumber: newOrder.orderNumber });
});
app.get('/about', (req, res) => res.render('about'));  // About page
app.get('/contact', (req, res) => res.render('contact'));  // Contact page

// ---------- Admin Routes ---------- //
app.get('/admin/orders', async (req, res) => {  // View active orders
  await db.read();
  res.render('admin', { orders: db.data.orders });
});
app.post('/admin/orders/:orderNumber/delete', async (req, res) => {  // Complete & delete
  const num = Number(req.params.orderNumber);
  await db.read();
  const index = db.data.orders.findIndex(o => o.orderNumber === num);
  if (index > -1) {
    const [order] = db.data.orders.splice(index, 1);
    order.completedAt = Date.now();
    db.data.history.push(order);
    await db.write();
  }
  res.redirect('/admin/orders');
});
app.get('/admin/history', async (req, res) => {  // View completed-orders history
  await db.read();
  const history = Array.isArray(db.data.history)
    ? db.data.history.slice().sort((a, b) => b.completedAt - a.completedAt)
    : [];
  res.render('history', { history });
});

// ---------- Start Server ---------- //
app.listen(PORT, HOST, () => {
  console.log(`FiberFresh Juice app listening at http://${HOST}:${PORT}`);
});
