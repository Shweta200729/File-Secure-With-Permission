from app.models.permission import Permission
from app.models.file import File
from app.models.user import User
from sqlalchemy.orm import joinedload
from datetime import datetime

def has_permission(user_id: int, file_uuid: str, action: str) -> bool:
    """
    Checks if a user has permission to perform an action on a file.
    Action must be 'view' or 'download'.
    """
    if action not in ('view', 'download'):
        return False
        
    # Query permissions joined with files
    # Only active, non-deleted files, where expires_at is null or in the future
    perm = Permission.query.join(File, Permission.file_id == File.id).filter(
        Permission.user_id == user_id,
        File.uuid == file_uuid,
        File.is_deleted == False
    ).first()

    if not perm:
        return False

    # Check expiration
    if perm.expires_at and perm.expires_at < datetime.utcnow():
        return False
        
    if action == 'view':
        return perm.can_view
    elif action == 'download':
        return perm.can_download
        
    return False
