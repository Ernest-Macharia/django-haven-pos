import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
os.chdir(ROOT)

env_file = ROOT / '.env'
if env_file.exists():
    for entry in env_file.read_text().splitlines():
        entry = entry.strip()
        if entry and not entry.startswith('#') and '=' in entry:
            key, value = entry.split('=', 1)
            os.environ.setdefault(key.strip(), value.strip().strip('"\''))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')

if __name__ == '__main__':
    subprocess.run([sys.executable, 'manage.py', 'migrate', '--noinput'], check=True)
    if os.environ.get('DJANGO_DEBUG', '1') == '1':
        port = os.environ.get('PORT', '8000')
        os.execv(sys.executable, [sys.executable, 'manage.py', 'runserver', f'0.0.0.0:{port}'])
    os.execvp('gunicorn', ['gunicorn', 'backend.wsgi:application', '--bind', f"0.0.0.0:{os.environ.get('PORT', '8000')}", '--workers', os.environ.get('WEB_CONCURRENCY', '2'), '--timeout', '120'])
