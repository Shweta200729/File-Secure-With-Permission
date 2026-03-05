from flask import Blueprint, request, jsonify, send_file, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models.file import File
from app.models.permission import Permission
from app.services.permission_check import has_permission
from app.services.encryption import decrypt_file
from app.services.audit import log_event
import os
import io

files_bp = Blueprint('files', __name__)

def get_ip():
    return request.remote_addr or "127.0.0.1"

@files_bp.route('/', methods=['GET'])
@jwt_required()
def get_permitted_files():
    user_id = int(get_jwt_identity())
    
    # Get all files user has view or download permissions for via a join
    perms = Permission.query.join(File, Permission.file_id == File.id).filter(
        Permission.user_id == user_id,
        File.is_deleted == False
    ).all()
    
    from datetime import datetime
    files_data = []
    
    for p in perms:
        # ensure not expired
        if p.expires_at and p.expires_at < datetime.utcnow():
            continue
            
        files_data.append({
            'uuid': p.file.uuid,
            'original_name': p.file.original_name,
            'size_bytes': p.file.size_bytes,
            'created_at': p.file.created_at.isoformat(),
            'can_view': p.can_view,
            'can_download': p.can_download,
            'expires_at': p.expires_at.isoformat() if p.expires_at else None
        })
        
    # remove duplicates if any (though constraints should prevent duplicate perms per user/file)
    unique_files = {f['uuid']: f for f in files_data}.values()
    
    return jsonify(list(unique_files)), 200

def handle_file_access(file_uuid, action):
    user_id = int(get_jwt_identity())
    ip = get_ip()
    
    file_record = File.query.filter_by(uuid=file_uuid, is_deleted=False).first()
    if not file_record:
        return None, jsonify({'error': 'File not found'}), 404
        
    if not has_permission(user_id, file_uuid, action):
        log_event(user_id, file_record.id, f'{action.upper()}_FILE', ip, 'failure')
        return None, jsonify({'error': f'Forbidden: Missing {action} permission'}), 403
        
    file_path = os.path.join(current_app.config['SECURE_STORAGE_PATH'], file_record.stored_name)
    if not os.path.exists(file_path):
        return None, jsonify({'error': 'File corrupted or missing on disk'}), 500
        
    try:
        with open(file_path, 'rb') as f:
            encrypted_data = f.read()
        decrypted_data = decrypt_file(encrypted_data)
        
        log_event(user_id, file_record.id, f'{action.upper()}_FILE', ip, 'success')
        return (file_record, decrypted_data), None, None
        
    except Exception as e:
        return None, jsonify({'error': 'Decryption failed', 'details': str(e)}), 500

@files_bp.route('/<uuid>/view', methods=['GET'])
@jwt_required()
def view_file(uuid):
    result, error_response, status_code = handle_file_access(uuid, 'view')
    if error_response:
        return error_response, status_code
        
    file_record, decrypted_data = result
    
    # Return directly from memory
    return send_file(
        io.BytesIO(decrypted_data),
        mimetype='application/pdf',
        as_attachment=False,
        download_name=file_record.original_name
    )

@files_bp.route('/<uuid>/download', methods=['GET'])
@jwt_required()
def download_file(uuid):
    result, error_response, status_code = handle_file_access(uuid, 'download')
    if error_response:
        return error_response, status_code
        
    file_record, decrypted_data = result
    
    # Return directly from memory as attachment
    return send_file(
        io.BytesIO(decrypted_data),
        mimetype='application/pdf',
        as_attachment=True,
        download_name=file_record.original_name
    )
