// db.js
const { Low } = require('lowdb');
const { JSONFile } = require('lowdb/node');
const path = require('path');

const file = path.join(__dirname, 'orders.json');
const adapter = new JSONFile(file);

// defaultData only applies when file is brand-new
const defaultData = { orders: [], history: [] };
const db = new Low(adapter, defaultData);

async function init() {
  await db.read();

  // Ensure both arrays exist even if orders.json pre-dates adding history
  db.data ||= {};
  db.data.orders ||= [];
  db.data.history ||= [];

  await db.write();
}

module.exports = { db, init };
