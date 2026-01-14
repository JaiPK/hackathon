import csv
import io
from datetime import datetime
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import Transaction, User
from routers.auth_router import get_current_user
from typing import List

router = APIRouter(prefix="/transactions", tags=["transactions"])

@router.post("/import-csv")
async def import_csv(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Import transactions from CSV file"""
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="File must be CSV format")
    
    try:
        # Read CSV content
        content = await file.read()
        csv_text = content.decode('utf-8')
        csv_file = io.StringIO(csv_text)
        
        reader = csv.DictReader(csv_file)
        
        imported_count = 0
        duplicate_count = 0
        error_count = 0
        errors = []
        
        for row_num, row in enumerate(reader, start=2):  # Start at 2 (header is 1)
            try:
                # Parse CSV row (flexible field names)
                date_str = row.get('Date') or row.get('date') or row.get('DATE')
                description = row.get('Description') or row.get('description') or row.get('Merchant') or row.get('merchant')
                amount_str = row.get('Amount') or row.get('amount') or row.get('AMOUNT')
                category = row.get('Category') or row.get('category') or 'uncategorized'
                
                if not all([date_str, description, amount_str]):
                    errors.append(f"Row {row_num}: Missing required fields (Date, Description, Amount)")
                    error_count += 1
                    continue
                
                # Parse date (support multiple formats)
                date = None
                for fmt in ['%Y-%m-%d', '%d-%m-%Y', '%d/%m/%Y', '%m/%d/%Y', '%Y/%m/%d']:
                    try:
                        date = datetime.strptime(date_str, fmt)
                        break
                    except ValueError:
                        continue
                
                if not date:
                    errors.append(f"Row {row_num}: Invalid date format '{date_str}'")
                    error_count += 1
                    continue
                
                # Parse amount (remove currency symbols, commas)
                amount_clean = amount_str.replace('₹', '').replace('$', '').replace(',', '').strip()
                try:
                    amount = float(amount_clean)
                except ValueError:
                    errors.append(f"Row {row_num}: Invalid amount '{amount_str}'")
                    error_count += 1
                    continue
                
                # Check for duplicates (same merchant, amount, date within 24 hours)
                from datetime import timedelta
                existing = db.query(Transaction).filter(
                    Transaction.user_id == current_user.id,
                    Transaction.merchant_name == description,
                    Transaction.amount == amount,
                    Transaction.date >= date - timedelta(hours=24),
                    Transaction.date <= date + timedelta(hours=24)
                ).first()
                
                if existing:
                    duplicate_count += 1
                    continue  # Skip duplicate
                
                # Create transaction
                txn = Transaction(
                    user_id=current_user.id,
                    date=date,
                    amount=amount,
                    merchant_name=description,
                    category=category,
                    description=f"Imported: {description}",
                    source="csv_import"
                )
                db.add(txn)
                imported_count += 1
                
            except Exception as e:
                errors.append(f"Row {row_num}: {str(e)}")
                error_count += 1
        
        db.commit()
        
        return {
            "success": True,
            "imported": imported_count,
            "duplicates": duplicate_count,
            "errors": error_count,
            "error_details": errors[:10]  # Return first 10 errors only
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Import failed: {str(e)}")


@router.patch("/{transaction_id}")
def update_transaction(
    transaction_id: int,
    merchant_name: str = None,
    category: str = None,
    amount: float = None,
    date: str = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update transaction details"""
    txn = db.query(Transaction).filter(
        Transaction.id == transaction_id,
        Transaction.user_id == current_user.id
    ).first()
    
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    # Update fields
    if merchant_name:
        txn.merchant_name = merchant_name
    if category:
        txn.category = category
    if amount is not None:
        txn.amount = amount
    if date:
        try:
            txn.date = datetime.strptime(date, '%Y-%m-%d')
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date format")
    
    db.commit()
    db.refresh(txn)
    
    return {
        "success": True,
        "transaction": {
            "id": txn.id,
            "date": txn.date.isoformat(),
            "amount": float(txn.amount),
            "merchant_name": txn.merchant_name,
            "category": txn.category
        }
    }


@router.delete("/{transaction_id}")
def delete_transaction(
    transaction_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a transaction"""
    txn = db.query(Transaction).filter(
        Transaction.id == transaction_id,
        Transaction.user_id == current_user.id
    ).first()
    
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    db.delete(txn)
    db.commit()
    
    return {"success": True, "message": "Transaction deleted"}
