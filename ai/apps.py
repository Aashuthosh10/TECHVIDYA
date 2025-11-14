from django.apps import AppConfig


class AiConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'ai'
    verbose_name = 'AI & Automation'

    def ready(self):
        """Import signals when app is ready"""
        import ai.signals  # NOQA
