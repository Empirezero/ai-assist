from pgvector.django import CosineDistance

from knowledge.models import Chunk, Document
from .embeddings import embed_query


def search_chunks(query: str, user=None, top_k: int = 5, min_score: float = 0.2):
    q_vec = embed_query(query)

    qs = Chunk.objects.filter(
        document__is_approved=True,
        document__processing_status=Document.Status.READY,
        embedding__isnull=False,
    )
    # Permission filter happens BEFORE ranking
    if user is None or not getattr(user, "is_authenticated", False) or not user.is_staff:
        qs = qs.filter(document__access_level=Document.Access.PUBLIC)
    elif not user.is_staff:
        qs = qs.filter(document__access_level=Document.Access.PUBLIC)
    # staff users see everything that is approved and ready
    qs = (
        qs.select_related("document")
        .annotate(distance=CosineDistance("embedding", q_vec))
        .order_by("distance")[:top_k]
    )
    results = []
    for c in qs:
        score = round(1 - float(c.distance), 3)
        if score >= min_score:
            results.append({"chunk": c, "score": score})
    return results