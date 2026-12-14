from django.contrib.postgres.search import SearchQuery, SearchRank, SearchVector
from pgvector.django import CosineDistance

from knowledge.models import Chunk, Document
from .embeddings import embed_query

RRF_K = 60            # standard RRF constant
CANDIDATES = 20       # how many each method contributes
MIN_VECTOR_SCORE = 0.2


def _allowed_chunks(user):
    qs = Chunk.objects.filter(
        document__is_approved=True,
        document__processing_status=Document.Status.READY,
        embedding__isnull=False,
    )
    # Permission filter happens BEFORE any ranking
    if user is None or not getattr(user, "is_authenticated", False) or not user.is_staff:
        qs = qs.filter(document__access_level=Document.Access.PUBLIC)
    return qs


def search_chunks(query: str, user=None, top_k: int = 5, min_score: float = MIN_VECTOR_SCORE):
    q_vec = embed_query(query)
    base = _allowed_chunks(user)

    # 1) semantic ranking
    vector_hits = list(
        base.annotate(distance=CosineDistance("embedding", q_vec))
        .order_by("distance")[:CANDIDATES]
    )
    vec_score = {c.id: round(1 - float(c.distance), 3) for c in vector_hits}

    # 2) keyword ranking (full-text; 'websearch' syntax is forgiving)
    sq = SearchQuery(query, config="english", search_type="websearch")
    keyword_hits = list(
        base.annotate(rank=SearchRank(SearchVector("content", config="english"), sq))
        .filter(rank__gt=0)
        .order_by("-rank")[:CANDIDATES]
    )

    # 3) fuse the two rankings
    fused, chunks = {}, {}
    for pos, c in enumerate(vector_hits):
        fused[c.id] = fused.get(c.id, 0) + 1 / (RRF_K + pos + 1)
        chunks[c.id] = c
    for pos, c in enumerate(keyword_hits):
        fused[c.id] = fused.get(c.id, 0) + 1 / (RRF_K + pos + 1)
        chunks.setdefault(c.id, c)

    # Relevance gate: nothing semantically close AND no keyword match -> "not found"
    if not keyword_hits and (not vector_hits or max(vec_score.values()) < min_score):
        return []

    results = []
    for cid, _ in sorted(fused.items(), key=lambda kv: kv[1], reverse=True)[:top_k]:
        c = chunks[cid]
        if cid not in vec_score:  # keyword-only hit: compute its similarity for display
            c.distance = Chunk.objects.filter(pk=cid).annotate(
                d=CosineDistance("embedding", q_vec)
            ).values_list("d", flat=True)[0]
            vec_score[cid] = round(1 - float(c.distance), 3)
        results.append({"chunk": c, "score": vec_score[cid]})
    return results