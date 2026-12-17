# Production deployment

This project is configured to run as one Django web service. Django serves the built React app and static images; Gunicorn serves Django; PostgreSQL stores live hotel data.

## Render setup

The repository includes `render.yaml`, currently set to Render's free web and PostgreSQL plans for trial use. In Render, create a Blueprint from the private GitHub repository and review the resource summary before applying it. It generates the Django secret on Render and connects the service to PostgreSQL in Singapore.

**Use this free deployment for testing only. Do not rely on it for live sales or stock records.** The free web service sleeps after 15 minutes idle and can take about a minute to wake. Its local files disappear on restart. The free PostgreSQL database is limited to 1 GB, expires 30 days after creation, has no backups, and is deleted after a 14-day post-expiration grace period if it is not upgraded. Export anything you need to keep before upgrading. [Render free-tier limits](https://render.com/docs/free)

Before live use, upgrade both the web service and database to paid plans, then configure and verify backups. Paid PostgreSQL supports point-in-time recovery; its recovery window depends on the Render workspace plan. Also keep downloadable database exports outside Render.

If configuring a service manually, use these commands:

   - Build: `npm ci && npm run build && pip install -r requirements.txt && python manage.py collectstatic --noinput`
   - Start: `python manage.py migrate --noinput && gunicorn backend.wsgi:application --bind 0.0.0.0:$PORT --workers 2 --timeout 120`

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

## Create a platform superuser on Render

The hotel registration flow creates a hotel Administrator, not a Django superuser. To see every registered hotel in `/admin/`, use a separate platform superuser. The Render start command runs `bootstrap_platform_superuser` after migrations. It does nothing unless temporary bootstrap values are present, and it never changes an existing account.

1. In Render, open the `django-haven-pos` web service and go to **Environment**.
2. Add `PLATFORM_SUPERUSER_USERNAME`, optional `PLATFORM_SUPERUSER_EMAIL`, and `PLATFORM_SUPERUSER_PASSWORD`. Use a unique username and a strong password of at least 16 characters. Enter values only in Render's environment form; do not put them in Git or send them in chat.
3. Save changes. Render restarts the service. In **Logs**, confirm `Created platform superuser` appears and the service returns to **Live**.
4. Remove all `PLATFORM_SUPERUSER_*` variables from the service environment and save again. This restarts the service and removes the temporary password from its environment.
5. Sign in at `/admin/` with the newly created platform account. Its **Hotels** section can list all tenants. Keep this account for platform administration; hotel staff should continue using their own hotel Administrator accounts.
