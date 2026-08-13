import logging
import uuid
from datetime import datetime
from typing import List, Dict, Any, Optional

from pymongo import MongoClient
from pymongo.errors import ConnectionFailure, ServerSelectionTimeoutError

from sqlalchemy import create_engine, Column, String, Integer, Text, DateTime, JSON, ForeignKey
from sqlalchemy.orm import declarative_base, sessionmaker

from backend.config import settings

logger = logging.getLogger("flowcrm.database")
logging.basicConfig(level=logging.INFO)

# Global variables to track state
db_mode = "sqlite" # "mongodb" or "sqlite"
mongo_client = None
mongo_db = None

# SQLite Setup
Base = declarative_base()

class SQLUser(Base):
    __tablename__ = "users"
    id = Column(String, primary_key=True)
    email = Column(String, unique=True, index=True)
    name = Column(String)
    role = Column(String, default="employee")
    hashed_password = Column(String)

class SQLCustomer(Base):
    __tablename__ = "customers"
    id = Column(String, primary_key=True)
    name = Column(String, index=True)
    company = Column(String)
    email = Column(String)
    phone = Column(String)
    industry = Column(String)
    status = Column(String, default="New")
    lead_score = Column(Integer, default=50)
    lead_score_reasons = Column(JSON, default=list)
    assigned_employee_id = Column(String, nullable=True)
    last_contacted_at = Column(String, nullable=True)
    next_followup_at = Column(String, nullable=True)

class SQLTask(Base):
    __tablename__ = "tasks"
    id = Column(String, primary_key=True)
    title = Column(String)
    description = Column(Text, nullable=True)
    priority = Column(String, default="medium")
    status = Column(String, default="pending")
    due_date = Column(String, nullable=True)
    assigned_to_id = Column(String, nullable=True)
    customer_id = Column(String, nullable=True)
    created_at = Column(String)

class SQLActivity(Base):
    __tablename__ = "activities"
    id = Column(String, primary_key=True)
    customer_id = Column(String)
    user_id = Column(String)
    user_name = Column(String)
    type = Column(String)
    content = Column(Text)
    timestamp = Column(String)

# Initialize Session Factory for SQLite
engine = create_engine(settings.SQLITE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def init_db():
    global db_mode, mongo_client, mongo_db
    # Try connecting to MongoDB first
    try:
        logger.info(f"Attempting connection to MongoDB at {settings.MONGODB_URL}...")
        client = MongoClient(settings.MONGODB_URL, serverSelectionTimeoutMS=2000)
        # The ismaster command is cheap and explains if we can connect
        client.admin.command('ismaster')
        mongo_client = client
        mongo_db = client[settings.DATABASE_NAME]
        db_mode = "mongodb"
        logger.info("Successfully connected to MongoDB!")
    except (ConnectionFailure, ServerSelectionTimeoutError) as e:
        logger.warning(f"MongoDB connection failed: {e}. Falling back to local SQLite.")
        db_mode = "sqlite"
        Base.metadata.create_all(bind=engine)
        logger.info("SQLite database initialized.")

# DB CRUD Methods Abstracting DB implementation
class DatabaseManager:
    @staticmethod
    def _to_dict(obj) -> dict:
        if not obj:
            return None
        if isinstance(obj, dict):
            # Already dict (MongoDB)
            d = obj.copy()
            if "_id" in d:
                d["id"] = str(d["_id"])
                del d["_id"]
            return d
        
        # SQLAlchemy object
        d = {}
        for col in obj.__table__.columns:
            val = getattr(obj, col.name)
            d[col.name] = val
        return d

    # --- Users ---
    @classmethod
    def get_user_by_email(cls, email: str) -> Optional[dict]:
        if db_mode == "mongodb":
            user = mongo_db.users.find_one({"email": email})
            return cls._to_dict(user)
        else:
            db = SessionLocal()
            try:
                user = db.query(SQLUser).filter(SQLUser.email == email).first()
                return cls._to_dict(user)
            finally:
                db.close()

    @classmethod
    def get_user_by_id(cls, user_id: str) -> Optional[dict]:
        if db_mode == "mongodb":
            user = mongo_db.users.find_one({"_id": user_id})
            return cls._to_dict(user)
        else:
            db = SessionLocal()
            try:
                user = db.query(SQLUser).filter(SQLUser.id == user_id).first()
                return cls._to_dict(user)
            finally:
                db.close()

    @classmethod
    def create_user(cls, user_data: dict) -> dict:
        user_id = str(uuid.uuid4())
        user_data["id"] = user_id
        
        if db_mode == "mongodb":
            # For mongo we store using _id as key
            mongo_data = user_data.copy()
            mongo_data["_id"] = user_id
            del mongo_data["id"]
            mongo_db.users.insert_one(mongo_data)
            return user_data
        else:
            db = SessionLocal()
            try:
                sql_user = SQLUser(
                    id=user_id,
                    email=user_data["email"],
                    name=user_data["name"],
                    role=user_data.get("role", "employee"),
                    hashed_password=user_data["hashed_password"]
                )
                db.add(sql_user)
                db.commit()
                return user_data
            finally:
                db.close()

    @classmethod
    def get_users(cls) -> List[dict]:
        if db_mode == "mongodb":
            return [cls._to_dict(u) for u in mongo_db.users.find()]
        else:
            db = SessionLocal()
            try:
                users = db.query(SQLUser).all()
                return [cls._to_dict(u) for u in users]
            finally:
                db.close()

    # --- Customers ---
    @classmethod
    def get_customers(cls) -> List[dict]:
        if db_mode == "mongodb":
            return [cls._to_dict(c) for c in mongo_db.customers.find()]
        else:
            db = SessionLocal()
            try:
                customers = db.query(SQLCustomer).all()
                return [cls._to_dict(c) for c in customers]
            finally:
                db.close()

    @classmethod
    def get_customer(cls, customer_id: str) -> Optional[dict]:
        if db_mode == "mongodb":
            customer = mongo_db.customers.find_one({"_id": customer_id})
            return cls._to_dict(customer)
        else:
            db = SessionLocal()
            try:
                customer = db.query(SQLCustomer).filter(SQLCustomer.id == customer_id).first()
                return cls._to_dict(customer)
            finally:
                db.close()

    @classmethod
    def create_customer(cls, customer_data: dict) -> dict:
        customer_id = str(uuid.uuid4())
        customer_data["id"] = customer_id
        
        if db_mode == "mongodb":
            mongo_data = customer_data.copy()
            mongo_data["_id"] = customer_id
            del mongo_data["id"]
            mongo_db.customers.insert_one(mongo_data)
            return customer_data
        else:
            db = SessionLocal()
            try:
                sql_cust = SQLCustomer(
                    id=customer_id,
                    name=customer_data["name"],
                    company=customer_data["company"],
                    email=customer_data.get("email"),
                    phone=customer_data.get("phone"),
                    industry=customer_data.get("industry"),
                    status=customer_data.get("status", "New"),
                    lead_score=customer_data.get("lead_score", 50),
                    lead_score_reasons=customer_data.get("lead_score_reasons", []),
                    assigned_employee_id=customer_data.get("assigned_employee_id"),
                    last_contacted_at=customer_data.get("last_contacted_at"),
                    next_followup_at=customer_data.get("next_followup_at")
                )
                db.add(sql_cust)
                db.commit()
                return customer_data
            finally:
                db.close()

    @classmethod
    def update_customer(cls, customer_id: str, data: dict) -> Optional[dict]:
        if db_mode == "mongodb":
            # Remove id key if any
            if "id" in data:
                del data["id"]
            result = mongo_db.customers.update_one({"_id": customer_id}, {"$set": data})
            if result.matched_count > 0:
                return cls.get_customer(customer_id)
            return None
        else:
            db = SessionLocal()
            try:
                cust = db.query(SQLCustomer).filter(SQLCustomer.id == customer_id).first()
                if cust:
                    for key, val in data.items():
                        if key != "id":
                            setattr(cust, key, val)
                    db.commit()
                    return cls._to_dict(cust)
                return None
            finally:
                db.close()

    @classmethod
    def delete_customer(cls, customer_id: str) -> bool:
        if db_mode == "mongodb":
            res = mongo_db.customers.delete_one({"_id": customer_id})
            return res.deleted_count > 0
        else:
            db = SessionLocal()
            try:
                cust = db.query(SQLCustomer).filter(SQLCustomer.id == customer_id).first()
                if cust:
                    db.delete(cust)
                    db.commit()
                    return True
                return False
            finally:
                db.close()

    # --- Tasks ---
    @classmethod
    def get_tasks(cls) -> List[dict]:
        if db_mode == "mongodb":
            return [cls._to_dict(t) for t in mongo_db.tasks.find()]
        else:
            db = SessionLocal()
            try:
                tasks = db.query(SQLTask).all()
                return [cls._to_dict(t) for t in tasks]
            finally:
                db.close()

    @classmethod
    def get_task(cls, task_id: str) -> Optional[dict]:
        if db_mode == "mongodb":
            task = mongo_db.tasks.find_one({"_id": task_id})
            return cls._to_dict(task)
        else:
            db = SessionLocal()
            try:
                task = db.query(SQLTask).filter(SQLTask.id == task_id).first()
                return cls._to_dict(task)
            finally:
                db.close()

    @classmethod
    def create_task(cls, task_data: dict) -> dict:
        task_id = str(uuid.uuid4())
        task_data["id"] = task_id
        task_data["created_at"] = datetime.utcnow().isoformat()
        
        if db_mode == "mongodb":
            mongo_data = task_data.copy()
            mongo_data["_id"] = task_id
            del mongo_data["id"]
            mongo_db.tasks.insert_one(mongo_data)
            return task_data
        else:
            db = SessionLocal()
            try:
                sql_task = SQLTask(
                    id=task_id,
                    title=task_data["title"],
                    description=task_data.get("description"),
                    priority=task_data.get("priority", "medium"),
                    status=task_data.get("status", "pending"),
                    due_date=task_data.get("due_date"),
                    assigned_to_id=task_data.get("assigned_to_id"),
                    customer_id=task_data.get("customer_id"),
                    created_at=task_data["created_at"]
                )
                db.add(sql_task)
                db.commit()
                return task_data
            finally:
                db.close()

    @classmethod
    def update_task(cls, task_id: str, data: dict) -> Optional[dict]:
        if db_mode == "mongodb":
            if "id" in data:
                del data["id"]
            result = mongo_db.tasks.update_one({"_id": task_id}, {"$set": data})
            if result.matched_count > 0:
                return cls.get_task(task_id)
            return None
        else:
            db = SessionLocal()
            try:
                task = db.query(SQLTask).filter(SQLTask.id == task_id).first()
                if task:
                    for key, val in data.items():
                        if key != "id":
                            setattr(task, key, val)
                    db.commit()
                    return cls._to_dict(task)
                return None
            finally:
                db.close()

    @classmethod
    def delete_task(cls, task_id: str) -> bool:
        if db_mode == "mongodb":
            res = mongo_db.tasks.delete_one({"_id": task_id})
            return res.deleted_count > 0
        else:
            db = SessionLocal()
            try:
                task = db.query(SQLTask).filter(SQLTask.id == task_id).first()
                if task:
                    db.delete(task)
                    db.commit()
                    return True
                return False
            finally:
                db.close()

    # --- Activities ---
    @classmethod
    def get_activities(cls, customer_id: str) -> List[dict]:
        if db_mode == "mongodb":
            return [cls._to_dict(a) for a in mongo_db.activities.find({"customer_id": customer_id}).sort("timestamp", -1)]
        else:
            db = SessionLocal()
            try:
                activities = db.query(SQLActivity).filter(SQLActivity.customer_id == customer_id).order_by(SQLActivity.timestamp.desc()).all()
                return [cls._to_dict(a) for a in activities]
            finally:
                db.close()

    @classmethod
    def create_activity(cls, activity_data: dict) -> dict:
        activity_id = str(uuid.uuid4())
        activity_data["id"] = activity_id
        if "timestamp" not in activity_data:
            activity_data["timestamp"] = datetime.utcnow().isoformat()
            
        if db_mode == "mongodb":
            mongo_data = activity_data.copy()
            mongo_data["_id"] = activity_id
            del mongo_data["id"]
            mongo_db.activities.insert_one(mongo_data)
            return activity_data
        else:
            db = SessionLocal()
            try:
                sql_act = SQLActivity(
                    id=activity_id,
                    customer_id=activity_data["customer_id"],
                    user_id=activity_data["user_id"],
                    user_name=activity_data["user_name"],
                    type=activity_data["type"],
                    content=activity_data["content"],
                    timestamp=activity_data["timestamp"]
                )
                db.add(sql_act)
                db.commit()
                return activity_data
            finally:
                db.close()
