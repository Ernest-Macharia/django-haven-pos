# Production deployment

This project is configured to run as one Django web service. Django serves the built React app and static images; Gunicorn serves Django; PostgreSQL stores live hotel data.

## Render setup

1. Create a **paid** Render PostgreSQL database and a **paid** Render web service connected to this private GitHub repository. Do not use Render's free database for live sales: free databases expire and have no backups. Choose plans and backup retention in Render after reviewing current prices.
2. Use these commands for the web service:

   - Build: `npm ci && npm run build && pip install -r requirements.txt && python manage.py collectstatic --noinput`
   - Start: `python server/app.py`

   The start script applies migrations and starts Gunicorn. Keep the database and service in the same Render region.
3. Add environment variables to the web service:

   - `DATABASE_URL`: Render's **internal** PostgreSQL URL.
   - `DJANGO_DEBUG`: `0`.
   - `DJANGO_SECRET_KEY`: a long, unique random secret, stored only in Render's environment settings.
   - `DJANGO_ALLOWED_HOSTS`: the deployed hostname, without `https://` (for example, `django-haven-pos.onrender.com`).
   - `DJANGO_CSRF_TRUSTED_ORIGINS`: the deployed HTTPS origin (for example, `https://django-haven-pos.onrender.com`).
4. Wait for a successful deploy, open `/api/health`, then register the first hotel and administrator. Create staff accounts from the administrator account. Do not copy the local SQLite database into production.
5. Set and test database backups before accepting sales. Schedule a `pg_dump` to storage outside the database service, or enable a managed backup plan; then restore it into a separate database and verify that sales, users, products, and stock movements are present.

## Release checks

- Run `python manage.py test pos` and `npm run build` before each release.
- After deploying, test a small sale, receipt reprint, manager-only adjustment/refund, and a cashier-denied action using test accounts before loading real inventory.
- On the counter computer, print to the target 80 mm printer. Confirm destination selection, paper width, margins, item wrapping, totals, and paper feed. Browser print preview is not proof of hardware compatibility.
- Keep a current export and document a restore procedure. A small order database still contains financial and staff records that need protection and recovery.
