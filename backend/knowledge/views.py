from rest_framework import status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Document
from .serializers import AskSerializer, DocumentSerializer
from .services.answer import answer_question
from .services.ingest import ingest_document


class AskView(APIView):
    def post(self, request):
        s = AskSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        result = answer_question(s.validated_data["question"], user=request.user)
        return Response(result)


class DocumentListCreateView(APIView):
    parser_classes = [MultiPartParser, FormParser]

    def get(self, request):
        docs = Document.objects.order_by("-uploaded_at")
        return Response(DocumentSerializer(docs, many=True, context={"request": request}).data)

    def post(self, request):
        s = DocumentSerializer(data=request.data, context={"request": request})
        s.is_valid(raise_exception=True)
        doc = s.save(uploaded_by=request.user if request.user.is_authenticated else None)
        try:
            ingest_document(doc)
        except Exception:
            pass  # status and error are already saved on the document
        doc.refresh_from_db()
        return Response(
            DocumentSerializer(doc, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )