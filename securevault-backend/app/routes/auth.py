from flask import Blueprint, request, jsonify
from werkzeug.security import check_password_hash
from flask_jwt_extended import (
    create_access_token, create_refresh_token, jwt_required,
    get_jwt_identity, get_jwt
)
from app.models.user import User
from app.services.audit import log_event
from app import db, limiter

auth_bp = Blueprint('auth', __name__)

BLOCKLIST = set()

# Callback function to check if a JWT is blacklisted
from app import jwt
@jwt.token_in_blocklist_loader
def check_if_token_in_blocklist(jwt_header, jwt_payload):
    jti = jwt_payload["jti"]
    return jti in BLOCKLIST

def get_ip():
    return request.remote_addr or "127.0.0.1"

@auth_bp.route('/login', methods=['POST'])
@limiter.limit("5 per 15 minute")
def login():
    data = request.get_json()
    if not data or not data.get('email') or not data.get('password'):
        return jsonify({'error': 'Missing email or password'}), 400

    user = User.query.filter_by(email=data['email']).first()
    ip = get_ip()

    if not user or not check_password_hash(user.password_hash, data['password']):
        if user:
            log_event(user.id, None, 'LOGIN', ip, 'failure')
        return jsonify({'error': 'Invalid credentials'}), 401

    if not user.is_active:
        log_event(user.id, None, 'LOGIN', ip, 'failure')
        return jsonify({'error': 'Account deactivated'}), 403

    access_token = create_access_token(identity=str(user.id), additional_claims={'role': user.role})
    refresh_token = create_refresh_token(identity=str(user.id), additional_claims={'role': user.role})

    # Update last login
    from datetime import datetime
    user.last_login = datetime.utcnow()
    db.session.commit()

    log_event(user.id, None, 'LOGIN', ip, 'success')

    return jsonify({
        'access_token': access_token,
        'refresh_token': refresh_token,
        'role': user.role,
        'user_id': user.id
    }), 200

@auth_bp.route('/refresh', methods=['POST'])
@jwt_required(refresh=True)
def refresh():
    identity = get_jwt_identity()
    claims = get_jwt()
    access_token = create_access_token(identity=identity, additional_claims={'role': claims.get('role', 'user')})
    return jsonify({'access_token': access_token}), 200

@auth_bp.route('/logout', methods=['POST'])
@jwt_required(verify_type=False) 
def logout():
    token = get_jwt()
    jti = token["jti"]
    ttype = token["type"]
    BLOCKLIST.add(jti)
    return jsonify({'message': f'{ttype} token revoked'}), 200
