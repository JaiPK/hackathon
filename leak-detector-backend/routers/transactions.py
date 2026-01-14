from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import Transaction, User
from routers.auth_router import get_current_user
import csv
import io
from datetime import datetime

router = APIRouter()

from typing import List
from pydantic import BaseModel

class TransactionCreate(BaseModel):
    date: str
    amount: float
    merchant_name: str
    category: str = "other"
    description: str = ""
    source: str = "sms"

@router.get("/")
def get_all_transactions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all transactions for current user"""
    transactions = db.query(Transaction).filter(
        Transaction.user_id == current_user.id
    ).order_by(Transaction.date.desc()).all()
    
    return {
        "transactions": [
            {
                "id": t.id,
                "date": t.date.isoformat(),
                "amount": float(t.amount),
                "merchant_name": t.merchant_name,
                "category": t.category,
                "description": t.description,
                "source": t.source
            }
            for t in transactions
        ]
    }

@router.post("/sync")
def sync_transactions(
    transactions: List[TransactionCreate],
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    imported = 0
    errors = []
    
    for i, txn in enumerate(transactions):
        try:
            # Parse date
            date = None
            for fmt in ['%Y-%m-%d', '%d-%m-%Y', '%d/%m/%Y', '%m/%d/%Y', '%Y/%m/%d', '%Y-%m-%dT%H:%M:%S.%fZ']:
                try:
                    date = datetime.strptime(txn.date, fmt)
                    break
                except ValueError:
                    continue
            
            if date is None:
                # Try handling ISO format from JS Date.toISOString() which might not have microseconds
                try:
                     date = datetime.strptime(txn.date, '%Y-%m-%dT%H:%M:%SZ')
                except ValueError:
                    pass

            if date is None:
                raise ValueError(f"Invalid date format: {txn.date}")

            new_txn = Transaction(
                user_id=current_user.id,
                date=date,
                amount=txn.amount,
                merchant_name=txn.merchant_name,
                category=txn.category,
                description=txn.description,
                source=txn.source
            )
            db.add(new_txn)
            imported += 1
        except Exception as e:
            errors.append(f"Item {i}: {str(e)}")
    
    db.commit()
    
    return {
        "imported": imported,
        "errors": errors,
        "message": f"Successfully synced {imported} transactions"
    }

@router.post("/upload-csv")
async def upload_csv(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Validate file type
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are allowed")
    
    contents = await file.read()
    
    try:
        csv_text = contents.decode('utf-8')
        csv_reader = csv.DictReader(io.StringIO(csv_text))
        
        imported = 0
        skipped = 0
        errors = []
        
        for row_num, row in enumerate(csv_reader, start=2):
            try:
                # Parse date - support multiple formats
                date_str = row.get('date', '').strip()
                if not date_str:
                    raise ValueError("Missing date")
                
                date = None
                for fmt in ['%Y-%m-%d', '%d-%m-%Y', '%d/%m/%Y', '%m/%d/%Y', '%Y/%m/%d']:
                    try:
                        date = datetime.strptime(date_str, fmt)
                        break
                    except ValueError:
                        continue
                
                if date is None:
                    raise ValueError(f"Invalid date format: {date_str}")
                
                # Parse amount
                amount_str = row.get('amount', '').strip()
                if not amount_str:
                    raise ValueError("Missing amount")
                amount = float(amount_str)
                
                # Get merchant name
                merchant_name = row.get('merchant_name', '').strip()
                if not merchant_name:
                    raise ValueError("Missing merchant_name")
                
                # Optional fields
                category = row.get('category', 'other').strip() or 'other'
                description = row.get('description', '').strip()
                
                # Create transaction for current user
                transaction = Transaction(
                    user_id=current_user.id,  # Use authenticated user
                    date=date,
                    amount=amount,
                    merchant_name=merchant_name,
                    category=category,
                    description=description,
                    source='csv'
                )
                
                db.add(transaction)
                imported += 1
                
            except Exception as e:
                skipped += 1
                errors.append(f"Row {row_num}: {str(e)}")
        
        db.commit()
        
        return {
            "imported": imported,
            "skipped": skipped,
            "errors": errors[:10],
            "message": f"Successfully imported {imported} transactions"
        }
        
    except UnicodeDecodeError:
        raise HTTPException(status_code=400, detail="Invalid CSV encoding. Please use UTF-8")
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"CSV processing failed: {str(e)}")

@router.get("/")
def get_transactions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Get only current user's transactions
    transactions = db.query(Transaction).filter(
        Transaction.user_id == current_user.id
    ).order_by(Transaction.date.desc()).limit(100).all()
    
    return [
        {
            "id": t.id,
            "date": t.date.isoformat(),
            "amount": t.amount,
            "merchant_name": t.merchant_name,
            "category": t.category,
            "description": t.description,
        }
        for t in transactions
    ]
