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
    port = os.environ.get('PORT', '8000')
    subprocess.run([sys.executable, 'manage.py', 'runserver', f'0.0.0.0:{port}'], check=True)
