# AI & Automation Features Documentation

## Overview

This Django CRM system now includes comprehensive AI and automation features to enhance sales productivity, lead management, and task prioritization.

## Features

### 1. Lead Scoring
- **Automatic Scoring**: Leads are automatically scored (0-100) based on multiple factors
- **ML Model**: Uses Random Forest classifier trained on historical conversion data
- **Rule-based Fallback**: Falls back to rule-based scoring when ML model is unavailable
- **Categories**: Leads are categorized as Hot (70+), Warm (40-69), or Cold (<40)

**Features Considered:**
- Email engagement (open rates, click rates, response rates)
- Deal history (win rate, total value, number of deals)
- Interaction frequency (touchpoints, days since last contact)
- Company data (industry, company size indicators)
- Lead source quality (historical conversion rates)

### 2. Sales Prediction
- **Deal Probability**: Predicts probability of deal closing (0.0-1.0)
- **Close Date Prediction**: Estimates when deals will close
- **Value Prediction**: Predicts final deal value
- **Confidence Scores**: Provides confidence intervals for predictions

**Features Considered:**
- Deal age and stage progression speed
- Engagement metrics (emails, interactions)
- Owner's historical win rate
- Similar deals win rate
- Manual probability input

### 3. Email Generation
- **AI-Powered Emails**: Generate professional emails using AI
- **Multiple Types**: Follow-up, proposal, cold outreach, meeting requests
- **Provider Fallback**: Supports OpenAI, Claude, and Gemini with automatic fallback
- **Context-Aware**: Uses CRM data for personalization

**Supported Email Types:**
- Follow-up emails
- Proposal emails
- Cold outreach
- Meeting requests

### 4. Task Prioritization
- **AI Priority Scores**: Calculates priority scores (0.0-1.0) for tasks
- **Urgency Scoring**: Based on due dates and deadlines
- **Value Scoring**: Based on related deals/leads
- **Smart Sorting**: Tasks sorted by AI priority

**Factors Considered:**
- Due date proximity
- Related deal value
- Related lead score
- Task dependencies
- Owner workload
- Task importance flags

## Setup

### 1. Install Dependencies

```bash
pip install -r requirements.txt
```

### 2. Configure AI Providers

Set environment variables for AI providers:

```bash
# OpenAI
export OPENAI_API_KEY="your-openai-api-key"

# Anthropic Claude
export ANTHROPIC_API_KEY="your-anthropic-api-key"

# Google Gemini
export GEMINI_API_KEY="your-gemini-api-key"
```

Or configure in `webcrm/settings.py`:

```python
AI_PROVIDERS = {
    'openai': {
        'api_key': 'your-key-here',
    },
    # ...
}
```

### 3. Run Migrations

```bash
python manage.py migrate ai
```

### 4. Train Initial Models

```bash
# Train lead scoring model
python manage.py calculate_lead_scores --train

# Calculate initial scores
python manage.py calculate_lead_scores

# Calculate deal predictions
python manage.py predict_deals

# Calculate task priorities
python manage.py prioritize_tasks
```

## Usage

### Lead Scoring

**View Lead Scores:**
- Navigate to `/en/123/ai/lead-scores/` (adjust URL prefix as needed)
- Filter by category (Hot/Warm/Cold)
- Search by lead name or company

**In Admin:**
- Lead list view shows AI score column
- Filter by score range
- Scores update automatically when leads are saved

**Manual Calculation:**
```bash
python manage.py calculate_lead_scores
python manage.py calculate_lead_scores --lead-id 123
```

### Sales Prediction

**View Predictions:**
- Navigate to `/en/123/ai/predictive-pipeline/`
- See probability indicators and revenue forecasts

**In Admin:**
- Deal list view shows AI predicted probability
- Predictions update automatically when deals are saved

**Manual Calculation:**
```bash
python manage.py predict_deals
python manage.py predict_deals --deal-id 456
```

### Email Generation

**Generate Email:**
1. Navigate to `/en/123/ai/generate-email/`
2. Select lead or deal
3. Choose email type
4. Add context (optional)
5. Click "Generate Email"
6. Review and copy the generated email

**View Generated Emails:**
- All generated emails are saved in the database
- Access via AI admin interface

### Task Prioritization

**View Prioritized Tasks:**
- Navigate to `/en/123/ai/smart-tasks/`
- See tasks sorted by AI priority
- View today's tasks and overdue tasks

**In Admin:**
- Task list view shows AI priority score column
- Tasks can be sorted by AI priority

**Manual Calculation:**
```bash
python manage.py prioritize_tasks
python manage.py prioritize_tasks --task-id 789
```

## AI Dashboard

Access the main AI dashboard at `/en/123/ai/dashboard/` to see:
- Top scored leads
- Recent predictions
- AI-suggested actions
- Quick access to all AI features

## Background Automation

### Automatic Updates

The system automatically updates scores and predictions when:
- Leads are saved (lead scores recalculated)
- Deals are saved (predictions updated)
- Tasks are saved (priorities recalculated)

### Scheduled Tasks

Set up cron jobs or scheduled tasks for batch processing:

```bash
# Daily lead scoring
0 2 * * * cd /path/to/project && python manage.py calculate_lead_scores

# Daily deal predictions
0 3 * * * cd /path/to/project && python manage.py predict_deals

# Daily task prioritization
0 4 * * * cd /path/to/project && python manage.py prioritize_tasks

# Weekly model retraining
0 5 * * 0 cd /path/to/project && python manage.py retrain_models
```

## Configuration

### Feature Flags

Enable/disable features in `webcrm/settings.py`:

```python
AI_FEATURES = {
    'lead_scoring_enabled': True,
    'sales_prediction_enabled': True,
    'email_generation_enabled': True,
    'task_prioritization_enabled': True,
}
```

### Model Training

Configure training parameters:

```python
AI_TRAINING = {
    'retrain_lead_scoring_days': 7,
    'min_training_samples': 50,
    'confidence_threshold': 0.7,
}
```

### Provider Selection

Choose primary AI provider:

```python
AI_PROVIDERS = {
    'primary': 'openai',  # or 'claude', 'gemini'
    'fallback_order': ['openai', 'claude', 'gemini'],
}
```

## API Reference

### Services

**LeadScoringService:**
- `calculate_score(lead, use_model=True)`: Calculate score for a lead
- `batch_calculate_scores(leads=None)`: Calculate scores for multiple leads
- `train_model(min_samples=50)`: Train the ML model

**DealPredictionService:**
- `predict(deal)`: Predict deal outcome
- `batch_predict(deals=None)`: Predict outcomes for multiple deals

**EmailGenerationService:**
- `generate_follow_up(lead, context="", user=None)`: Generate follow-up email
- `generate_proposal_email(deal, context="", user=None)`: Generate proposal
- `generate_cold_outreach(lead, pain_point="", context="", user=None)`: Generate cold email
- `generate_meeting_request(lead_or_deal, meeting_purpose, suggested_times, context="", user=None)`: Generate meeting request

**TaskPriorityService:**
- `calculate_priority(task)`: Calculate priority for a task
- `batch_calculate_priorities(tasks=None)`: Calculate priorities for multiple tasks
- `get_prioritized_tasks(user=None, limit=10)`: Get tasks sorted by priority

## Troubleshooting

### Models Not Training

- Ensure you have enough historical data (minimum 50 converted leads)
- Check that leads have associated deals
- Verify database connections

### AI Provider Errors

- Check API keys are set correctly
- Verify API quotas haven't been exceeded
- Check network connectivity
- System will automatically fallback to next provider

### Scores Not Updating

- Check feature flags are enabled
- Verify signals are connected (check `ai/apps.py`)
- Run manual calculation commands to test

## Future Enhancements

- External tracking integration (email open rates, website visits)
- Advanced ML models (XGBoost, neural networks)
- Real-time scoring updates
- Custom model training interfaces
- Integration with more AI providers
- Advanced email personalization
- Predictive analytics dashboard

## Support

For issues or questions, please refer to the main project documentation or contact the development team.


