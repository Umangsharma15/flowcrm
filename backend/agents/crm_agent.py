from typing import List, Dict, Any, Optional
from datetime import datetime
from backend.database import DatabaseManager

class CRMAgent:
    @staticmethod
    def create_customer(
        name: str,
        company: str,
        email: Optional[str] = None,
        phone: Optional[str] = None,
        industry: Optional[str] = None,
        status: str = "New",
        user_id: str = "system",
        user_name: str = "System"
    ) -> Dict[str, Any]:
        # Calculate initial lead score based on rule engine
        lead_score, reasons = CRMAgent.calculate_lead_score(company, industry)
        
        customer_data = {
            "name": name,
            "company": company,
            "email": email,
            "phone": phone,
            "industry": industry,
            "status": status,
            "lead_score": lead_score,
            "lead_score_reasons": reasons,
            "assigned_employee_id": None,
            "last_contacted_at": None,
            "next_followup_at": None
        }
        
        new_customer = DatabaseManager.create_customer(customer_data)
        
        # Log activity
        DatabaseManager.create_activity({
            "customer_id": new_customer["id"],
            "user_id": user_id,
            "user_name": user_name,
            "type": "note",
            "content": f"Customer created: {name} from {company} (Status: {status})"
        })
        
        return new_customer

    @staticmethod
    def update_customer(
        customer_id: str,
        update_data: Dict[str, Any],
        user_id: str = "system",
        user_name: str = "System"
    ) -> Optional[Dict[str, Any]]:
        old_customer = DatabaseManager.get_customer(customer_id)
        if not old_customer:
            return None
            
        updated = DatabaseManager.update_customer(customer_id, update_data)
        
        # Log activities if status or assignment changes
        if "status" in update_data and update_data["status"] != old_customer.get("status"):
            old_status = old_customer.get('status', 'New')
            new_status = update_data['status']
            DatabaseManager.create_activity({
                "customer_id": customer_id,
                "user_id": user_id,
                "user_name": user_name,
                "type": "status_change",
                "content": f"Status changed: {old_status} → {new_status}"
            })

            # Fire Workflow Automations
            from backend.agents.communication_agent import CommunicationAgent
            CommunicationAgent.trigger_automation_on_status_change(
                customer=updated,
                old_status=old_status,
                new_status=new_status,
                user_id=user_id,
                user_name=user_name
            )
            
        if "assigned_employee_id" in update_data and update_data["assigned_employee_id"] != old_customer.get("assigned_employee_id"):
            emp_name = "Unassigned"
            if update_data["assigned_employee_id"]:
                emp = DatabaseManager.get_user_by_id(update_data["assigned_employee_id"])
                if emp:
                    emp_name = emp["name"]
            DatabaseManager.create_activity({
                "customer_id": customer_id,
                "user_id": user_id,
                "user_name": user_name,
                "type": "note",
                "content": f"Customer assigned to {emp_name}"
            })
            
        return updated

    @staticmethod
    def search_customers(query: str) -> List[Dict[str, Any]]:
        customers = DatabaseManager.get_customers()
        query = query.lower()
        results = []
        for c in customers:
            if (query in c["name"].lower() or 
                query in c["company"].lower() or 
                (c.get("email") and query in c["email"].lower()) or 
                (c.get("industry") and query in c["industry"].lower())):
                results.append(c)
        return results

    @staticmethod
    def get_customer_details(name_or_company: str) -> Optional[Dict[str, Any]]:
        customers = DatabaseManager.get_customers()
        query = name_or_company.lower()
        for c in customers:
            if query in c["name"].lower() or query in c["company"].lower():
                # Attach activities
                c["activities"] = DatabaseManager.get_activities(c["id"])
                return c
        return None

    @staticmethod
    def calculate_lead_score(company: str, industry: Optional[str]) -> tuple[int, List[str]]:
        score = 50
        reasons = ["Base starting score"]
        
        # Company size proxy by keywords
        co_upper = company.upper()
        if "TECHNOLOGIES" in co_upper or "CORP" in co_upper or "GLOBAL" in co_upper or "INC" in co_upper:
            score += 15
            reasons.append("Company name suggests established entity (+15)")
        if "LLP" in co_upper or "PVT" in co_upper:
            score += 5
            reasons.append("Private limited structure (+5)")
            
        # Industry analysis
        if industry:
            ind_lower = industry.lower()
            if ind_lower in ["software", "technology", "finance", "healthcare", "saas"]:
                score += 20
                reasons.append(f"High-value industry: {industry} (+20)")
            elif ind_lower in ["retail", "education", "consulting"]:
                score += 10
                reasons.append(f"Medium-value industry: {industry} (+10)")
            else:
                score += 5
                reasons.append(f"Standard industry: {industry} (+5)")
        else:
            reasons.append("Industry not specified")
            
        # Cap score at 100
        score = min(score, 100)
        return score, reasons
