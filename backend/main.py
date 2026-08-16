from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import psycopg2
from psycopg2.extras import RealDictCursor
import os

app = FastAPI(title="QueueChain Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_db():
    db_url = os.environ.get("DATABASE_URL")
    if not db_url:
        print("Warning: DATABASE_URL not set")
        return None
    conn = psycopg2.connect(db_url, cursor_factory=RealDictCursor)
    return conn

@app.on_event("startup")
def startup():
    # Initialize Postgres database
    conn = get_db()
    if conn:
        cursor = conn.cursor()
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS queue_events (
                id SERIAL PRIMARY KEY,
                event_type TEXT NOT NULL,
                token_id INTEGER,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        conn.commit()
        cursor.close()
        conn.close()

@app.get("/api/estimate_wait")
def estimate_wait(token_id: int, current_serving_id: int = 1):
    # Fetch historical average wait time (naive implementation for demo)
    
    # In a real app we'd calculate this via SQL, for now let's mock a rolling average
    avg_minutes_per_patient = 3 # 3 minutes per patient mock
    
    wait_time = max(0, (token_id - current_serving_id) * avg_minutes_per_patient)
    
    return {
        "token_id": token_id,
        "current_serving_id": current_serving_id,
        "estimated_wait": wait_time
    }
