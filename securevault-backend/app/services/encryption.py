from cryptography.fernet import Fernet
from flask import current_app

def get_fernet():
    key = current_app.config['FERNET_KEY']
    if not key:
        raise ValueError("FERNET_KEY is not set in environment or config.")
    return Fernet(key.encode('utf-8'))

def encrypt_file(file_bytes: bytes) -> bytes:
    """Encrypts raw bytes using Fernet AES-256."""
    f = get_fernet()
    return f.encrypt(file_bytes)

def decrypt_file(encrypted_bytes: bytes) -> bytes:
    """Decrypts Fernet AES-256 encrypted bytes."""
    f = get_fernet()
    return f.decrypt(encrypted_bytes)
