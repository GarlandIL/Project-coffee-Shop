# RoastCraft Backend (FastAPI + SQLAlchemy 2)

REST API for the RoastCraft specialty coffee menu, visual recipe builder, order queue, and manager analytics.

## Local Setup

```bash
cd backend
python -m venv venv
# Windows: .\venv\Scripts\python.exe -m pip install -r requirements.txt
# Unix:    source venv/bin/activate && pip install -r requirements.txt

cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

Interactive OpenAPI documentation is available at `http://127.0.0.1:8000/docs`.

## Running Tests

```bash
pytest -v
```
