import db from "./db.js";

const today = new Date();
function daysAgo(days) {
  const date = new Date(today);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

const seller = {
  business_name: "Rowan Digital Studio",
  email: "billing@rowan.example",
  address: "12 Mill Court, Dublin 8, Ireland",
};

const clients = [
  { id: 1, name: "Aoife Byrne", company: "Hearth & Oat Bakery",
    email: "aoife@hearthandoat.example", phone: "+353 89 011 0101",
    address: "24 Harbour Lane, Galway, Ireland" },
  { id: 2, name: "Daniel Chen", company: "Quayline Logistics",
    email: "daniel@quayline.example", phone: "+353 89 011 0102",
    address: "Unit 5, Dock Road, Cork, Ireland" },
  { id: 3, name: "Niamh Walsh", company: "Fernhill Architecture",
    email: "niamh@fernhill.example", phone: "+353 89 011 0103",
    address: "18 Linden Terrace, Dublin 6, Ireland" },
  { id: 4, name: "Samir Patel", company: "Westwater Kayaking",
    email: "samir@westwater.example", phone: "+353 89 011 0104",
    address: "7 Pier Walk, Westport, Co. Mayo, Ireland" },
];

// Project ID, client ID, name, hourly rate in cents, days since start and finish.
const projects = [
  [1, 1, "Online cake orders", 7500, 178, 126],
  [2, 1, "Bakery newsletter", 6500, 90, null],
  [3, 2, "Dispatch dashboard", 9500, 170, 95],
  [4, 2, "Carrier API integration", 10500, 67, null],
  [5, 3, "Portfolio redesign", 8500, 140, 72],
  [6, 3, "Accessibility improvements", 9000, 46, null],
  [7, 4, "Tour booking calendar", 8000, 112, 50],
  [8, 4, "Group booking portal", 8750, 32, null],
];

// Project ID, days since issue, stored status, and billable tasks in hours.
// Past-due sent invoices appear as overdue. Cancelled invoices represent voids.
const invoices = [
  [1, 165, "paid", [
    ["Cake customisation form", 8], ["Pickup slot validation", 3.5],
  ]],
  [3, 148, "paid", [
    ["Dispatch workflow interviews", 4], ["Route overview prototype", 12],
    ["Dispatcher feedback session", 1.5],
  ]],
  [1, 125, "paid", [
    ["Checkout integration", 9], ["Mobile checkout testing", 3], ["Staff training", 2],
  ]],
  [5, 116, "cancelled", [
    ["Portfolio layout concepts", 5], ["Image gallery prototype", 3],
  ]],
  [3, 94, "paid", [
    ["Live shipment filters", 10], ["CSV export", 4.5], ["Production deployment", 2],
  ]],
  [2, 80, "sent", [
    ["Responsive newsletter template", 5.5], ["Subscriber import", 2],
  ]],
  [5, 70, "paid", [
    ["Project gallery development", 14], ["Image optimisation", 4],
    ["Content migration", 6.5], ["Launch support", 2],
  ]],
  [7, 49, "sent", [
    ["Tour availability calendar", 12], ["Booking confirmation emails", 3],
    ["Capacity limit tests", 2.5],
  ]],
  [4, 24, "sent", [
    ["Carrier authentication setup", 4], ["Tracking event mapping", 8.5],
  ]],
  [6, 15, "sent", [
    ["Keyboard navigation audit", 4.5], ["Colour contrast fixes", 3],
  ]],
  [8, 5, "draft", [
    ["Group enquiry form", 6], ["Participant roster editor", 7.5],
  ]],
  [2, 1, "draft", [
    ["Seasonal campaign layout", 3], ["Email client compatibility testing", 1.5],
  ]],
];

const insertClient = db.prepare(`
  INSERT INTO clients (id, name, company, email, phone, address)
  VALUES (@id, @name, @company, @email, @phone, @address)
`);
const insertProject = db.prepare(`
  INSERT INTO projects (id, client_id, name, hourly_rate, status, start_date, end_date)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);
const insertInvoice = db.prepare(`
  INSERT INTO invoices (project_id, invoice_number, status, issue_date, due_date,
    paid_date, currency, payment_terms, seller_snapshot, client_snapshot)
  VALUES (?, ?, ?, ?, ?, ?, 'EUR', 'Net 30', ?, ?)
`);
const insertItem = db.prepare(`
  INSERT INTO invoice_line_items (invoice_id, description, quantity, unit_price, position)
  VALUES (?, ?, ?, ?, ?)
`);

const seed = db.transaction(() => {
  db.exec(`
    DELETE FROM invoice_line_items;
    DELETE FROM invoices;
    DELETE FROM projects;
    DELETE FROM clients;
  `);

  for (const client of clients) insertClient.run(client);
  for (const [id, clientId, name, rate, start, finish] of projects) {
    insertProject.run(id, clientId, name, rate,
      finish === null ? "active" : "completed",
      daysAgo(start), finish === null ? null : daysAgo(finish));
  }

  for (const [index, [projectId, age, status, tasks]] of invoices.entries()) {
    const [, clientId, , rate] = projects.find(([id]) => id === projectId);
    const client = clients.find(({ id }) => id === clientId);
    const draft = status === "draft";
    const { lastInsertRowid } = insertInvoice.run(
      projectId, `INV-${String(index + 1).padStart(4, "0")}`, status,
      daysAgo(age), daysAgo(age - 30),
      status === "paid" ? daysAgo(age - 10 - index) : null,
      draft ? null : JSON.stringify(seller),
      draft ? null : JSON.stringify(client),
    );
    for (const [position, [description, hours]] of tasks.entries()) {
      insertItem.run(lastInsertRowid, description, hours * 100, rate, position);
    }
  }
});

seed();
console.log("Seeded 4 clients, 8 projects and 12 invoices with line items.");
