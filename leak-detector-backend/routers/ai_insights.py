from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from routers.auth_router import get_current_user
from models import User
from routers.analytics import detect_leaks, get_summary
import os
from openai import OpenAI

router = APIRouter()

# Initialize OpenAI client (you'll need an API key)
# For demo, we'll create a mock response if no key is set
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
client = OpenAI(api_key=OPENAI_API_KEY) if OPENAI_API_KEY else None

def generate_ai_insights(summary_data: dict, leaks_data: dict) -> dict:
    """Generate AI insights from leak detection data"""
    
    # Build context for the AI
    total_spent = summary_data.get("total_spent", 0)
    leaks = leaks_data.get("leaks", [])
    leak_count = len(leaks)
    total_leak = leaks_data.get("total_leak_amount", 0)
    
    # Prepare leak summary for prompt
    leak_descriptions = []
    for leak in leaks:
        if leak["type"] in ["small_recurring", "subscription"]:
            leak_descriptions.append(
                f"- {leak.get('merchant', 'Unknown')}: ₹{leak['monthly_cost']}/month "
                f"({leak['frequency']} payments, total ₹{leak['total_cost']})"
            )
        else:
            leak_descriptions.append(
                f"- {leak['category']}: ₹{leak['total_cost']} (high spending)"
            )
    
    leak_text = "\n".join(leak_descriptions) if leak_descriptions else "No significant leaks detected."
    
    # If no OpenAI key, return mock response
    if not client:
        return {
            "summary": f"You spent ₹{total_spent:.2f} in this period. "
                      f"We detected {leak_count} potential financial leaks totaling ₹{total_leak:.2f}. "
                      f"This represents {(total_leak/total_spent*100) if total_spent > 0 else 0:.1f}% of your spending.",
            "recommendations": [
                "Review your recurring subscriptions and cancel unused ones",
                "Set spending limits for high-cost categories",
                "Consider switching to annual plans for better rates",
                "Track small recurring expenses - they add up quickly"
            ],
            "model": "mock (no API key)"
        }
    
    # Build prompt for OpenAI
    prompt = f"""You are a personal finance advisor. Analyze this spending data and provide actionable insights.

**Spending Summary:**
- Total spent: ₹{total_spent:.2f}
- Detected leaks: {leak_count}
- Total leak amount: ₹{total_leak:.2f}

**Leak Details:**
{leak_text}

Provide:
1. A brief 2-3 sentence summary of the financial situation
2. 3-5 specific, actionable recommendations to reduce leaks

Be concise, empathetic, and focus on practical steps. Use Indian Rupee (₹) for amounts.
"""

    try:
        response = client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[
                {"role": "system", "content": "You are a helpful personal finance advisor focused on identifying spending leaks and providing actionable advice."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.7,
            max_tokens=500
        )
        
        ai_text = response.choices[0].message.content.strip()
        
        # Parse into summary and recommendations
        lines = ai_text.split("\n")
        summary_lines = []
        rec_lines = []
        in_recommendations = False
        
        for line in lines:
            line = line.strip()
            if not line:
                continue
            if "recommendation" in line.lower() or line.startswith(("1.", "2.", "3.", "4.", "5.", "-", "•")):
                in_recommendations = True
            
            if in_recommendations:
                # Clean up recommendation line
                cleaned = line.lstrip("0123456789.-•* ")
                if cleaned:
                    rec_lines.append(cleaned)
            else:
                summary_lines.append(line)
        
        return {
            "summary": " ".join(summary_lines) if summary_lines else ai_text,
            "recommendations": rec_lines[:5] if rec_lines else [
                "Review and optimize your spending patterns",
                "Focus on reducing recurring subscriptions",
                "Set monthly budgets for major categories"
            ],
            "model": "gpt-3.5-turbo"
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI generation failed: {str(e)}")


@router.post("/generate")
def generate_insights(
    from_date: str = Query(...),
    to_date: str = Query(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Generate AI-powered insights for the given period"""
    
    # Get summary and leaks data
    summary_data = get_summary(
        from_date=from_date, 
        to_date=to_date, 
        current_user=current_user,  # This is the actual User object now
        db=db
    )
    leaks_data = detect_leaks(
        from_date=from_date, 
        to_date=to_date, 
        current_user=current_user,  # Same here
        db=db
    )
    
    # Generate AI insights
    insights = generate_ai_insights(summary_data, leaks_data)
    
    return {
        "period": {"from": from_date, "to": to_date},
        "summary": insights["summary"],
        "recommendations": insights["recommendations"],
        "data": {
            "total_spent": summary_data["total_spent"],
            "leak_count": leaks_data["leak_count"],
            "total_leak": leaks_data["total_leak_amount"]
        },
        "model": insights["model"]
    }


@router.get("/latest")
def get_latest_insights(db: Session = Depends(get_db)):
    """Get insights for the most recent month"""
    # Default to December 2025 for now
    return generate_insights(from_date="2025-12-01", to_date="2025-12-31", db=db)
