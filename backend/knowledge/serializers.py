from rest_framework import serializers
from .models import Document


class DocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Document
        fields = [
            "id", "title", "file", "category", "department", "version",
            "effective_date", "review_date", "access_level", "is_approved",
            "processing_status", "processing_error", "uploaded_at",
        ]
        read_only_fields = ["processing_status", "processing_error", "uploaded_at"]


class AskSerializer(serializers.Serializer):
    question = serializers.CharField(max_length=1000)