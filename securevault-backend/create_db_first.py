import traceback
from sqlalchemy import create_engine

engine = create_engine('mysql+pymysql://root:password@localhost/')
try:
    with engine.connect() as conn:
        print("MYSQL_CONNECTION_SUCCESS")
        conn.exec_driver_sql("CREATE DATABASE IF NOT EXISTS securevault")
        conn.commit() if hasattr(conn, 'commit') else None
        print("DATABASE_CREATED_OR_EXISTS")
except Exception as e:
    print("MYSQL_CONNECTION_FAILED")
    traceback.print_exc()
