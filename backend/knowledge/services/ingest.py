from django.db import transaction

from knowledge.models import Chunk, Document
from .chunking import chunk_segments
from .embeddings import embed_texts
from .extraction import extract, ExtractionError


def ingest_document(document: Document) -> int:
    document.processing_status = Document.Status.PROCESSING
    document.processing_error = ""
    document.save(update_fields=["processing_status", "processing_error"])

    try:
        segments = extract(document.file.path)
        chunks = chunk_segments(segments)
        if not chunks:
            raise ExtractionError("No text could be chunked from this document.")
        vectors = embed_texts([c.content for c in chunks])

        with transaction.atomic():
            document.chunks.all().delete()  # makes re-processing safe
            Chunk.objects.bulk_create([
                Chunk(
                    document=document,
                    chunk_index=c.index,
                    content=c.content,
                    page_number=c.page,
                    section_heading=c.heading,
                    embedding=v,
                )
                for c, v in zip(chunks, vectors)
            ])
        document.processing_status = Document.Status.READY
        document.save(update_fields=["processing_status"])
        return len(chunks)

    except Exception as exc:
        document.processing_status = Document.Status.FAILED
        document.processing_error = str(exc)[:1000]
        document.save(update_fields=["processing_status", "processing_error"])
        raise