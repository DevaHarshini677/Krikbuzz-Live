from getpass import getpass

from backend.app.database import SessionLocal
from backend.app.models import User
from backend.app.routes.auth import hash_password


email = input("Admin email: ").strip().lower()
password = getpass("Admin password: ")

if len(password) < 8:
    raise ValueError("Use at least 8 characters")

with SessionLocal() as db:
    existing = db.query(User).filter_by(email=email).first()

    if existing:
        print("Account already exists")
    else:
        db.add(User(
            name="Krikbuzz Admin",
            email=email,
            password_hash=hash_password(password),
            role="admin"
        ))
        db.commit()
        print("Admin account created")
