from typing import List, Dict, Any, Optional
from datetime import datetime
from backend.database import DatabaseManager

class TaskAgent:
    @staticmethod
    def create_task(
        title: str,
        description: Optional[str] = None,
        priority: str = "medium",
        status: str = "pending",
        due_date: Optional[str] = None,
        assigned_to_name_or_email: Optional[str] = None,
        customer_name_or_company: Optional[str] = None,
        user_id: str = "system",
        user_name: str = "System"
    ) -> Dict[str, Any]:
        assigned_to_id = None
        customer_id = None
        
        # 1. Resolve Employee Assignment
        if assigned_to_name_or_email:
            users = DatabaseManager.get_users()
            query = assigned_to_name_or_email.lower()
            for u in users:
                if query in u["name"].lower() or query in u["email"].lower():
                    assigned_to_id = u["id"]
                    break
                    
        # 2. Resolve Customer link
        if customer_name_or_company:
            customers = DatabaseManager.get_customers()
            query = customer_name_or_company.lower()
            for c in customers:
                if query in c["name"].lower() or query in c["company"].lower():
                    customer_id = c["id"]
                    break
                    
        task_data = {
            "title": title,
            "description": description,
            "priority": priority.lower(),
            "status": status.lower(),
            "due_date": due_date,
            "assigned_to_id": assigned_to_id,
            "customer_id": customer_id
        }
        
        new_task = DatabaseManager.create_task(task_data)
        
        # Log activity for Customer if linked
        if customer_id:
            DatabaseManager.create_activity({
                "customer_id": customer_id,
                "user_id": user_id,
                "user_name": user_name,
                "type": "task_created",
                "content": f"Task created: '{title}' (Priority: {priority}, Due: {due_date or 'None'})"
            })
            
        return new_task

    @staticmethod
    def update_task(
        task_id: str,
        update_data: Dict[str, Any],
        user_id: str = "system",
        user_name: str = "System"
    ) -> Optional[Dict[str, Any]]:
        old_task = DatabaseManager.get_task(task_id)
        if not old_task:
            return None
            
        # Resolve assignment if email/name is passed in update_data
        if "assigned_to_name_or_email" in update_data:
            name_query = update_data.pop("assigned_to_name_or_email")
            if name_query:
                users = DatabaseManager.get_users()
                query = name_query.lower()
                for u in users:
                    if query in u["name"].lower() or query in u["email"].lower():
                        update_data["assigned_to_id"] = u["id"]
                        break
                        
        updated = DatabaseManager.update_task(task_id, update_data)
        
        # Log activity if task status completes and customer is linked
        if updated and updated.get("customer_id"):
            if "status" in update_data and update_data["status"] == "completed" and old_task.get("status") != "completed":
                DatabaseManager.create_activity({
                    "customer_id": updated["customer_id"],
                    "user_id": user_id,
                    "user_name": user_name,
                    "type": "call" if "call" in updated["title"].lower() else "note",
                    "content": f"Task completed: '{updated['title']}'"
                })
                
        return updated

    @staticmethod
    def get_pending_tasks(assigned_to_id: Optional[str] = None) -> List[Dict[str, Any]]:
        tasks = DatabaseManager.get_tasks()
        results = []
        for t in tasks:
            if t["status"] != "completed":
                if assigned_to_id is None or t["assigned_to_id"] == assigned_to_id:
                    results.append(t)
        return results

    @staticmethod
    def get_overdue_tasks() -> List[Dict[str, Any]]:
        tasks = DatabaseManager.get_tasks()
        now_str = datetime.utcnow().date().isoformat()
        results = []
        for t in tasks:
            if t["status"] != "completed" and t.get("due_date"):
                # assume due_date is YYYY-MM-DD
                if t["due_date"] < now_str:
                    results.append(t)
        return results
