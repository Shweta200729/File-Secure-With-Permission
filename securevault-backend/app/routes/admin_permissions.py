from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.models.permission import Permission
from app.models.file import File
from app.models.user import User
from app.services.audit import log_event
from app.utils.auth_middleware import admin_required
from datetime import datetime

admin_permissions_bp = Blueprint('admin_permissions', __name__)

@admin_permissions_bp.route('/', methods=['POST'])
@jwt_required()
@admin_required()
def assign_permission():
    admin_id = int(get_jwt_identity())
    ip = request.remote_addr or "127.0.0.1"
    data = request.get_json()
    
    user_id = data.get('user_id')
    file_id = data.get('file_id')  # Real ID
    file_uuid = data.get('file_uuid') # UUID from frontend
    
    if not user_id or (not file_id and not file_uuid):
        return jsonify({'error': 'Missing user_id or file_id/file_uuid'}), 400
        
    # Check if exists
    user = User.query.get(user_id)
    file = File.query.get(file_id) if file_id else File.query.filter_by(uuid=file_uuid).first()
    
    if not user or not file:
        return jsonify({'error': 'Invalid user or file'}), 404
    
    # Update file_id to guarantee it's correctly set for logging and permission creation
    file_id = file.id
        
    # Check if permission already exists
    perm = Permission.query.filter_by(user_id=user_id, file_id=file_id).first()
    if not perm:
        perm = Permission(
            user_id=user_id,
            file_id=file_id,
            granted_by=admin_id
        )
        db.session.add(perm)
        
    perm.can_view = data.get('can_view', perm.can_view)
    perm.can_download = data.get('can_download', perm.can_download)
    
    expires = data.get('expires_at')
    if expires:
        try:
            perm.expires_at = datetime.fromisoformat(expires.replace("Z", "+00:00"))
        except:
            return jsonify({'error': 'Invalid datetime format for expires_at'}), 400
    else:
        perm.expires_at = None
        
    perm.granted_by = admin_id
    perm.granted_at = datetime.utcnow()
    
    db.session.commit()
    log_event(admin_id, file_id, 'PERMISSION_GRANT', ip, 'success')
    
    return jsonify({
        'message': 'Permission updated successfully',
        'permission_id': perm.id
    }), 200

@admin_permissions_bp.route('/<int:id>', methods=['DELETE'])
@jwt_required()
@admin_required()
def revoke_permission(id):
    admin_id = int(get_jwt_identity())
    ip = request.remote_addr or "127.0.0.1"
    
    perm = Permission.query.get(id)
    if not perm:
        return jsonify({'error': 'Permission not found'}), 404
        
    file_id = perm.file_id
    db.session.delete(perm)
    db.session.commit()
    
    log_event(admin_id, file_id, 'PERMISSION_REVOKE', ip, 'success')
    return jsonify({'message': 'Permission revoked successfully'}), 200

@admin_permissions_bp.route('/file/<file_uuid>', methods=['GET'])
@jwt_required()
@admin_required()
def get_file_permissions(file_uuid):
    file = File.query.filter_by(uuid=file_uuid).first()
    if not file:
        return jsonify({'error': 'File not found'}), 404
        
    perms = Permission.query.filter_by(file_id=file.id).all()
    result = []
    
    for p in perms:
        user = User.query.get(p.user_id)
        result.append({
            'id': p.id,
            'user_id': p.user_id,
            'user_email': user.email if user else 'Unknown',
            'can_view': p.can_view,
            'can_download': p.can_download,
            'expires_at': p.expires_at.isoformat() if p.expires_at else None,
            'granted_at': p.granted_at.isoformat()
        })
        
    return jsonify(result), 200
