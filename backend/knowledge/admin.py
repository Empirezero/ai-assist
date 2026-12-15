from django.contrib import admin
from .models import Document, Chunk, QueryLog, Feedback

@admin.register(QueryLog)
class QueryLogAdmin(admin.ModelAdmin):
    list_display = ("question", "user", "found", "top_score", "created_at")
    list_filter = ("found",)

@admin.register(Feedback)
class FeedbackAdmin(admin.ModelAdmin):
    list_display = ("query", "user", "rating", "issue", "resolved", "created_at")
    list_filter = ("rating", "issue", "resolved")


@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "version", "is_approved", "processing_status", "uploaded_at")
    list_filter = ("category", "is_approved", "processing_status", "access_level")
    search_fields = ("title", "department")


@admin.register(Chunk)
class ChunkAdmin(admin.ModelAdmin):
    list_display = ("document", "chunk_index", "page_number", "section_heading")
    list_filter = ("document",)

@admin.action(description="Re-queue for indexing")
def requeue(modeladmin, request, queryset):
    queryset.update(processing_status=Document.Status.PENDING, processing_error="")

# add to DocumentAdmin:
    actions = [requeue]

