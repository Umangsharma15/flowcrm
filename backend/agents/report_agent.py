import os
from typing import Dict, Any
from backend.reports import (
    generate_customers_report,
    generate_tasks_report,
    generate_sales_report,
    generate_team_performance_report
)

class ReportAgent:
    @staticmethod
    def generate_report(report_type: str) -> Dict[str, Any]:
        report_type = report_type.lower()
        
        if "customer" in report_type:
            filename = generate_customers_report()
            title = "Customer Directory Report"
        elif "task" in report_type:
            # Check if high priority incomplete is requested
            incomplete_high = "high" in report_type or "incomplete" in report_type or "pending" in report_type
            filename = generate_tasks_report(filter_incomplete_high=incomplete_high)
            title = "High Priority Incomplete Tasks" if incomplete_high else "Task Directory Report"
        elif "sale" in report_type or "pipeline" in report_type:
            filename = generate_sales_report()
            title = "Sales & Pipeline Performance Report"
        elif "team" in report_type or "productivity" in report_type or "performance" in report_type:
            filename = generate_team_performance_report()
            title = "Team Performance & Productivity Report"
        else:
            # Default to customers
            filename = generate_customers_report()
            title = "Customer Directory Report (Default)"
            
        return {
            "title": title,
            "filename": filename,
            "download_url": f"/api/reports/download/{filename}"
        }
