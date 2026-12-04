from django.contrib import admin
from .models import Document, Chunk


@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "version", "is_approved", "processing_status", "uploaded_at")
    list_filter = ("category", "is_approved", "processing_status", "access_level")
    search_fields = ("title", "department")


@admin.register(Chunk)
class ChunkAdmin(admin.ModelAdmin):
    list_display = ("document", "chunk_index", "page_number", "section_heading")
    list_filter = ("document",)