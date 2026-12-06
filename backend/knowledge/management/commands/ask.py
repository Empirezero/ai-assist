from django.core.management.base import BaseCommand
from knowledge.services.answer import answer_question


class Command(BaseCommand):
    help = "Ask a question and get a cited answer"

    def add_arguments(self, parser):
        parser.add_argument("question")

    def handle(self, *args, **opts):
        out = answer_question(opts["question"])
        self.stdout.write("\n" + out["answer"] + "\n")
        for s in out["sources"]:
            self.stdout.write(f"  [{s['ref']}] {s['document']} | {s['section']} (score {s['score']})")