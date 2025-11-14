from django.core.management.base import BaseCommand
from ai.services.task_priority_service import TaskPriorityService
from tasks.models.task import Task


class Command(BaseCommand):
    help = 'Calculate AI priorities for all active tasks'

    def add_arguments(self, parser):
        parser.add_argument(
            '--task-id',
            type=int,
            help='Calculate priority for specific task ID only',
        )
        parser.add_argument(
            '--user-id',
            type=int,
            help='Calculate priorities for tasks of specific user only',
        )

    def handle(self, *args, **options):
        service = TaskPriorityService()

        if options['task_id']:
            try:
                task = Task.objects.get(id=options['task_id'])
                self.stdout.write(f'Calculating priority for task: {task}')
                priority = service.calculate_priority(task)
                self.stdout.write(
                    self.style.SUCCESS(
                        f'Priority calculated: {priority.priority_score:.2f} '
                        f'(Urgency: {priority.urgency_score:.2f}, Value: {priority.value_score:.2f})'
                    )
                )
            except Task.DoesNotExist:
                self.stdout.write(
                    self.style.ERROR(f'Task with ID {options["task_id"]} not found')
                )
        else:
            tasks = Task.objects.filter(active=True)
            if options['user_id']:
                tasks = tasks.filter(owner_id=options['user_id'])

            total = tasks.count()
            self.stdout.write(f'Calculating priorities for {total} tasks...')

            results = service.batch_calculate_priorities(tasks)
            successful = sum(1 for r in results if r['success'])
            failed = total - successful

            self.stdout.write(
                self.style.SUCCESS(
                    f'Completed: {successful} successful, {failed} failed'
                )
            )

            if failed > 0:
                self.stdout.write(self.style.WARNING('Failed tasks:'))
                for result in results:
                    if not result['success']:
                        self.stdout.write(
                            f"  Task {result['task'].id}: {result.get('error', 'Unknown error')}"
                        )


