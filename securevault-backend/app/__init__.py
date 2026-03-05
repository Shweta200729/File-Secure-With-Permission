from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from flask_jwt_extended import JWTManager
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from flask_cors import CORS
from .config import config_by_name
import os

db = SQLAlchemy()
migrate = Migrate()
jwt = JWTManager()
limiter = Limiter(key_func=get_remote_address, default_limits=["200 per day", "50 per hour"])

def create_app(config_name='development'):
    app = Flask(__name__)
    app.config.from_object(config_by_name[config_name])

    # Initialize Extensions
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    limiter.init_app(app)
    
    # CORS Config - allow frontend origin
    CORS(app, resources={r"/api/*": {"origins": app.config['FRONTEND_URL']}}, supports_credentials=True)

    # Make secure storage dir
    os.makedirs(app.config['SECURE_STORAGE_PATH'], exist_ok=True)

    # Register Blueprints
    from app.routes.auth import auth_bp
    from app.routes.files import files_bp
    from app.routes.admin_files import admin_files_bp
    from app.routes.admin_permissions import admin_permissions_bp
    from app.routes.admin_users import admin_users_bp

    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(files_bp, url_prefix='/api/files')
    app.register_blueprint(admin_files_bp, url_prefix='/api/admin/files')
    app.register_blueprint(admin_permissions_bp, url_prefix='/api/admin/permissions')
    app.register_blueprint(admin_users_bp, url_prefix='/api/admin/users')

    @app.route('/')
    def health_check():
        return {'status': 'success', 'message': 'SecureVault Backend API is running!'}, 200

    return app
