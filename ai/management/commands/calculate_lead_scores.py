from django.core.management.base import BaseCommand
from django.conf import settings
from ai.services.lead_scoring_service import LeadScoringService
from crm.models.lead import Lead


class Command(BaseCommand):
    help = 'Calculate AI lead scores for all leads'

    def add_arguments(self, parser):
        parser.add_argument(
            '--lead-id',
            type=int,
            help='Calculate score for specific lead ID only',
        )
        parser.add_argument(
            '--train',
            action='store_true',
            help='Train the model before calculating scores',
        )

    def handle(self, *args, **options):
        service = LeadScoringService()

        # Train model if requested
        if options['train']:
            self.stdout.write('Training lead scoring model...')
            success, message = service.train_model()
            if success:
                self.stdout.write(self.style.SUCCESS(message))
            else:
                self.stdout.write(self.style.WARNING(message))
                return

        # Calculate scores
        if options['lead_id']:
            try:
                lead = Lead.objects.get(id=options['lead_id'])
                self.stdout.write(f'Calculating score for lead: {lead}')
                score_obj = service.calculate_score(lead)
                self.stdout.write(
                    self.style.SUCCESS(
                        f'Lead score calculated: {score_obj.score}/100'
                    )
                )
            except Lead.DoesNotExist:
                self.stdout.write(
                    self.style.ERROR(f'Lead with ID {options["lead_id"]} not found')
                )
        else:
            self.stdout.write('Calculating scores for all leads...')
            leads = Lead.objects.filter(disqualified=False)
            total = leads.count()
            self.stdout.write(f'Processing {total} leads...')

            results = service.batch_calculate_scores(leads)
            successful = sum(1 for r in results if r['success'])
            failed = total - successful

            self.stdout.write(
                self.style.SUCCESS(
                    f'Completed: {successful} successful, {failed} failed'
                )
            )

            if failed > 0:
                self.stdout.write(self.style.WARNING('Failed leads:'))
                for result in results:
                    if not result['success']:
                        self.stdout.write(
                            f"  Lead {result['lead'].id}: {result.get('error', 'Unknown error')}"
                        )


