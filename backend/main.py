import os
import shutil
from fastapi import FastAPI, Depends, HTTPException, status, APIRouter
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from typing import List, Dict, Any, Optional

from backend.config import settings
from backend.database import DatabaseManager, init_db, db_mode
from backend.models import (
    UserCreate, UserResponse, UserLogin, Token,
    CustomerCreate, CustomerUpdate, CustomerResponse,
    TaskCreate, TaskUpdate, TaskResponse,
    ActivityResponse,
    AIRequest, AIResponse
)
from backend.auth import (
    get_password_hash, verify_password, create_access_token,
    get_current_user, allow_admin, allow_manager, allow_employee
)
from backend.agents.agent_manager import AgentManager
from backend.agents.crm_agent import CRMAgent
from backend.agents.task_agent import TaskAgent
from backend.agents.analytics_agent import AnalyticsAgent
from backend.agents.report_agent import ReportAgent

app = FastAPI(title="FlowCRM API", version="1.0.0")

# CORS Setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict to frontend domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Startup DB initialization and seeding
@app.on_event("startup")
def startup_event():
    init_db()
    seed_database()

# Seed database helper
def seed_database():
    existing_users = DatabaseManager.get_users()
    if not existing_users:
        # Create default users
        admin_data = {
            "email": "admin@flowcrm.com",
            "name": "Umang Admin",
            "role": "admin",
            "hashed_password": get_password_hash("admin123")
        }
        manager_data = {
            "email": "manager@flowcrm.com",
            "name": "Sarah Manager",
            "role": "manager",
            "hashed_password": get_password_hash("manager123")
        }
        emp1_data = {
            "email": "rahul@flowcrm.com",
            "name": "Rahul Kumar",
            "role": "employee",
            "hashed_password": get_password_hash("rahul123")
        }
        emp2_data = {
            "email": "john@flowcrm.com",
            "name": "John Doe",
            "role": "employee",
            "hashed_password": get_password_hash("john123")
        }
        
        admin = DatabaseManager.create_user(admin_data)
        manager = DatabaseManager.create_user(manager_data)
        rahul = DatabaseManager.create_user(emp1_data)
        john = DatabaseManager.create_user(emp2_data)
        
        # Create default customers
        cust1 = CRMAgent.create_customer("ABC Technologies", "ABC Group", "contact@abc.com", "9876543210", "Software", "Qualified")
        cust2 = CRMAgent.create_customer("Microsoft Corp", "Microsoft", "deals@microsoft.com", "1234567890", "Technology", "Negotiation")
        cust3 = CRMAgent.create_customer("Acme Corp", "Acme Inc", "support@acme.com", "55512345", "Manufacturing", "New")
        cust4 = CRMAgent.create_customer("Google LLC", "Google", "cloud@google.com", "88899900", "Technology", "Won")
        cust5 = CRMAgent.create_customer("Nexa Retail", "Nexa", "info@nexa.com", "44433322", "Retail", "Lost")
        
        # Update some customer parameters manually
        CRMAgent.update_customer(cust1["id"], {"assigned_employee_id": rahul["id"]})
        CRMAgent.update_customer(cust2["id"], {"assigned_employee_id": john["id"]})
        CRMAgent.update_customer(cust3["id"], {"assigned_employee_id": rahul["id"]})
        CRMAgent.update_customer(cust4["id"], {"assigned_employee_id": john["id"]})
        
        # Create default tasks
        TaskAgent.create_task("Call ABC Technologies to verify budget", "Check if budget is approved for CRM expansion", "high", "pending", "2026-08-20", "rahul@flowcrm.com", "ABC Technologies")
        TaskAgent.create_task("Draft proposal contract for Microsoft", "Prepare negotiation document and send via email", "medium", "in_progress", "2026-08-22", "john@flowcrm.com", "Microsoft Corp")
        TaskAgent.create_task("Acme Corp initial intro call", "Introduce platform features", "low", "completed", "2026-08-10", "rahul@flowcrm.com", "Acme Corp")
        TaskAgent.create_task("Setup onboarding session with Google Cloud Team", "Configure default admin and tenant layout", "high", "pending", "2026-08-25", "john@flowcrm.com", "Google LLC")
        
        # Seed an overdue task
        TaskAgent.create_task("Send follow-up details to Nexa Retail", "Explain why deal was marked as Lost and save notes", "medium", "pending", "2026-08-01", "rahul@flowcrm.com", "Nexa Retail")

# Mount reports directory for downloads
REPORTS_DIR = os.path.join(os.path.dirname(__file__), "static", "reports")
os.makedirs(REPORTS_DIR, exist_ok=True)
app.mount("/static", StaticFiles(directory=os.path.join(os.path.dirname(__file__), "static")), name="static")

# Routers
auth_router = APIRouter(prefix="/api/auth", tags=["Auth"])
customer_router = APIRouter(prefix="/api/customers", tags=["Customers"])
task_router = APIRouter(prefix="/api/tasks", tags=["Tasks"])
analytics_router = APIRouter(prefix="/api/analytics", tags=["Analytics"])
report_router = APIRouter(prefix="/api/reports", tags=["Reports"])
ai_router = APIRouter(prefix="/api/ai", tags=["AI"])
comm_router = APIRouter(prefix="/api/communications", tags=["Communications"])

# --- COMMUNICATIONS ENDPOINTS ---
@comm_router.post("/email")
def send_email_endpoint(payload: Dict[str, str], current_user: dict = Depends(allow_employee)):
    from backend.agents.communication_agent import CommunicationAgent
    return CommunicationAgent.send_email(
        customer_id=payload.get("customer_id", ""),
        recipient_email=payload.get("recipient_email", ""),
        subject=payload.get("subject", "Follow up"),
        body=payload.get("body", ""),
        user_id=current_user["id"],
        user_name=current_user["name"]
    )

@comm_router.post("/call")
def initiate_call_endpoint(payload: Dict[str, str], current_user: dict = Depends(allow_employee)):
    from backend.agents.communication_agent import CommunicationAgent
    return CommunicationAgent.initiate_call(
        customer_id=payload.get("customer_id", ""),
        phone_number=payload.get("phone_number", ""),
        note=payload.get("note", "Click-to-call initiated"),
        user_id=current_user["id"],
        user_name=current_user["name"]
    )

# --- AUTH ENDPOINTS ---
@auth_router.post("/register", response_model=UserResponse)
def register(user: UserCreate):
    existing = DatabaseManager.get_user_by_email(user.email)
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed_pwd = get_password_hash(user.password)
    user_dict = user.dict()
    del user_dict["password"]
    user_dict["hashed_password"] = hashed_pwd
    
    new_user = DatabaseManager.create_user(user_dict)
    return new_user

@auth_router.post("/login", response_model=Token)
def login(login_data: UserLogin):
    user = DatabaseManager.get_user_by_email(login_data.email)
    if not user or not verify_password(login_data.password, user["hashed_password"]):
        raise HTTPException(status_code=400, detail="Incorrect email or password")
        
    access_token = create_access_token(data={"sub": user["email"]})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }

@auth_router.get("/me", response_model=UserResponse)
def get_me(current_user: dict = Depends(get_current_user)):
    return current_user

@auth_router.get("/employees", response_model=List[UserResponse])
def get_employees(current_user: dict = Depends(allow_employee)):
    users = DatabaseManager.get_users()
    # Return basic info, hide password
    return [u for u in users]

# --- CUSTOMER ENDPOINTS ---
@customer_router.get("", response_model=List[CustomerResponse])
def get_customers(current_user: dict = Depends(allow_employee)):
    return DatabaseManager.get_customers()

@customer_router.post("", response_model=CustomerResponse)
def create_customer(customer: CustomerCreate, current_user: dict = Depends(allow_manager)):
    return CRMAgent.create_customer(
        name=customer.name,
        company=customer.company,
        email=customer.email,
        phone=customer.phone,
        industry=customer.industry,
        status=customer.status,
        user_id=current_user["id"],
        user_name=current_user["name"]
    )

@customer_router.get("/{customer_id}", response_model=CustomerResponse)
def get_customer(customer_id: str, current_user: dict = Depends(allow_employee)):
    cust = DatabaseManager.get_customer(customer_id)
    if not cust:
        raise HTTPException(status_code=404, detail="Customer not found")
    return cust

@customer_router.put("/{customer_id}", response_model=CustomerResponse)
def update_customer(customer_id: str, data: CustomerUpdate, current_user: dict = Depends(allow_employee)):
    update_dict = {k: v for k, v in data.dict(exclude_unset=True).items()}
    updated = CRMAgent.update_customer(customer_id, update_dict, user_id=current_user["id"], user_name=current_user["name"])
    if not updated:
        raise HTTPException(status_code=404, detail="Customer not found")
    return updated

@customer_router.delete("/{customer_id}")
def delete_customer(customer_id: str, current_user: dict = Depends(allow_admin)):
    success = DatabaseManager.delete_customer(customer_id)
    if not success:
        raise HTTPException(status_code=404, detail="Customer not found")
    return {"message": "Customer deleted successfully"}

@customer_router.get("/{customer_id}/activities", response_model=List[ActivityResponse])
def get_customer_activities(customer_id: str, current_user: dict = Depends(allow_employee)):
    return DatabaseManager.get_activities(customer_id)

@customer_router.post("/{customer_id}/activities", response_model=ActivityResponse)
def add_customer_activity(customer_id: str, activity_content: Dict[str, str], current_user: dict = Depends(allow_employee)):
    act = {
        "customer_id": customer_id,
        "user_id": current_user["id"],
        "user_name": current_user["name"],
        "type": activity_content.get("type", "note"),
        "content": activity_content.get("content", "")
    }
    return DatabaseManager.create_activity(act)

# --- TASK ENDPOINTS ---
@task_router.get("", response_model=List[TaskResponse])
def get_tasks(current_user: dict = Depends(allow_employee)):
    # Employees can view all tasks, or filter in UI
    return DatabaseManager.get_tasks()

@task_router.post("", response_model=TaskResponse)
def create_task(task: TaskCreate, current_user: dict = Depends(allow_manager)):
    # Managers and Admins can create tasks
    return TaskAgent.create_task(
        title=task.title,
        description=task.description,
        priority=task.priority,
        status=task.status,
        due_date=task.due_date,
        assigned_to_name_or_email=task.assigned_to_id, # resolved in agent
        customer_name_or_company=task.customer_id, # resolved in agent
        user_id=current_user["id"],
        user_name=current_user["name"]
    )

@task_router.put("/{task_id}", response_model=TaskResponse)
def update_task(task_id: str, data: TaskUpdate, current_user: dict = Depends(allow_employee)):
    # Employees can update status, managers can edit everything
    update_dict = {k: v for k, v in data.dict(exclude_unset=True).items()}
    updated = TaskAgent.update_task(task_id, update_dict, user_id=current_user["id"], user_name=current_user["name"])
    if not updated:
        raise HTTPException(status_code=404, detail="Task not found")
    return updated

@task_router.delete("/{task_id}")
def delete_task(task_id: str, current_user: dict = Depends(allow_manager)):
    success = DatabaseManager.delete_task(task_id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")
    return {"message": "Task deleted successfully"}

# --- ANALYTICS ENDPOINTS ---
@analytics_router.get("/dashboard")
def get_dashboard(current_user: dict = Depends(allow_employee)):
    return AnalyticsAgent.get_dashboard_summary()

# --- REPORTS ENDPOINTS ---
@report_router.post("/generate")
def generate_report(payload: Dict[str, str], current_user: dict = Depends(allow_manager)):
    report_type = payload.get("type", "customers")
    res = ReportAgent.generate_report(report_type)
    return res

@report_router.get("/download/{filename}")
def download_report(filename: str):
    filepath = os.path.join(REPORTS_DIR, filename)
    if not os.path.exists(filepath):
        raise HTTPException(status_code=404, detail="Report not found")
    return FileResponse(filepath, media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", filename=filename)

# --- AI ENDPOINTS ---
@ai_router.post("/chat", response_model=AIResponse)
def ai_chat(req: AIRequest, current_user: dict = Depends(allow_employee)):
    result = AgentManager.process_query(
        query=req.message,
        user_id=current_user["id"],
        user_name=current_user["name"]
    )
    return result

# Include Routers
app.include_router(auth_router)
app.include_router(customer_router)
app.include_router(task_router)
app.include_router(analytics_router)
app.include_router(report_router)
app.include_router(ai_router)
app.include_router(comm_router)
