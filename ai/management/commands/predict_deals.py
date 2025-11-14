from django.core.management.base import BaseCommand
from ai.services.deal_prediction_service import DealPredictionService
from crm.models.deal import Deal


class Command(BaseCommand):
    help = 'Predict outcomes for all active deals'

    def add_arguments(self, parser):
        parser.add_argument(
            '--deal-id',
            type=int,
            help='Predict outcome for specific deal ID only',
        )

    def handle(self, *args, **options):
        service = DealPredictionService()

        if options['deal_id']:
            try:
                deal = Deal.objects.get(id=options['deal_id'])
                self.stdout.write(f'Predicting outcome for deal: {deal.name}')
                prediction = service.predict(deal)
                self.stdout.write(
                    self.style.SUCCESS(
                        f'Prediction: {prediction.probability:.0%} probability, '
                        f'Close date: {prediction.predicted_close_date}, '
                        f'Value: {prediction.predicted_value}'
                    )
                )
            except Deal.DoesNotExist:
                self.stdout.write(
                    self.style.ERROR(f'Deal with ID {options["deal_id"]} not found')
                )
        else:
            self.stdout.write('Predicting outcomes for all active deals...')
            deals = Deal.objects.filter(active=True, closing_date__isnull=True)
            total = deals.count()
            self.stdout.write(f'Processing {total} deals...')

            results = service.batch_predict(deals)
            successful = sum(1 for r in results if r['success'])
            failed = total - successful

            self.stdout.write(
                self.style.SUCCESS(
                    f'Completed: {successful} successful, {failed} failed'
                )
            )

            if failed > 0:
                self.stdout.write(self.style.WARNING('Failed deals:'))
                for result in results:
                    if not result['success']:
                        self.stdout.write(
                            f"  Deal {result['deal'].id}: {result.get('error', 'Unknown error')}"
                        )


