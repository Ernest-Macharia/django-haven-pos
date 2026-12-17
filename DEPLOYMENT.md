# Production deployment

This project is configured to run as one Django web service. Django serves the built React app and static images; Gunicorn serves Django; PostgreSQL stores live hotel data.

## Render setup

The repository includes `render.yaml`. In Render, create a Blueprint from the private GitHub repository and review its resource and billing summary before applying it. It requests a paid web service and paid PostgreSQL in Singapore, and generates the Django secret on Render. Current list prices for those minimum plans are $7/month for web compute and $6/month for PostgreSQL compute, before any applicable database storage charges or taxes. Confirm the live total in Render before applying.

Do not use Render's free database for live sales: free databases expire and have no backups. Paid PostgreSQL has point-in-time recovery, with the recovery window set by the Render workspace plan. Export logical backups periodically and retain copies outside Render.

If configuring a service manually, use these commands:

   - Build: `npm ci && npm run build && pip install -r requirements.txt && python manage.py collectstatic --noinput`
   - Pre-deploy: `python manage.py migrate --noinput`
   - Start: `gunicorn backend.wsgi:application --bind 0.0.0.0:$PORT --workers 2 --timeout 120`

   Keep the database and service in the same Render region.
2. The Blueprint sets `DJANGO_DEBUG=0`, generates `DJANGO_SECRET_KEY`, and connects `DATABASE_URL` over Render's internal network. Render's hostname is used for allowed hosts and CSRF automatically.
3. Wait for a successful deploy, open `/api/health`, then register the first hotel and administrator. Create staff accounts from the administrator account. Do not copy the local SQLite database into production.
4. Set and test database backups before accepting sales. Export a backup from Render or use `pg_dump` to storage outside the database service; restore it into a separate database and verify that sales, users, products, and stock movements are present.

For a manual environment setup, add:

   - `DATABASE_URL`: Render's **internal** PostgreSQL URL.
   - `DJANGO_DEBUG`: `0`.
   - `DJANGO_SECRET_KEY`: a long, unique random secret, stored only in Render's environment settings.
   - `DJANGO_ALLOWED_HOSTS`: the deployed hostname, without `https://` (for example, `django-haven-pos.onrender.com`).
   - `DJANGO_CSRF_TRUSTED_ORIGINS`: the deployed HTTPS origin (for example, `https://django-haven-pos.onrender.com`).

## Release checks

- Run `python manage.py test pos` and `npm run build` before each release.
- After deploying, test a small sale, receipt reprint, manager-only adjustment/refund, and a cashier-denied action using test accounts before loading real inventory.
- On the counter computer, print to the target 80 mm printer. Confirm destination selection, paper width, margins, item wrapping, totals, and paper feed. Browser print preview is not proof of hardware compatibility.
- Keep a current export and document a restore procedure. A small order database still contains financial and staff records that need protection and recovery.
