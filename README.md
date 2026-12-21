# Qualation website (Django)

One-page company website: particle 3D background, live demos, solution finder, FAQ,
command palette (Ctrl/Cmd + K), inquiry form and admin panel.

## Run on your computer

    python -m venv venv
    venv\Scripts\activate          # macOS/Linux: source venv/bin/activate
    pip install -r requirements.txt
    python manage.py migrate
    python manage.py createsuperuser
    python manage.py runserver

Site: http://127.0.0.1:8000/  Admin: http://127.0.0.1:8000/admin/
Tests: `python manage.py test core`

Copy `.env.example` to `.env` and fill in your real details. For local use set `DJANGO_DEBUG=1`
and `DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1`. Placeholder phone/WhatsApp numbers are hidden.

## Put the code on GitHub

Create an empty repository named `qualation`, then in this folder:

    git init
    git add .
    git commit -m "Qualation website"
    git branch -M main
    git remote add origin https://github.com/YOUR_USERNAME/qualation.git
    git push -u origin main

No Git? On the empty repository page choose "uploading an existing file" and drag in the
contents of this folder. Never upload `.env`, `db.sqlite3` or `venv`.

## Option A: GitHub Pages (static, free)

The ready-made site is in `docs/`. In the repository: Settings > Pages >
Source "Deploy from a branch" > branch `main`, folder `/docs` > Save.
Address: https://YOUR_USERNAME.github.io/qualation/

No server, so no admin panel, database or file upload. The form opens the visitor's email
(or WhatsApp) with the message filled in, unless you set a form service address.

After changing details in `.env`, rebuild and push:

    python build_static.py
    git add docs && git commit -m "Update site" && git push

Set `QUALATION_SITE_URL=https://YOUR_USERNAME.github.io/qualation` before building.

## Option B: Render (full Django site, deployed from GitHub)

1. Sign up at https://render.com with your GitHub account.
2. New > Blueprint > select the `qualation` repository (it reads `render.yaml`).
3. Enter the admin username, email and a strong password, plus your contact details.
4. Apply. When the build finishes, open the `.onrender.com` address; admin is at `/admin/`.

Each `git push` to `main` redeploys.

Free plan limits (check https://render.com/docs/free):
- the site sleeps after 15 idle minutes and takes about a minute to wake
- the free database expires after 30 days
- uploaded attachments are lost on restart or redeploy
- SMTP ports are blocked, so email notifications do not arrive; read inquiries in the admin

For a real business, use paid instances (plus persistent storage for attachments).

## Editing

- Portfolio: Admin > Projects (the live Django site only). Until then, concept examples are shown.
- Colors and layout: `core/static/core/css/style.css`
- 3D background: `core/static/core/js/scene.js`
- Demos, finder, palette: `core/static/core/js/features.js`
