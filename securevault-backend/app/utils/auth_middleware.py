from functools import wraps
from flask import jsonify, request
from flask_jwt_extended import get_jwt, verify_jwt_in_request
from app.services.audit import log_event
from flask_jwt_extended import get_jwt_identity

def admin_required():
    def wrapper(fn):
        @wraps(fn)
        def decorator(*args, **kwargs):
            verify_jwt_in_request()
            claims = get_jwt()
            if claims.get('role') != 'admin':
                user_id = get_jwt_identity()
                ip = request.remote_addr or "127.0.0.1"
                log_event(int(user_id) if user_id else 0, None, 'ADMIN_ACCESS', ip, 'failure')
                return jsonify(msg="Admins only!"), 403
            return fn(*args, **kwargs)
        return decorator
    return wrapper
