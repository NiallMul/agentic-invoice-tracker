import db from "./db.js";

const migrate = db.transaction(() => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS clients (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL CHECK (trim(name) <> ''),
      email TEXT NOT NULL CHECK (trim(email) <> ''),
      company TEXT,
      phone TEXT,
      address TEXT,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) STRICT;

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY,
      client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
      name TEXT NOT NULL CHECK (trim(name) <> ''),
      description TEXT,
      status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'on_hold', 'completed', 'cancelled')),
      hourly_rate INTEGER CHECK (hourly_rate >= 0),
      start_date TEXT CHECK (start_date IS NULL OR date(start_date, '+0 days') IS start_date),
      end_date TEXT CHECK (end_date IS NULL OR date(end_date, '+0 days') IS end_date),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CHECK (end_date >= start_date)
    ) STRICT;

    CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY,
      project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE RESTRICT,
      invoice_number TEXT NOT NULL UNIQUE CHECK (trim(invoice_number) <> ''),
      status TEXT NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'sent', 'paid', 'cancelled')),
      issue_date TEXT NOT NULL CHECK (date(issue_date, '+0 days') IS issue_date),
      due_date TEXT NOT NULL CHECK (date(due_date, '+0 days') IS due_date),
      paid_date TEXT CHECK (paid_date IS NULL OR date(paid_date, '+0 days') IS paid_date),
      currency TEXT NOT NULL CHECK (trim(currency) <> ''),
      tax_rate INTEGER NOT NULL DEFAULT 0 CHECK (tax_rate >= 0),
      notes TEXT,
      payment_terms TEXT,
      seller_snapshot TEXT CHECK (seller_snapshot IS NULL OR json_valid(seller_snapshot)),
      client_snapshot TEXT CHECK (client_snapshot IS NULL OR json_valid(client_snapshot)),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CHECK (due_date >= issue_date),
      CHECK ((status = 'paid') = (paid_date IS NOT NULL))
    ) STRICT;

    CREATE TABLE IF NOT EXISTS invoice_line_items (
      id INTEGER PRIMARY KEY,
      invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
      description TEXT NOT NULL CHECK (trim(description) <> ''),
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
      position INTEGER NOT NULL CHECK (position >= 0),
      UNIQUE (invoice_id, position)
    ) STRICT;

    -- UNIQUE constraints already index invoice numbers and ordered line items.
    CREATE INDEX IF NOT EXISTS idx_clients_name ON clients(name);
    CREATE INDEX IF NOT EXISTS idx_projects_client_id ON projects(client_id);
    CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
    CREATE INDEX IF NOT EXISTS idx_invoices_project_id ON invoices(project_id);
    CREATE INDEX IF NOT EXISTS idx_invoices_status_due_date ON invoices(status, due_date);
    CREATE INDEX IF NOT EXISTS idx_invoices_issue_date ON invoices(issue_date);
  `);
});

migrate();
