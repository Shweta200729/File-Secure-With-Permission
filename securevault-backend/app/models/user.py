from app import db
from datetime import datetime

class User(db.Model):
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    email = db.Column(db.String(255), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.Enum('admin', 'user'), default='user')
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    last_login = db.Column(db.DateTime, nullable=True)

    files_uploaded = db.relationship('File', backref='uploader', lazy=True)
    permissions_granted = db.relationship('Permission', backref='granted_by_user', foreign_keys='Permission.granted_by', lazy=True)
    permissions_received = db.relationship('Permission', backref='user', foreign_keys='Permission.user_id', lazy=True)
    audit_logs = db.relationship('AuditLog', backref='user', lazy=True)
