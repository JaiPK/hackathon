from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
from routers import ai_insights, analytics, auth_router, transactions, csv_import

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Leak Detector API")

# CORS for Expo web/mobile
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # tighten in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "Leak Detector API is running"}

@app.get("/health")
def health_check():
    return {"status": "ok"}

# Include routers
app.include_router(auth_router.router, prefix="/auth", tags=["auth"])
app.include_router(transactions.router, prefix="/transactions", tags=["transactions"])
app.include_router(csv_import.router)  # CSV import & transaction editing
app.include_router(analytics.router, prefix="/analytics", tags=["analytics"])
app.include_router(ai_insights.router, prefix="/ai/insights", tags=["ai"])
 