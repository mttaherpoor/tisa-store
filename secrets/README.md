# Local deployment secrets

Production and development Docker Compose read these local files:

- `django_secret_key.txt`: Django secret key
- `postgres_password.txt`: PostgreSQL role password
- `telegram_bot_token.txt` holds the BotFather token.
- `telegram_webhook_secret.txt` holds an independent random URL-safe secret (use 32 random bytes or more).
- `contact_mail_url.txt` holds the contact form delivery URL. Percent-encode the mailbox and password separately. Use the existing contact mailbox with a TLS submission service.
- `zarinpal_merchant_id.txt`: Zarinpal merchant ID

Copy the corresponding `.example` files and replace their placeholders locally. Never use the placeholders as credentials. The real `.txt` files are excluded from Git and Docker build contexts. The database password must match the PostgreSQL role in any existing database volume. Ensure the backend container user can read the mounted files.
