from django.conf import settings
from django.db import models
from pgvector.django import VectorField, HnswIndex


class Document(models.Model):
    class Category(models.TextChoices):
        POLICY = "policy", "Policy"
        PROCEDURE = "procedure", "Procedure"
        GUIDELINE = "guideline", "Guideline"
        MANUAL = "manual", "Manual"
        TECHNICAL = "technical", "Technical documentation"
        PROJECT = "project", "Project document"
        TRAINING = "training", "Training material"
        FAQ = "faq", "FAQ"
        OTHER = "other", "Other"

    class Access(models.TextChoices):
        PUBLIC = "public", "All staff"
        RESTRICTED = "restricted", "Restricted"

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        PROCESSING = "processing", "Processing"
        READY = "ready", "Ready"
        FAILED = "failed", "Failed"

    title = models.CharField(max_length=255)
    file = models.FileField(upload_to="documents/")
    category = models.CharField(max_length=20, choices=Category.choices, default=Category.OTHER)
    department = models.CharField(max_length=100, blank=True)
    version = models.CharField(max_length=50, blank=True)
    effective_date = models.DateField(null=True, blank=True)
    review_date = models.DateField(null=True, blank=True)
    access_level = models.CharField(max_length=20, choices=Access.choices, default=Access.PUBLIC)
    is_approved = models.BooleanField(default=False)
    processing_status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    processing_error = models.TextField(blank=True)
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL
    )
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.title} (v{self.version or '?'})"


class Chunk(models.Model):
    document = models.ForeignKey(Document, on_delete=models.CASCADE, related_name="chunks")
    chunk_index = models.PositiveIntegerField()
    content = models.TextField()
    page_number = models.PositiveIntegerField(null=True, blank=True)
    section_heading = models.CharField(max_length=255, blank=True)
    embedding = VectorField(dimensions=384, null=True, blank=True)

    class Meta:
        ordering = ["document", "chunk_index"]
        indexes = [
            HnswIndex(
                name="chunk_embedding_hnsw",
                fields=["embedding"],
                m=16,
                ef_construction=64,
                opclasses=["vector_cosine_ops"],
            )
        ]

    def __str__(self):
        return f"{self.document.title} - chunk {self.chunk_index}"