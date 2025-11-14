from django.core.management.base import BaseCommand
from ai.services.lead_scoring_service import LeadScoringService
from django.conf import settings


class Command(BaseCommand):
    help = 'Retrain AI models with latest data'

    def add_arguments(self, parser):
        parser.add_argument(
            '--model',
            type=str,
            choices=['lead_scoring', 'deal_prediction', 'all'],
            default='all',
            help='Which model to retrain',
        )

    def handle(self, *args, **options):
        model_type = options['model']

        if model_type in ('lead_scoring', 'all'):
            self.stdout.write('Retraining lead scoring model...')
            service = LeadScoringService()
            success, message = service.train_model(
                min_samples=settings.AI_TRAINING.get('min_training_samples', 50)
            )
            if success:
                self.stdout.write(self.style.SUCCESS(message))
            else:
                self.stdout.write(self.style.WARNING(message))

        if model_type in ('deal_prediction', 'all'):
            self.stdout.write('Deal prediction model retraining not yet implemented.')
            self.stdout.write(self.style.WARNING('This feature will be added in a future update.'))

        if model_type == 'all':
            self.stdout.write(self.style.SUCCESS('Model retraining completed!'))


