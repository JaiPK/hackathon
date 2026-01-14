from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from database import get_db
from models import Transaction, User
from routers.auth_router import get_current_user
from datetime import datetime
from collections import defaultdict

router = APIRouter()

def get_summary(
    from_date: str,
    to_date: str,
    current_user: User,
    db: Session
):
    """Get spending summary for current user"""
    start = datetime.strptime(from_date, '%Y-%m-%d')
    end = datetime.strptime(to_date, '%Y-%m-%d')
    
    # Total spent for current user only
    total = db.query(func.sum(Transaction.amount)).filter(
        Transaction.user_id == current_user.id,
        Transaction.date >= start,
        Transaction.date <= end
    ).scalar() or 0.0
    
    # By category for current user
    by_category = db.query(
        Transaction.category,
        func.sum(Transaction.amount).label('total')
    ).filter(
        Transaction.user_id == current_user.id,
        Transaction.date >= start,
        Transaction.date <= end
    ).group_by(Transaction.category).all()
    
    category_breakdown = [
        {"category": cat, "amount": float(total)}
        for cat, total in by_category
    ]
    
    return {
        "period": {"from": from_date, "to": to_date},
        "total_spent": float(total),
        "by_category": category_breakdown
    }

@router.get("/summary")
def get_summary_endpoint(
    from_date: str = Query(...),
    to_date: str = Query(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """API endpoint for getting summary"""
    return get_summary(from_date, to_date, current_user, db)


def detect_leaks(
    from_date: str,
    to_date: str,
    current_user: User,
    db: Session
):
    """Detect leaks for current user only"""
    start = datetime.strptime(from_date, '%Y-%m-%d')
    end = datetime.strptime(to_date, '%Y-%m-%d')
    
    # Get current user's transactions only
    transactions = db.query(Transaction).filter(
        Transaction.user_id == current_user.id,
        Transaction.date >= start,
        Transaction.date <= end
    ).order_by(Transaction.date).all()
    
    leaks = []
    
    # Normalize merchant names helper
    def normalize_merchant(name: str) -> str:
        """Normalize merchant names for better pattern detection"""
        name = name.upper().strip()
        # Remove common suffixes
        name = name.replace(' INDIA', '').replace('*ORDER', '').replace(' LTD', '')
        # Remove extra spaces
        name = ' '.join(name.split())
        return name
    
    # Detect recurring subscriptions
    merchant_transactions = defaultdict(list)
    for t in transactions:
        normalized = normalize_merchant(t.merchant_name)
        merchant_transactions[normalized].append(t)
    
    for merchant, txns in merchant_transactions.items():
        if len(txns) >= 3:  # At least 3 occurrences to be considered recurring
            amounts = [t.amount for t in txns]
            avg_amount = sum(amounts) / len(amounts)
            
            # Check if amounts are similar (within 5% variance)
            is_recurring = all(
                abs(amt - avg_amount) / avg_amount < 0.05
                for amt in amounts
            )
            
            if is_recurring:
                monthly_cost = avg_amount
                total_cost = sum(amounts)
                
                leak_type = "small_recurring" if monthly_cost < 500 else "subscription"
                
                leaks.append({
                    "type": leak_type,
                    "merchant": merchant,
                    "category": txns[0].category,
                    "frequency": len(txns),
                    "monthly_cost": round(monthly_cost, 2),
                    "total_cost": round(total_cost, 2),
                    "description": f"Recurring payment of ₹{monthly_cost:.2f} ({len(txns)} times)"
                })
    
    # Detect category spikes
    category_totals = defaultdict(float)
    for t in transactions:
        category_totals[t.category] += t.amount
    
    sorted_categories = sorted(
        category_totals.items(),
        key=lambda x: x[1],
        reverse=True
    )
    
    for category, total in sorted_categories[:3]:
        if total > 5000:
            leaks.append({
                "type": "category_spike",
                "category": category,
                "total_cost": round(total, 2),
                "description": f"High spending in {category}: ₹{total:.2f}"
            })

    # Detect Micro-Leaks (User defined: ₹1 - ₹50)
    micro_leaks = [t for t in transactions if 1 <= t.amount <= 50]
    if micro_leaks:
        total_micro = sum(t.amount for t in micro_leaks)
        leaks.append({
            "type": "micro_leak",
            "merchant": "Various",
            "category": "Micro Spending",
            "total_cost": round(total_micro, 2),
            "description": f"Detected {len(micro_leaks)} tiny transactions (₹1-₹50) totaling ₹{total_micro:.2f}"
        })
    
    total_leak = sum(leak.get("total_cost", 0) for leak in leaks)
    
    return {
        "period": {"from": from_date, "to": to_date},
        "leak_count": len(leaks),
        "total_leak_amount": round(total_leak, 2),
        "leaks": leaks
    }

@router.post("/leaks/detect")
def detect_leaks_endpoint(
    from_date: str = Query(...),
    to_date: str = Query(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """API endpoint for leak detection"""
    return detect_leaks(from_date, to_date, current_user, db)
