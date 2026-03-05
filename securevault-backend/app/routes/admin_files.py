import os
import uuid
from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.models.file import File
from app.services.encryption import encrypt_file
from app.services.audit import log_event
from app.utils.auth_middleware import admin_required
from app.utils.validators import allowed_file
from werkzeug.utils import secure_filename

admin_files_bp = Blueprint('admin_files', __name__)

@admin_files_bp.route('/upload', methods=['POST'])
@jwt_required()
@admin_required()
def upload_file():
    user_id = int(get_jwt_identity())
    ip = request.remote_addr or "127.0.0.1"

    if 'file' not in request.files:
        return jsonify({'error': 'No file part'}), 400
        
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No selected file'}), 400
        
    if file and allowed_file(file.filename):
        # Validate size
        file.seek(0, os.SEEK_END)
        size = file.tell()
        file.seek(0)
        
        if size > current_app.config['MAX_CONTENT_LENGTH']:
            return jsonify({'error': 'File exceeds maximum size'}), 413
            
        file_uuid = str(uuid.uuid4())
        stored_name = f"{file_uuid}.enc"
        
        try:
            raw_bytes = file.read()
            encrypted_bytes = encrypt_file(raw_bytes)
            
            save_path = os.path.join(current_app.config['SECURE_STORAGE_PATH'], stored_name)
            with open(save_path, 'wb') as f:
                f.write(encrypted_bytes)
                
            new_file = File(
                uuid=file_uuid,
                original_name=secure_filename(file.filename),
                stored_name=stored_name,
                size_bytes=size,
                uploaded_by=user_id
            )
            db.session.add(new_file)
            db.session.commit()
            
            log_event(user_id, new_file.id, 'UPLOAD_FILE', ip, 'success')
            
            return jsonify({
                'message': 'File uploaded successfully',
                'uuid': file_uuid
            }), 201
            
        except Exception as e:
            # Revert if file write fails or db ops fail
            db.session.rollback()
            return jsonify({'error': 'Upload failed', 'details': str(e)}), 500
            
    return jsonify({'error': 'Invalid file type. Only PDFs allowed.'}), 400

@admin_files_bp.route('/', methods=['GET'])
@jwt_required()
@admin_required()
def list_files():
    files = File.query.all()
    result = []
    for f in files:
        result.append({
            'uuid': f.uuid,
            'original_name': f.original_name,
            'size_bytes': f.size_bytes,
            'uploaded_by': f.uploaded_by,
            'is_deleted': f.is_deleted,
            'created_at': f.created_at.isoformat()
        })
    return jsonify(result), 200

@admin_files_bp.route('/<uuid>', methods=['DELETE'])
@jwt_required()
@admin_required()
def delete_file(uuid):
    user_id = int(get_jwt_identity())
    ip = request.remote_addr or "127.0.0.1"
    
    file = File.query.filter_by(uuid=uuid).first()
    if not file:
        return jsonify({'error': 'File not found'}), 404
        
    file.is_deleted = True
    db.session.commit()
    
    log_event(user_id, file.id, 'DELETE_FILE', ip, 'success')
    return jsonify({'message': 'File soft deleted successfully'}), 200
