from django.contrib import admin
from django.http import FileResponse, Http404
from django.urls import include, path, re_path
from pathlib import Path

DIST_INDEX = Path(__file__).resolve().parent.parent / 'dist' / 'index.html'


def frontend(request):
    if not DIST_INDEX.is_file():
        raise Http404('Frontend build not found. Run npm run build.')
    return FileResponse(DIST_INDEX.open('rb'), content_type='text/html; charset=utf-8')

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include('pos.urls')),
    re_path(r'^(?!api/|admin/|static/).*$', frontend),
]
