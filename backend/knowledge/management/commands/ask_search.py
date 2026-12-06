from django.core.management.base import BaseCommand
from knowledge.services.search import search_chunks


class Command(BaseCommand):
    help = "Semantic search test"

    def add_arguments(self, parser):
        parser.add_argument("query")
        parser.add_argument("--k", type=int, default=3)

    def handle(self, *args, **opts):
        for r in search_chunks(opts["query"], top_k=opts["k"]):
            c = r["chunk"]
            self.stdout.write(f"\n[{r['score']}] {c.document.title} | {c.section_heading}")
            self.stdout.write(c.content[:200] + "...")