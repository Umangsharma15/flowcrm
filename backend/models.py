from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional, Any
from datetime import datetime

# User Schemas
class UserBase(BaseModel):
    email: EmailStr
    name: str
    role: str = "employee" # admin, manager, employee

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: str
    
    class Config:
        from_attributes = True

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

# Customer/Lead Schemas
class CustomerBase(BaseModel):
    name: str
    company: str
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    industry: Optional[str] = None
    status: str = "New" # New, Contacted, Qualified, Proposal, Negotiation, Won, Lost
    lead_score: int = 50
    lead_score_reasons: List[str] = []
    assigned_employee_id: Optional[str] = None
    last_contacted_at: Optional[str] = None
    next_followup_at: Optional[str] = None

class CustomerCreate(CustomerBase):
    pass

class CustomerUpdate(BaseModel):
    name: Optional[str] = None
    company: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    industry: Optional[str] = None
    status: Optional[str] = None
    lead_score: Optional[int] = None
    lead_score_reasons: Optional[List[str]] = None
    assigned_employee_id: Optional[str] = None
    last_contacted_at: Optional[str] = None
    next_followup_at: Optional[str] = None

class CustomerResponse(CustomerBase):
    id: str
    
    class Config:
        from_attributes = True

# Task Schemas
class TaskBase(BaseModel):
    title: str
    description: Optional[str] = None
    priority: str = "medium" # high, medium, low
    status: str = "pending" # pending, in_progress, completed
    due_date: Optional[str] = None
    assigned_to_id: Optional[str] = None
    customer_id: Optional[str] = None

class TaskCreate(TaskBase):
    pass

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    due_date: Optional[str] = None
    assigned_to_id: Optional[str] = None
    customer_id: Optional[str] = None

class TaskResponse(TaskBase):
    id: str
    created_at: str
    
    class Config:
        from_attributes = True

# Activity Schemas
class ActivityBase(BaseModel):
    customer_id: str
    type: str # status_change, email, call, task_created, note
    content: str

class ActivityCreate(ActivityBase):
    pass

class ActivityResponse(ActivityBase):
    id: str
    user_id: str
    user_name: str
    timestamp: str
    
    class Config:
        from_attributes = True

# AI Agent Schemas
class ChatMessage(BaseModel):
    sender: str # user, ai
    text: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class AIRequest(BaseModel):
    message: str

class AIResponse(BaseModel):
    response: str
    agent_used: str
    action_taken: bool = False
    action_details: Optional[dict] = None

# Analytics Schemas
class MetricSummary(BaseModel):
    total_leads: int
    total_tasks: int
    completed_tasks: int
    overdue_tasks: int

class PipelineStage(BaseModel):
    stage: str
    count: int

class PriorityStats(BaseModel):
    priority: str
    count: int

class TeamProductivity(BaseModel):
    employee_name: str
    completed_count: int

class SalesTimeline(BaseModel):
    month: str
    sales: float

# Communication & Automation Schemas
class SendEmailRequest(BaseModel):
    customer_id: str
    recipient_email: str
    subject: str
    body: str

class InitiateCallRequest(BaseModel):
    customer_id: str
    phone_number: str
    note: Optional[str] = "Click-to-call initiated"

class AutomationRule(BaseModel):
    event_type: str # status_change, task_assigned, inactivity_warning
    target_stage: Optional[str] = None
    action_type: str # auto_email, auto_task, notify_slack
    enabled: bool = True

