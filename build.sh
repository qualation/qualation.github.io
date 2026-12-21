#!/usr/bin/env bash
# Run by Render on every deploy.
set -o errexit
pip install -r requirements.txt
python manage.py collectstatic --noinput
python manage.py migrate
# Creates the admin account once, from the DJANGO_SUPERUSER_* settings in the Render dashboard.
if [ -n "$DJANGO_SUPERUSER_PASSWORD" ]; then
  python manage.py createsuperuser --noinput || echo "Admin account already exists."
fi
