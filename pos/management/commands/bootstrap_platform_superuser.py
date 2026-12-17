import os

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.core.validators import validate_email
from django.core.exceptions import ValidationError


class Command(BaseCommand):
    help = 'Create a platform superuser once from temporary environment variables.'

    def handle(self, *args, **options):
        username = os.environ.get('PLATFORM_SUPERUSER_USERNAME', '').strip().lower()
        email = os.environ.get('PLATFORM_SUPERUSER_EMAIL', '').strip().lower()
        password = os.environ.get('PLATFORM_SUPERUSER_PASSWORD', '')
        provided = (bool(username), bool(email), bool(password))

        if not any(provided):
            self.stdout.write('Platform superuser bootstrap is not configured; skipping.')
            return
        if not username or not password:
            raise CommandError('Set both PLATFORM_SUPERUSER_USERNAME and PLATFORM_SUPERUSER_PASSWORD.')
        if len(password) < 16:
            raise CommandError('PLATFORM_SUPERUSER_PASSWORD must be at least 16 characters.')
        if email:
            try:
                validate_email(email)
            except ValidationError as error:
                raise CommandError('PLATFORM_SUPERUSER_EMAIL must be a valid email address.') from error

        User = get_user_model()
        username_field = User.USERNAME_FIELD
        existing = User._default_manager.filter(**{f'{username_field}__iexact': username}).first()
        if existing:
            if existing.is_superuser:
                self.stdout.write(f'Platform superuser {username!r} already exists; leaving it unchanged.')
                return
            raise CommandError(f'An account named {username!r} already exists and is not a superuser. No changes made.')

        if username_field != 'username':
            raise CommandError('This bootstrap command expects Django’s standard username-based user model.')

        with transaction.atomic():
            User._default_manager.create_superuser(username=username, email=email, password=password)
        self.stdout.write(self.style.SUCCESS(f'Created platform superuser {username!r}. Remove the temporary PLATFORM_SUPERUSER_* environment variables now.'))
