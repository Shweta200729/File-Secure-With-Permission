import os
from run import app
from app import db
from app.models.user import User
from werkzeug.security import generate_password_hash
import datetime

with app.app_context():
    # Create all tables according to models
    db.create_all()
    print("TABLES_CREATED")

    # Check if admin exists
    admin = User.query.filter_by(email='admin@securevault.com').first()
    if not admin:
        admin_user = User(
            email='admin@securevault.com',
            password_hash=generate_password_hash('admin123'),
            role='admin',
            is_active=True,
            created_at=datetime.datetime.now()
        )
        db.session.add(admin_user)
        db.session.commit()
        print("ADMIN_CREATED")
    else:
        print("ADMIN_ALREADY_EXISTS")
