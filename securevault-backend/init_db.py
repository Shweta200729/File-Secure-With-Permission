import os
from sqlalchemy import create_engine, text

engine = create_engine('mysql+pymysql://root:password@localhost/securevault')
try:
    with engine.connect() as conn:
        with open('schema.sql', 'r') as f:
            sql_statements = f.read().split(';')
            for statement in sql_statements:
                if statement.strip():
                    conn.exec_driver_sql(statement)
        conn.commit()
        print("SCHEMA_IMPORTED_SUCCESSFULLY")
except Exception as e:
    print("SCHEMA_IMPORT_FAILED:", e)
