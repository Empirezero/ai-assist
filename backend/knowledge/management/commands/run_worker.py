import logging
import time
from datetime import timedelta

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from knowledge.models import Document
from knowledge.services.ingest import ingest_document

logger = logging.getLogger(__name__)
STALE_AFTER = timedelta(minutes=30)


def claim_next():
    """Atomically take one pending document; other workers skip locked rows."""
    with transaction.atomic():
        doc = (
            Document.objects.select_for_update(skip_locked=True)
            .filter(processing_status=Document.Status.PENDING)
            .order_by("uploaded_at")
            .first()
        )
        if doc:
            doc.processing_status = Document.Status.PROCESSING
            doc.started_at = timezone.now()
            doc.save(update_fields=["processing_status", "started_at"])
        return doc


def requeue_stale():
    """A worker that crashed mid-job leaves documents stuck in 'processing'."""
    return Document.objects.filter(
        processing_status=Document.Status.PROCESSING,
        started_at__lt=timezone.now() - STALE_AFTER,
    ).update(processing_status=Document.Status.PENDING)


class Command(BaseCommand):
    help = "Index pending documents in the background"

    def add_arguments(self, parser):
        parser.add_argument("--once", action="store_true", help="Process the queue and exit")
        parser.add_argument("--interval", type=int, default=3, help="Seconds between polls")

    def handle(self, *args, **opts):
        self.stdout.write("Worker started. Press Ctrl+C to stop.")
        try:
            while True:
                n = requeue_stale()
                if n:
                    self.stdout.write(f"Re-queued {n} stale document(s)")
                doc = claim_next()
                if doc is None:
                    if opts["once"]:
                        break
                    time.sleep(opts["interval"])
                    continue
                self.stdout.write(f"Indexing #{doc.pk} '{doc.title}'...")
                try:
                    count = ingest_document(doc)
                    self.stdout.write(self.style.SUCCESS(f"  done: {count} chunks"))
                except Exception as exc:  # ingest_document already saved the failure on the document
                    logger.exception("ingest failed for %s", doc.pk)
                    self.stdout.write(self.style.ERROR(f"  failed: {exc}"))
        except KeyboardInterrupt:
            self.stdout.write("Worker stopped.")