import logging
from typing import Dict, Any, Optional, List
from datetime import datetime
from backend.database import DatabaseManager

logger = logging.getLogger("flowcrm.communication_agent")

class CommunicationAgent:
    @staticmethod
    def send_email(
        customer_id: str,
        recipient_email: str,
        subject: str,
        body: str,
        user_id: str = "system",
        user_name: str = "System AI"
    ) -> Dict[str, Any]:
        """
        Simulates sending an email via SMTP/Resend API connector
        and automatically appends an email activity log to the customer's timeline.
        """
        logger.info(f"Dispatching email to {recipient_email} (Subject: '{subject}')")
        
        # Log activity on customer's timeline
        DatabaseManager.create_activity({
            "customer_id": customer_id,
            "user_id": user_id,
            "user_name": user_name,
            "type": "email",
            "content": f"📧 Sent Email to {recipient_email}\nSubject: {subject}\nBody: {body[:100]}..."
        })

        # Also update last_contacted_at on customer profile
        today_str = datetime.utcnow().date().isoformat()
        DatabaseManager.update_customer(customer_id, {"last_contacted_at": today_str})

        return {
            "status": "sent",
            "recipient": recipient_email,
            "subject": subject,
            "timestamp": datetime.utcnow().isoformat()
        }

    @staticmethod
    def initiate_call(
        customer_id: str,
        phone_number: str,
        note: Optional[str] = None,
        user_id: str = "system",
        user_name: str = "System AI"
    ) -> Dict[str, Any]:
        """
        Triggers click-to-call / Twilio voice connector link
        and appends call activity to the customer's timeline.
        """
        logger.info(f"Initiating call to {phone_number} for customer ID {customer_id}")

        call_note = note or f"Direct phone call dispatched to {phone_number}"
        
        # Log activity on customer's timeline
        DatabaseManager.create_activity({
            "customer_id": customer_id,
            "user_id": user_id,
            "user_name": user_name,
            "type": "call",
            "content": f"📞 Phone Call: {call_note}"
        })

        # Update last_contacted_at
        today_str = datetime.utcnow().date().isoformat()
        DatabaseManager.update_customer(customer_id, {"last_contacted_at": today_str})

        return {
            "status": "connected",
            "phone_number": phone_number,
            "dial_url": f"tel:{phone_number}",
            "timestamp": datetime.utcnow().isoformat()
        }

    @staticmethod
    def trigger_automation_on_status_change(
        customer: Dict[str, Any],
        old_status: str,
        new_status: str,
        user_id: str,
        user_name: str
    ):
        """
        Workflow Automation Trigger:
        Fires automated communications/actions when a customer changes pipeline stages.
        """
        cust_id = customer["id"]
        cust_name = customer["name"]
        company = customer["company"]
        cust_email = customer.get("email")

        # Automation 1: When moved to 'Contacted', auto-send intro follow-up email
        if new_status == "Contacted" and old_status != "Contacted" and cust_email:
            CommunicationAgent.send_email(
                customer_id=cust_id,
                recipient_email=cust_email,
                subject=f"Welcome to FlowCRM — {company}",
                body=f"Hi {cust_name},\n\nThank you for speaking with our team regarding {company}. We look forward to working with you!",
                user_id="automation_bot",
                user_name="⚡ FlowCRM Automation Bot"
            )

        # Automation 2: When moved to 'Proposal', auto-generate proposal task
        elif new_status == "Proposal" and old_status != "Proposal":
            from backend.agents.task_agent import TaskAgent
            TaskAgent.create_task(
                title=f"Draft & Send Formal Proposal for {company}",
                description=f"Automated workflow task triggered on pipeline progression to Proposal stage.",
                priority="high",
                status="pending",
                due_date=(datetime.utcnow().date()).isoformat(),
                customer_name_or_company=company,
                user_id="automation_bot",
                user_name="⚡ FlowCRM Automation Bot"
            )

        # Automation 3: When marked 'Won', log congratulations note
        elif new_status == "Won" and old_status != "Won":
            DatabaseManager.create_activity({
                "customer_id": cust_id,
                "user_id": "automation_bot",
                "user_name": "⚡ FlowCRM Automation Bot",
                "type": "note",
                "content": f"🎉 DEAL CLOSED WON! {company} has been converted into an active enterprise account."
            })
