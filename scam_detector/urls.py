from django.conf import settings
from django.conf.urls.static import static
from django.urls import path, include

from detector.admin_site import admin_site

urlpatterns = [
    path('admin/', admin_site.urls),
    path('', include('detector.urls')),
    path('app/', include('detector.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
