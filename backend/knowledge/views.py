from django.contrib.auth import authenticate, login, logout
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.exceptions import APIException
from .models import Document
from .serializers import AskSerializer, DocumentSerializer
from .services.answer import answer_question
from .services.ingest import ingest_document

import logging

logger = logging.getLogger(__name__)

class LLMUnavailable(APIException):
    status_code = 503
    default_detail = "The AI service is busy. Please try again in a moment."

class AskView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        s = AskSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        try:
            result = answer_question(s.validated_data["question"], user=request.user)
        except Exception:
            logger.exception("answer_question failed")
            raise LLMUnavailable()
        return Response(result)


class DocumentListCreateView(APIView):
    parser_classes = [MultiPartParser, FormParser]

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAdminUser()]
        return [IsAuthenticated()]

    def get(self, request):
        docs = Document.objects.order_by("-uploaded_at")
        return Response(DocumentSerializer(docs, many=True, context={"request": request}).data)

    def post(self, request):
        s = DocumentSerializer(data=request.data, context={"request": request})
        s.is_valid(raise_exception=True)
        # New uploads start unapproved; an admin approves them deliberately
        doc = s.save(uploaded_by=request.user, is_approved=False)
        try:
            ingest_document(doc)
        except Exception:
            pass  # status and error are already saved on the document
        doc.refresh_from_db()
        return Response(
            DocumentSerializer(doc, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


@method_decorator(ensure_csrf_cookie, name="dispatch")
class SessionView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):  # also sets the CSRF cookie
        u = request.user
        return Response({
            "authenticated": u.is_authenticated,
            "username": u.username if u.is_authenticated else None,
            "is_staff": u.is_staff,
        })

    def post(self, request):
        user = authenticate(
            request,
            username=request.data.get("username"),
            password=request.data.get("password"),
        )
        if not user:
            return Response({"detail": "Invalid credentials"}, status=400)
        login(request, user)
        return Response({"username": user.username, "is_staff": user.is_staff})

    def delete(self, request):
        logout(request)
        return Response(status=204)