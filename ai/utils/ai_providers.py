import os
from abc import ABC, abstractmethod
from django.conf import settings
from django.core.exceptions import ImproperlyConfigured


class AIProvider(ABC):
    """Abstract base class for AI providers"""

    @abstractmethod
    def generate_text(self, prompt, max_tokens=500, temperature=0.7):
        """Generate text using the AI provider"""
        pass

    @abstractmethod
    def is_available(self):
        """Check if provider is available (API key configured)"""
        pass


class OpenAIProvider(AIProvider):
    """OpenAI GPT provider"""

    def __init__(self):
        try:
            import openai
            self.client = openai.OpenAI(
                api_key=os.getenv('OPENAI_API_KEY') or settings.AI_PROVIDERS['openai']['api_key']
            )
            self.model = settings.AI_PROVIDERS['openai']['model']
            self.fallback_model = settings.AI_PROVIDERS['openai'].get('fallback_model', 'gpt-3.5-turbo')
        except ImportError:
            self.client = None

    def is_available(self):
        if not self.client:
            return False
        api_key = os.getenv('OPENAI_API_KEY') or settings.AI_PROVIDERS['openai']['api_key']
        return bool(api_key)

    def generate_text(self, prompt, max_tokens=500, temperature=0.7):
        """Generate text using OpenAI"""
        if not self.is_available():
            raise ImproperlyConfigured("OpenAI API key not configured")

        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": "You are a professional sales assistant."},
                    {"role": "user", "content": prompt}
                ],
                max_tokens=max_tokens,
                temperature=temperature,
            )
            return response.choices[0].message.content
        except Exception as e:
            # Try fallback model
            try:
                response = self.client.chat.completions.create(
                    model=self.fallback_model,
                    messages=[
                        {"role": "system", "content": "You are a professional sales assistant."},
                        {"role": "user", "content": prompt}
                    ],
                    max_tokens=max_tokens,
                    temperature=temperature,
                )
                return response.choices[0].message.content
            except:
                raise Exception(f"OpenAI API error: {str(e)}")


class ClaudeProvider(AIProvider):
    """Anthropic Claude provider"""

    def __init__(self):
        try:
            from anthropic import Anthropic
            self.client = Anthropic(
                api_key=os.getenv('ANTHROPIC_API_KEY') or settings.AI_PROVIDERS['claude']['api_key']
            )
            self.model = settings.AI_PROVIDERS['claude']['model']
        except ImportError:
            self.client = None

    def is_available(self):
        if not self.client:
            return False
        api_key = os.getenv('ANTHROPIC_API_KEY') or settings.AI_PROVIDERS['claude']['api_key']
        return bool(api_key)

    def generate_text(self, prompt, max_tokens=500, temperature=0.7):
        """Generate text using Claude"""
        if not self.is_available():
            raise ImproperlyConfigured("Claude API key not configured")

        try:
            response = self.client.messages.create(
                model=self.model,
                max_tokens=max_tokens,
                temperature=temperature,
                messages=[
                    {"role": "user", "content": prompt}
                ]
            )
            return response.content[0].text
        except Exception as e:
            raise Exception(f"Claude API error: {str(e)}")


class GeminiProvider(AIProvider):
    """Google Gemini provider"""

    def __init__(self):
        try:
            import google.generativeai as genai
            api_key = os.getenv('GEMINI_API_KEY') or settings.AI_PROVIDERS['gemini']['api_key']
            if api_key:
                genai.configure(api_key=api_key)
                self.model = genai.GenerativeModel(settings.AI_PROVIDERS['gemini']['model'])
            else:
                self.model = None
        except ImportError:
            self.model = None

    def is_available(self):
        if not self.model:
            return False
        api_key = os.getenv('GEMINI_API_KEY') or settings.AI_PROVIDERS['gemini']['api_key']
        return bool(api_key)

    def generate_text(self, prompt, max_tokens=500, temperature=0.7):
        """Generate text using Gemini"""
        if not self.is_available():
            raise ImproperlyConfigured("Gemini API key not configured")

        try:
            generation_config = {
                "temperature": temperature,
                "max_output_tokens": max_tokens,
            }
            response = self.model.generate_content(
                prompt,
                generation_config=generation_config
            )
            return response.text
        except Exception as e:
            raise Exception(f"Gemini API error: {str(e)}")


class AIProviderManager:
    """Manager for AI providers with fallback support"""

    def __init__(self):
        self.providers = {
            'openai': OpenAIProvider(),
            'claude': ClaudeProvider(),
            'gemini': GeminiProvider(),
        }
        self.fallback_order = settings.AI_PROVIDERS.get('fallback_order', ['openai', 'claude', 'gemini'])

    def generate_text(self, prompt, max_tokens=500, temperature=0.7, provider=None):
        """
        Generate text using available provider with fallback
        provider: Specific provider to use, or None to use fallback order
        """
        if provider:
            # Use specific provider
            if provider not in self.providers:
                raise ValueError(f"Unknown provider: {provider}")
            provider_obj = self.providers[provider]
            if not provider_obj.is_available():
                raise ImproperlyConfigured(f"{provider} is not available")
            return provider_obj.generate_text(prompt, max_tokens, temperature), provider

        # Try providers in fallback order
        last_error = None
        for provider_name in self.fallback_order:
            provider_obj = self.providers.get(provider_name)
            if provider_obj and provider_obj.is_available():
                try:
                    result = provider_obj.generate_text(prompt, max_tokens, temperature)
                    return result, provider_name
                except Exception as e:
                    last_error = e
                    continue

        # All providers failed
        raise Exception(f"All AI providers failed. Last error: {str(last_error)}")

    def get_available_providers(self):
        """Get list of available providers"""
        return [name for name, provider in self.providers.items() if provider.is_available()]


