from django.urls import path
from .views import AskView, DocumentListCreateView

urlpatterns = [
    path("ask/", AskView.as_view()),
    path("documents/", DocumentListCreateView.as_view()),
]