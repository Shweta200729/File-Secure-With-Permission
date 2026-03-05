from flask import Blueprint, request, jsonify, send_file
from flask_jwt_extended import jwt_required, get_jwt_identity
from werkzeug.security import generate_password_hash
from app import db
from app.models.user import User
from app.models.audit_log import AuditLog
from app.utils.auth_middleware import admin_required
from app.services.audit import log_event
from app.utils.validators import is_valid_email
import csv
import io
from datetime import datetime

admin_users_bp = Blueprint('admin_users', __name__)

@admin_users_bp.route('/', methods=['GET'])
@jwt_required()
@admin_required()
def list_users():
    users = User.query.all()
    result = []
    for u in users:
        result.append({
            'id': u.id,
            'email': u.email,
            'role': u.role,
            'is_active': u.is_active,
            'created_at': u.created_at.isoformat(),
            'last_login': u.last_login.isoformat() if u.last_login else None
        })
    return jsonify(result), 200

@admin_users_bp.route('/', methods=['POST'])
@jwt_required()
@admin_required()
def create_user():
    admin_id = int(get_jwt_identity())
    ip = request.remote_addr or "127.0.0.1"
    data = request.get_json()
    
    if not data or not data.get('email') or not data.get('password'):
        return jsonify({'error': 'Missing required fields'}), 400
        
    email = data.get('email')
    if not is_valid_email(email):
        return jsonify({'error': 'Invalid email format'}), 400
        
    if User.query.filter_by(email=email).first():
        return jsonify({'error': 'Email already registered'}), 400
        
    role = data.get('role', 'user')
    if role not in ('admin', 'user'):
        role = 'user'
        
    new_user = User(
        email=email,
        password_hash=generate_password_hash(data['password'], method='pbkdf2:sha256'),
        role=role
    )
    db.session.add(new_user)
    db.session.commit()
    
    log_event(admin_id, None, 'CREATE_USER', ip, 'success')
    
    return jsonify({
        'message': 'User created successfully',
        'user_id': new_user.id
    }), 201

@admin_users_bp.route('/<int:id>', methods=['PUT'])
@jwt_required()
@admin_required()
def update_user(id):
    admin_id = int(get_jwt_identity())
    ip = request.remote_addr or "127.0.0.1"
    
    user = User.query.get(id)
    if not user:
        return jsonify({'error': 'User not found'}), 404
        
    data = request.get_json()
    if 'role' in data and data['role'] in ('admin', 'user'):
        user.role = data['role']
    if 'is_active' in data:
        user.is_active = bool(data['is_active'])
        
    db.session.commit()
    log_event(admin_id, None, 'UPDATE_USER', ip, 'success')
    return jsonify({'message': 'User updated successfully'}), 200

@admin_users_bp.route('/audit-logs', methods=['GET'])
@jwt_required()
@admin_required()
def get_audit_logs():
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    
    query = AuditLog.query
    
    # Filters
    if request.args.get('user_id'):
        query = query.filter_by(user_id=request.args.get('user_id'))
    if request.args.get('action'):
        query = query.filter_by(action=request.args.get('action'))
    if request.args.get('from'):
        try:
            from_dt = datetime.fromisoformat(request.args.get('from').replace("Z", "+00:00"))
            query = query.filter(AuditLog.created_at >= from_dt)
        except: pass
    if request.args.get('to'):
        try:
            to_dt = datetime.fromisoformat(request.args.get('to').replace("Z", "+00:00"))
            query = query.filter(AuditLog.created_at <= to_dt)
        except: pass
        
    query = query.order_by(AuditLog.created_at.desc())
    pagination = query.paginate(page=page, per_page=per_page, error_out=False)
    
    items = []
    for log in pagination.items:
        items.append({
            'id': log.id,
            'user_id': log.user_id,
            'file_id': log.file_id,
            'action': log.action,
            'ip_address': log.ip_address,
            'status': log.status,
            'created_at': log.created_at.isoformat()
        })
        
    return jsonify({
        'logs': items,
        'total': pagination.total,
        'pages': pagination.pages,
        'current_page': page
    }), 200

@admin_users_bp.route('/audit-logs/export', methods=['GET'])
@jwt_required()
@admin_required()
def export_audit_logs():
    admin_id = int(get_jwt_identity())
    ip = request.remote_addr or "127.0.0.1"
    
    logs = AuditLog.query.order_by(AuditLog.created_at.desc()).all()
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(['ID', 'User ID', 'File ID', 'Action', 'IP Address', 'Status', 'Timestamp'])
    
    for row in logs:
        writer.writerow([
            row.id, row.user_id, row.file_id, row.action, 
            row.ip_address, row.status, row.created_at.isoformat()
        ])
        
    log_event(admin_id, None, 'EXPORT_AUDIT_LOGS', ip, 'success')
    
    mem = io.BytesIO()
    mem.write(output.getvalue().encode('utf-8'))
    mem.seek(0)
    output.close()
    
    return send_file(
        mem,
        mimetype='text/csv',
        as_attachment=True,
        download_name='audit_logs.csv'
    )
