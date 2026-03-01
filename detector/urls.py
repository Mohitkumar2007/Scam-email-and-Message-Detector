from django.urls import path
from . import views

urlpatterns = [
    path('', views.index, name='index'),
    path('api/predict', views.api_predict, name='api_predict'),
    path('api/analyze', views.api_analyze, name='api_analyze'),
]
