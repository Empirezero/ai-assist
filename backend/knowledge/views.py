import logging
from collections import Counter

from django.contrib.auth import authenticate, login, logout
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import status
from rest_framework.exceptions import APIException
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Document, Feedback, QueryLog
from .serializers import AskSerializer, DocumentSerializer
from .services.answer import answer_question
from .services.ingest import ingest_document

logger = logging.getLogger(__name__)


class LLMUnavailable(APIException):
    status_code = 503
    default_detail = "The AI service is busy. Please try again in a moment."


class AskView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        s = AskSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        question = s.validated_data["question"]
        try:
            result = answer_question(question, user=request.user)
        except Exception:
            logger.exception("answer_question failed")
            raise LLMUnavailable()

        sources = result.get("sources", [])
        scores = [x["score"] for x in sources]
        log = QueryLog.objects.create(
            user=request.user,
            question=question,
            answer=result["answer"],
            found=result.get("found", bool(sources)),
            top_score=max(scores) if scores else None,
            document_ids=sorted({x["document_id"] for x in sources if "document_id" in x}),
        )
        result["query_id"] = log.id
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
            logger.exception("ingest failed for document %s", doc.pk)  # status/error already saved on the document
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


class FeedbackView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        rating = request.data.get("rating")
        if rating not in (1, -1):
            return Response({"detail": "rating must be 1 or -1"}, status=400)
        try:
            query = QueryLog.objects.get(pk=request.data.get("query_id"), user=request.user)
        except (QueryLog.DoesNotExist, ValueError, TypeError):
            return Response({"detail": "Unknown question"}, status=404)
        issue = request.data.get("issue", "")
        if issue not in Feedback.Issue.values:
            issue = ""
        Feedback.objects.update_or_create(
            query=query,
            user=request.user,
            defaults={
                "rating": rating,
                "issue": issue,
                "comment": str(request.data.get("comment", ""))[:1000],
            },
        )
        return Response({"ok": True})


class InsightsView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        logs = QueryLog.objects.all()
        total = logs.count()
        unanswered = logs.filter(found=False)
        unanswered_count = unanswered.count()
        bad = Feedback.objects.filter(rating=-1, resolved=False).select_related("query")[:30]

        usage = Counter()
        for ids in logs.values_list("document_ids", flat=True)[:500]:
            usage.update(ids)
        titles = dict(Document.objects.filter(pk__in=usage).values_list("id", "title"))

        return Response({
            "total_questions": total,
            "answered": total - unanswered_count,
            "unanswered_count": unanswered_count,
            "helpful": Feedback.objects.filter(rating=1).count(),
            "not_helpful": Feedback.objects.filter(rating=-1).count(),
            "unanswered": [
                {"question": q.question, "date": q.created_at.date()}
                for q in unanswered[:30]
            ],
            "flagged": [
                {
                    "question": f.query.question,
                    "answer": f.query.answer[:300],
                    "issue": f.issue,
                    "comment": f.comment,
                    "date": f.created_at.date(),
                }
                for f in bad
            ],
            "top_documents": [
                {"title": titles.get(i, f"#{i}"), "count": n}
                for i, n in usage.most_common(5)
            ],
        })