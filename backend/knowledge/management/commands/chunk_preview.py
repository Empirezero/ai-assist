from django.core.management.base import BaseCommand
from knowledge.services.extraction import extract
from knowledge.services.chunking import chunk_segments


class Command(BaseCommand):
    help = "Show how a file would be chunked"

    def add_arguments(self, parser):
        parser.add_argument("path")
        parser.add_argument("--words", type=int, default=180)
        parser.add_argument("--overlap", type=int, default=30)

    def handle(self, *args, **opts):
        chunks = chunk_segments(extract(opts["path"]), opts["words"], opts["overlap"])
        sizes = [len(c.content.split()) for c in chunks]
        self.stdout.write(f"{len(chunks)} chunks, words min/avg/max = "
                          f"{min(sizes)}/{sum(sizes)//len(sizes)}/{max(sizes)}")
        for c in chunks[:6]:
            self.stdout.write(f"\n--- chunk {c.index} page={c.page} heading={c.heading!r}")
            self.stdout.write(c.content[:250] + "...")