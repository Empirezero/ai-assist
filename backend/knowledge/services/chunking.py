from dataclasses import dataclass

from .extraction import Segment

CHUNK_WORDS = 180      # roughly 250 tokens
OVERLAP_WORDS = 30
MIN_WORDS = 15         # merge fragments smaller than this


@dataclass
class ChunkData:
    index: int
    content: str
    page: int | None
    heading: str


def chunk_segments(
    segments: list[Segment],
    chunk_words: int = CHUNK_WORDS,
    overlap: int = OVERLAP_WORDS,
) -> list[ChunkData]:
    chunks: list[ChunkData] = []
    step = max(chunk_words - overlap, 1)

    for seg in segments:
        words = seg.text.split()
        if not words:
            continue

        start = 0
        while start < len(words):
            piece = words[start:start + chunk_words]
            start += step

            # Fold a tiny trailing piece into the previous chunk of this segment
            if len(piece) < MIN_WORDS and chunks and chunks[-1].heading == seg.heading \
                    and chunks[-1].page == seg.page:
                chunks[-1].content += " " + " ".join(piece)
                break

            text = " ".join(piece)
            # Prefix the heading so the embedding captures the section context
            if seg.heading:
                text = f"{seg.heading}: {text}"
            chunks.append(ChunkData(len(chunks), text, seg.page, seg.heading))

            if start >= len(words) or start + overlap >= len(words):
                break

    return chunks