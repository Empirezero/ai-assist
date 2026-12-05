from django.core.management.base import BaseCommand
from knowledge.services.extraction import extract


class Command(BaseCommand):
    help = "Print the segments extracted from a file"

    def add_arguments(self, parser):
        parser.add_argument("path")

    def handle(self, *args, **opts):
        segments = extract(opts["path"])
        self.stdout.write(f"{len(segments)} segments\n")
        for i, s in enumerate(segments[:15]):
            self.stdout.write(f"--- [{i}] page={s.page} heading={s.heading!r}")
            self.stdout.write(s.text[:300] + ("..." if len(s.text) > 300 else ""))