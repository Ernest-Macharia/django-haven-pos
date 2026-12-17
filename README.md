# Django Haven POS

A web-based hotel point of sale for staff and management. The React app provides food and beverage checkout, inventory, sales, team management, shift controls, settings, and printable receipts. The backend uses Django REST Framework and Django authentication, with SQLite for local development and PostgreSQL support through `DATABASE_URL`.

## Run locally

```sh
npm install
python3 -m pip install -r requirements.txt
npm run dev
```

`npm run dev` starts Vite and Django together. Open the URL printed by Vite. Django applies database migrations on start and uses `data/django.sqlite3` by default. Copy `.env.example` to `.env` and set `DATABASE_URL` to use PostgreSQL. Register a hotel from the sign-in screen to create its first Administrator. The app assigns the hotel a registration code during setup, but staff do not need it to sign in. Administrators create staff accounts from **Team** and share each staff member’s unique username and password. There is no public staff self-registration.

## Current prototype notes

- Sample products and the property name are demo content.
- Each hotel has a separate catalog, staff directory, sales history, shift, settings, and stock audit. The signed-in staff profile determines the hotel for every API request; clients cannot switch a request to another hotel's data. Usernames must be unique across hotels so sign-in can identify the correct hotel without asking for its code.
- Existing browser data is imported only into the migrated `HAVEN-LEGACY` hotel. New hotel accounts load their own server data and do not import the browser's old local storage.
- Tax is off by default. A hotel Administrator can enable it and set the hotel default rate in Settings before taking sales.
- Receipt printing uses the browser print dialog and includes an 80mm thermal receipt layout.
- Payment methods are manual records: cash, M-Pesa Till, or M-Pesa Mobile. Staff confirm receipt outside the app before selecting the method; no payment gateway or cash drawer is connected.
- Django sessions protect the API, and manager permissions are checked on the server. Use HTTPS and a production WSGI server before exposing the app outside a trusted development network.

## Sales, tax, and stock controls

- The POS catalog reads active products from Django. Changes in Django admin appear in open registers within 15 seconds, or when the register tab gets focus. Deleting a product removes it from the POS while historical receipt lines and stock movement names remain stored.
- The product photo selector includes standalone photos for the 30 requested menu names (24 foods and 6 drinks). Administrators can choose one while adding or editing an item. Photo source and license details are in `public/images/kenyan-menu/ATTRIBUTION.md`. These are photo choices; set each product's price and stock when adding it to the catalog.
- When tax is enabled, products can inherit the hotel default or use an item-specific rate (including 0%). The server recalculates tax and saves the rates and amounts with each sale. When tax is off, checkout and receipts omit tax.
- Managers can void or refund each completed sale once, with a required reason. Voids restock tracked items. Refunds ask whether items should return to stock. Cashier accounts cannot resolve sales.
- Stock changes require a reason and record the product, signed change, before/after balance, staff member, time, and related sale where applicable. Managers and supervisors can review the movement history.
- Receipt settings include business PIN, address, phone, and footer. These values are snapshotted when the sale is created so reprints keep the original receipt details.

## Database backups

For local SQLite, stop the app before copying `data/django.sqlite3` to a separate, access-controlled backup location. Restore by stopping the app, preserving a copy of the current database, replacing `data/django.sqlite3` with the backup, and starting the app again. For PostgreSQL, use `pg_dump` and `pg_restore` against the configured database. Store backups off the register device and periodically verify a restore on a separate database before relying on them.

See [DEPLOYMENT.md](DEPLOYMENT.md) for the production Render setup, required environment variables, and release checks.

## Before live use

Replace the demo catalog, confirm the hotel's applicable tax treatment and business details with its accountant, create individual staff accounts, and verify checkout and receipt printing on the actual counter computer and printer. Browser printing is implemented for 80 mm thermal paper; printer selection and paper feed still need a device check. This receipt workflow is not connected to eTIMS, a payment gateway, or a cash drawer.

## Staff permissions

Waiter, waitress, cashier, supervisor, and manager accounts can take sales but start without management permissions. An Administrator can grant specific catalog, delete, stock, refund, settings, staff, register, or all-sales permissions from **Team**. Permission checks are enforced by Django as well as the frontend. Product deletion is a soft delete: the item leaves the POS catalog, while historical sales and stock records are retained. The Django admin product screen is also limited to the signed-in hotel Administrator's products.
