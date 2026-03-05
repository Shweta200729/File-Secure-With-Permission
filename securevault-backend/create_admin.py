import os
from sqlalchemy import create_engine, text
from werkzeug.security import generate_password_hash
import datetime

engine = create_engine('mysql+pymysql://root:password@localhost/securevault')
try:
    with engine.connect() as conn:
        # Check if admin already exists
        result = conn.execute(text("SELECT id FROM users WHERE email='admin@securevault.com'"))
        if not result.fetchone():
            hashed_pw = generate_password_hash('admin123')
            conn.execute(
                text("INSERT INTO users (email, password_hash, role, is_active, created_at) VALUES (:email, :password, :role, :is_active, :created_at)"),
                {"email": 'admin@securevault.com', "password": hashed_pw, "role": 'admin', "is_active": True, "created_at": datetime.datetime.now()}
            )
            conn.commit()
            print("ADMIN_USER_CREATED")
        else:
            print("ADMIN_USER_ALREADY_EXISTS")
except Exception as e:
    print("ADMIN_USER_CREATION_FAILED:", e)
