from django.core.management.base import BaseCommand
from knowledge.models import Document
from knowledge.services.ingest import ingest_document


class Command(BaseCommand):
    help = "Process a Document by id"

    def add_arguments(self, parser):
        parser.add_argument("document_id", type=int)

    def handle(self, *args, **opts):
        doc = Document.objects.get(pk=opts["document_id"])
        n = ingest_document(doc)
        self.stdout.write(self.style.SUCCESS(f"Indexed {n} chunks for '{doc.title}'"))