# Local deployment secrets

Production and development Docker Compose read these local files:

- `django_secret_key.txt`: Django secret key
- `postgres_password.txt`: PostgreSQL role password
- `email_host_password.txt`: SMTP password
- `zarinpal_merchant_id.txt`: Zarinpal merchant ID

Copy the corresponding `.example` files and replace their placeholders locally. Never use the placeholders as credentials. The real `.txt` files are excluded from Git and Docker build contexts. The database password must match the PostgreSQL role in any existing database volume. Ensure the backend container user can read all four files.
