from django.urls import path
from .views import AskView, DocumentListCreateView, SessionView

urlpatterns = [
    path("ask/", AskView.as_view()),
    path("documents/", DocumentListCreateView.as_view()),
    path("session/", SessionView.as_view()),
]