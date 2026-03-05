from app import db
from app.models.audit_log import AuditLog
from flask import request

def log_event(user_id: int, file_id: int, action: str, ip: str, status: str):
    """
    Logs an event to the audit_logs table.
    """
    try:
        log = AuditLog(
            user_id=user_id,
            file_id=file_id,
            action=action[:50],  # Ensure it fits
            ip_address=ip[:45],
            status=status
        )
        db.session.add(log)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        # In a real app we'd log this using standard python logging
        print(f"Failed to write audit log: {e}")
