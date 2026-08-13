import os
from datetime import datetime
from typing import List, Dict, Any
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
from backend.database import DatabaseManager

# Ensure reports directory exists
REPORTS_DIR = os.path.join(os.path.dirname(__file__), "static", "reports")
os.makedirs(REPORTS_DIR, exist_ok=True)

# Styles for a premium look
HEADER_FONT = Font(name="Segoe UI", size=11, bold=True, color="FFFFFF")
HEADER_FILL = PatternFill(start_color="1E293B", end_color="1E293B", fill_type="solid") # Slate 800
REGULAR_FONT = Font(name="Segoe UI", size=10)
ALIGN_LEFT = Alignment(horizontal="left", vertical="center")
ALIGN_CENTER = Alignment(horizontal="center", vertical="center")
ALIGN_RIGHT = Alignment(horizontal="right", vertical="center")

THIN_BORDER = Border(
    left=Side(style='thin', color='E2E8F0'),
    right=Side(style='thin', color='E2E8F0'),
    top=Side(style='thin', color='E2E8F0'),
    bottom=Side(style='thin', color='E2E8F0')
)

def create_styled_sheet(wb: Workbook, sheet_name: str, headers: List[str], rows: List[List[Any]]):
    # Retrieve active or create
    if wb.active.title == "Sheet":
        ws = wb.active
        ws.title = sheet_name
    else:
        ws = wb.create_sheet(title=sheet_name)
        
    # Set gridlines
    ws.views.sheetView[0].showGridLines = True
    
    # Write header
    ws.append(headers)
    for col_num, header in enumerate(headers, 1):
        cell = ws.cell(row=1, column=col_num)
        cell.font = HEADER_FONT
        cell.fill = HEADER_FILL
        cell.alignment = ALIGN_CENTER
        cell.border = THIN_BORDER
        ws.row_dimensions[1].height = 24
        
    # Write rows
    for row_num, row_data in enumerate(rows, 2):
        ws.append(row_data)
        ws.row_dimensions[row_num].height = 20
        for col_num, val in enumerate(row_data, 1):
            cell = ws.cell(row=row_num, column=col_num)
            cell.font = REGULAR_FONT
            cell.border = THIN_BORDER
            
            # Formatting alignment based on values
            if isinstance(val, (int, float)):
                cell.alignment = ALIGN_RIGHT
            elif isinstance(val, str) and (val.startswith("20") or "-" in val or ":" in val): # Simple date check
                cell.alignment = ALIGN_CENTER
            elif val in ["New", "Contacted", "Qualified", "Proposal", "Negotiation", "Won", "Lost", "High", "Medium", "Low", "Pending", "In Progress", "Completed"]:
                cell.alignment = ALIGN_CENTER
            else:
                cell.alignment = ALIGN_LEFT
                
    # Auto-fit column widths
    for col in ws.columns:
        max_len = 0
        col_letter = get_column_letter(col[0].column)
        for cell in col:
            val_str = str(cell.value or "")
            if len(val_str) > max_len:
                max_len = len(val_str)
        ws.column_dimensions[col_letter].width = max(max_len + 3, 12)

def generate_customers_report(filename: str = "customers.xlsx") -> str:
    customers = DatabaseManager.get_customers()
    users = {u["id"]: u["name"] for u in DatabaseManager.get_users()}
    
    headers = [
        "Customer Name", "Company", "Email", "Phone", "Industry", 
        "Status", "Lead Score", "Assigned Employee", "Last Contacted", "Next Follow-up"
    ]
    
    rows = []
    for c in customers:
        assigned_to = users.get(c.get("assigned_employee_id"), "Unassigned")
        rows.append([
            c.get("name"),
            c.get("company"),
            c.get("email") or "",
            c.get("phone") or "",
            c.get("industry") or "",
            c.get("status"),
            c.get("lead_score"),
            assigned_to,
            c.get("last_contacted_at") or "Never",
            c.get("next_followup_at") or "None"
        ])
        
    wb = Workbook()
    create_styled_sheet(wb, "Customers", headers, rows)
    
    filepath = os.path.join(REPORTS_DIR, filename)
    wb.save(filepath)
    return filename

def generate_tasks_report(filename: str = "tasks.xlsx", filter_incomplete_high: bool = False) -> str:
    tasks = DatabaseManager.get_tasks()
    users = {u["id"]: u["name"] for u in DatabaseManager.get_users()}
    customers = {c["id"]: c["name"] for c in DatabaseManager.get_customers()}
    
    headers = [
        "Task Title", "Description", "Priority", "Status", "Due Date", "Assigned To", "Customer Associated", "Created At"
    ]
    
    rows = []
    for t in tasks:
        if filter_incomplete_high:
            if t.get("priority") != "high" or t.get("status") == "completed":
                continue
                
        assigned_to = users.get(t.get("assigned_to_id"), "Unassigned")
        customer = customers.get(t.get("customer_id"), "None")
        
        rows.append([
            t.get("title"),
            t.get("description") or "",
            t.get("priority", "medium").capitalize(),
            t.get("status", "pending").replace("_", " ").capitalize(),
            t.get("due_date") or "None",
            assigned_to,
            customer,
            t.get("created_at")[:10] if t.get("created_at") else ""
        ])
        
    wb = Workbook()
    create_styled_sheet(wb, "Tasks", headers, rows)
    
    filepath = os.path.join(REPORTS_DIR, filename)
    wb.save(filepath)
    return filename

def generate_sales_report(filename: str = "sales_report.xlsx") -> str:
    customers = DatabaseManager.get_customers()
    
    # 1. Pipeline Breakdown
    status_counts = {}
    for c in customers:
        status = c.get("status", "New")
        status_counts[status] = status_counts.get(status, 0) + 1
        
    pipeline_headers = ["Pipeline Stage", "Lead Count"]
    pipeline_rows = [[k, v] for k, v in status_counts.items()]
    
    # 2. Metrics Summary
    total_leads = len(customers)
    won_leads = status_counts.get("Won", 0)
    lost_leads = status_counts.get("Lost", 0)
    in_pipeline = total_leads - won_leads - lost_leads
    conversion_rate = f"{(won_leads / total_leads * 100):.2f}%" if total_leads > 0 else "0.00%"
    
    summary_headers = ["Metric", "Value"]
    summary_rows = [
        ["Total Leads", total_leads],
        ["Closed Won", won_leads],
        ["Closed Lost", lost_leads],
        ["In Pipeline", in_pipeline],
        ["Conversion Rate", conversion_rate]
    ]
    
    wb = Workbook()
    create_styled_sheet(wb, "Summary", summary_headers, summary_rows)
    create_styled_sheet(wb, "Pipeline Breakdown", pipeline_headers, pipeline_rows)
    
    filepath = os.path.join(REPORTS_DIR, filename)
    wb.save(filepath)
    return filename

def generate_team_performance_report(filename: str = "team_performance.xlsx") -> str:
    users = DatabaseManager.get_users()
    tasks = DatabaseManager.get_tasks()
    
    user_task_stats = {}
    for u in users:
        user_task_stats[u["id"]] = {
            "Employee Name": u["name"],
            "Role": u["role"],
            "Pending Tasks": 0,
            "In Progress Tasks": 0,
            "Completed Tasks": 0,
            "Total Tasks Assigned": 0
        }
        
    for t in tasks:
        assignee_id = t.get("assigned_to_id")
        if assignee_id in user_task_stats:
            status = t.get("status", "pending")
            user_task_stats[assignee_id]["Total Tasks Assigned"] += 1
            if status == "completed":
                user_task_stats[assignee_id]["Completed Tasks"] += 1
            elif status == "in_progress":
                user_task_stats[assignee_id]["In Progress Tasks"] += 1
            else:
                user_task_stats[assignee_id]["Pending Tasks"] += 1
                
    headers = [
        "Employee Name", "Role", "Pending Tasks", "In Progress Tasks", "Completed Tasks", "Total Tasks Assigned"
    ]
    
    rows = []
    for stats in user_task_stats.values():
        rows.append([
            stats["Employee Name"],
            stats["Role"].capitalize(),
            stats["Pending Tasks"],
            stats["In Progress Tasks"],
            stats["Completed Tasks"],
            stats["Total Tasks Assigned"]
        ])
        
    wb = Workbook()
    create_styled_sheet(wb, "Team Productivity", headers, rows)
    
    filepath = os.path.join(REPORTS_DIR, filename)
    wb.save(filepath)
    return filename
