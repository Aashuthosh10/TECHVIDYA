from django.urls import path
from . import views

app_name = 'ai'

urlpatterns = [
    path('ai/dashboard/', views.ai_dashboard, name='dashboard'),
    path('ai/lead-scores/', views.lead_scores, name='lead_scores'),
    path('ai/predictive-pipeline/', views.predictive_pipeline, name='predictive_pipeline'),
    path('ai/generate-email/', views.generate_email, name='generate_email'),
    path('ai/smart-tasks/', views.smart_tasks, name='smart_tasks'),
    path('ai/generated-email/<int:email_id>/', views.view_generated_email, name='view_generated_email'),
]

