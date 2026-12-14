from django.urls import path
from .views import (
    AskView,
    DocumentListCreateView,
    FeedbackView,
    InsightsView,
    SessionView,
)

urlpatterns = [
    path("ask/", AskView.as_view()),
    path("documents/", DocumentListCreateView.as_view()),
    path("session/", SessionView.as_view()),
    path("feedback/", FeedbackView.as_view()),
    path("insights/", InsightsView.as_view()),
]