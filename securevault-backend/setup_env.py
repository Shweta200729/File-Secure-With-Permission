import os
import sys
from cryptography.fernet import Fernet
from sqlalchemy import create_engine

storage_path = r'C:\Users\shwet\OneDrive\Desktop\project\SecureVault\secure_storage'
if not os.path.exists(storage_path):
    os.makedirs(storage_path)

key = Fernet.generate_key().decode()

env_content = f"""FLASK_ENV=development
SECRET_KEY=dev-secret
JWT_SECRET_KEY=jwt-secret
FERNET_KEY={key}
DATABASE_URL=mysql+pymysql://root:password@localhost/securevault
SECURE_STORAGE_PATH={storage_path}
FRONTEND_URL=http://localhost:5173
MAX_UPLOAD_SIZE_MB=50
"""
with open('.env', 'w') as f:
    f.write(env_content)
print("ENV_FILE_CREATED")

engine = create_engine('mysql+pymysql://root:password@localhost/')
try:
    with engine.connect() as conn:
        print("MYSQL_CONNECTION_SUCCESS")
        conn.exec_driver_sql("CREATE DATABASE IF NOT EXISTS securevault")
        print("DATABASE_CREATED_OR_EXISTS")
except Exception as e:
    print("MYSQL_CONNECTION_FAILED", e)
    sys.exit(1)
