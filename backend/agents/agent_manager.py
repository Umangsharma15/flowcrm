import json
import logging
import re
import requests
from datetime import datetime, timedelta
from typing import Dict, Any, Optional

from backend.config import settings
from backend.agents.crm_agent import CRMAgent
from backend.agents.task_agent import TaskAgent
from backend.agents.analytics_agent import AnalyticsAgent
from backend.agents.report_agent import ReportAgent

logger = logging.getLogger("flowcrm.agent_manager")

class AgentManager:
    @staticmethod
    def process_query(query: str, user_id: str, user_name: str) -> Dict[str, Any]:
        """
        Processes a natural language query. 
        Routes to the correct agent/tool, executes it, and returns the response.
        """
        logger.info(f"Processing query: '{query}' by user {user_name}")
        
        # 1. Get structured routing from AI (Mistral) or Local Rules Fallback
        routing = None
        if settings.MISTRAL_API_KEY:
            try:
                routing = AgentManager.query_mistral(query)
            except Exception as e:
                logger.error(f"Mistral API query failed: {e}. Falling back to rule-based routing.")
                routing = AgentManager.rule_based_routing(query)
        else:
            logger.info("Mistral API Key not set. Using rule-based routing fallback.")
            routing = AgentManager.rule_based_routing(query)
            
        if not routing:
            return {
                "response": "I'm sorry, I couldn't understand that command. Try asking something like: 'Create a high priority task for Rahul' or 'Generate an Excel report of customers'.",
                "agent_used": "system",
                "action_taken": False
            }
            
        agent = routing.get("agent")
        tool = routing.get("tool")
        args = routing.get("args") or {}
        reply = routing.get("reply", "")
        
        # 2. Execute the tool if specified
        action_details = {}
        action_taken = False
        
        if agent and tool:
            try:
                # Add user context to tools where relevant
                if tool in ["create_customer", "update_customer", "create_task", "update_task"]:
                    args["user_id"] = user_id
                    args["user_name"] = user_name
                    
                # Route and execute
                if agent == "crm":
                    if tool == "create_customer":
                        res = CRMAgent.create_customer(**args)
                        action_details = {"customer": res}
                        action_taken = True
                    elif tool == "update_customer":
                        res = CRMAgent.update_customer(**args)
                        action_details = {"customer": res}
                        action_taken = True
                    elif tool == "search_customers":
                        res = CRMAgent.search_customers(**args)
                        action_details = {"customers": res}
                        action_taken = True
                        reply = f"Here are the customers matching '{args.get('query')}':\n" + "\n".join([f"- {c['name']} ({c['company']})" for c in res[:5]])
                    elif tool == "get_customer_details":
                        res = CRMAgent.get_customer_details(**args)
                        action_details = {"customer": res}
                        action_taken = True
                        if res:
                            reply = f"Customer Details for {res['name']} ({res['company']}):\nStatus: {res['status']}\nLead Score: {res['lead_score']}/100\nAssigned: {res.get('assigned_employee_id') or 'Unassigned'}"
                        else:
                            reply = f"Could not find details for customer '{args.get('name_or_company')}'."
                            
                elif agent == "task":
                    if tool == "create_task":
                        res = TaskAgent.create_task(**args)
                        action_details = {"task": res}
                        action_taken = True
                    elif tool == "update_task":
                        res = TaskAgent.update_task(**args)
                        action_details = {"task": res}
                        action_taken = True
                    elif tool == "get_pending_tasks":
                        res = TaskAgent.get_pending_tasks(**args)
                        action_details = {"tasks": res}
                        action_taken = True
                        reply = f"You have {len(res)} pending tasks:\n" + "\n".join([f"- {t['title']} (Due: {t.get('due_date') or 'None'})" for t in res[:5]])
                    elif tool == "get_overdue_tasks":
                        res = TaskAgent.get_overdue_tasks()
                        action_details = {"tasks": res}
                        action_taken = True
                        reply = f"Found {len(res)} overdue tasks:\n" + "\n".join([f"- {t['title']} (Due: {t.get('due_date')})" for t in res[:5]])
                        
                elif agent == "analytics":
                    if tool == "get_dashboard_summary":
                        res = AnalyticsAgent.get_dashboard_summary()
                        action_details = {"analytics": res}
                        action_taken = True
                        metrics = res["metrics"]
                        reply = f"CRM Dashboard Summary:\n- Total Leads: {metrics['total_leads']}\n- Tasks: {metrics['total_tasks']} ({metrics['completed_tasks']} Completed, {metrics['overdue_tasks']} Overdue)"
                        
                elif agent == "report":
                    if tool == "generate_report":
                        res = ReportAgent.generate_report(**args)
                        action_details = {"report": res}
                        action_taken = True
                        reply = f"✅ Report generated: {res['title']}. You can download it here: [Download Report]({res['download_url']})"
                        
                elif agent == "communication":
                    from backend.agents.communication_agent import CommunicationAgent
                    if tool == "send_email":
                        res = CommunicationAgent.send_email(
                            customer_id=args.get("customer_id", ""),
                            recipient_email=args.get("recipient_email", ""),
                            subject=args.get("subject", "CRM Follow-up"),
                            body=args.get("body", ""),
                            user_id=user_id,
                            user_name=user_name
                        )
                        action_details = {"email": res}
                        action_taken = True
                        reply = f"📧 Email sent to {args.get('recipient_email')}\nSubject: {args.get('subject')}"
                    elif tool == "initiate_call":
                        res = CommunicationAgent.initiate_call(
                            customer_id=args.get("customer_id", ""),
                            phone_number=args.get("phone_number", ""),
                            note=args.get("note", "AI Click-to-call"),
                            user_id=user_id,
                            user_name=user_name
                        )
                        action_details = {"call": res}
                        action_taken = True
                        reply = f"📞 Call initiated to {args.get('phone_number')}"
            except Exception as e:
                logger.error(f"Error executing tool {agent}.{tool}: {e}")
                reply = f"I understood your request to run {tool}, but encountered an error: {str(e)}"
                
        return {
            "response": reply,
            "agent_used": agent or "chatbot",
            "action_taken": action_taken,
            "action_details": action_details
        }

    @staticmethod
    def query_mistral(query: str) -> Optional[Dict[str, Any]]:
        url = "https://api.mistral.ai/v1/chat/completions"
        headers = {
            "Authorization": f"Bearer {settings.MISTRAL_API_KEY}",
            "Content-Type": "application/json"
        }
        
        system_prompt = """You are the Core Orchestrator Agent for FlowCRM, an AI-powered CRM.
Analyze the user command and map it to one of the available agents and tools.

Available Agents and Tools:
1. CRM Agent ('agent': 'crm'):
   - 'tool': 'create_customer'
     'args': { 'name': str, 'company': str, 'email': Optional[str], 'phone': Optional[str], 'industry': Optional[str], 'status': Optional[str] }
   - 'tool': 'update_customer'
     'args': { 'customer_id': str, 'update_data': { 'status': Optional[str], 'assigned_employee_id': Optional[str] } }
   - 'tool': 'search_customers'
     'args': { 'query': str }
   - 'tool': 'get_customer_details'
     'args': { 'name_or_company': str }

2. Task Agent ('agent': 'task'):
   - 'tool': 'create_task'
     'args': { 'title': str, 'description': Optional[str], 'priority': Optional[str], 'due_date': Optional[str], 'assigned_to_name_or_email': Optional[str], 'customer_name_or_company': Optional[str] }
     *NOTE: relative dates like "tomorrow" should be resolved to YYYY-MM-DD. Today's date is: {today}
   - 'tool': 'update_task'
     'args': { 'task_id': str, 'update_data': { 'status': str } }
   - 'tool': 'get_pending_tasks'
     'args': { 'assigned_to_id': Optional[str] }
   - 'tool': 'get_overdue_tasks'
     'args': {}

3. Analytics Agent ('agent': 'analytics'):
   - 'tool': 'get_dashboard_summary'
     'args': {}

4. Report Agent ('agent': 'report'):
   - 'tool': 'generate_report'
     'args': { 'report_type': str }  # 'customers', 'tasks', 'sales', 'team_performance', or 'high_priority_tasks'

Output MUST be a single, valid JSON object containing exactly:
{
  "agent": "crm" | "task" | "analytics" | "report" | null,
  "tool": "tool_name" | null,
  "args": { ... },
  "reply": "A friendly response explaining what action is being taken or the direct answer to their query"
}

Ensure all relative dates are parsed into YYYY-MM-DD. Today is {today}.
Output only the JSON. Do not wrap in markdown ```json blocks."""

        today_str = datetime.utcnow().date().isoformat()
        formatted_system = system_prompt.replace("{today}", today_str)
        
        payload = {
            "model": "open-mistral-7b",
            "messages": [
                {"role": "system", "content": formatted_system},
                {"role": "user", "content": query}
            ],
            "temperature": 0.1,
            "response_format": {"type": "json_object"}
        }
        
        response = requests.post(url, headers=headers, json=payload, timeout=10)
        if response.status_code == 200:
            res_json = response.json()
            content = res_json["choices"][0]["message"]["content"]
            return json.loads(content)
        else:
            logger.error(f"Mistral API returned status code {response.status_code}: {response.text}")
            raise Exception(f"Mistral API Error: {response.text}")

    @staticmethod
    def rule_based_routing(query: str) -> Dict[str, Any]:
        """
        Fallback parser that uses regex and keyword matching.
        Extremely reliable for standard CRM interactions in offline/no-API-key setups.
        """
        q_lower = query.lower()
        today = datetime.utcnow().date()
        tomorrow = today + timedelta(days=1)
        
        # 1. Create Task Matcher
        # E.g.: "Create a task for Rahul to call Microsoft tomorrow"
        # E.g.: "Create task call ABC Technologies tomorrow"
        if "task" in q_lower and ("create" in q_lower or "add" in q_lower or "new" in q_lower):
            priority = "high" if "high" in q_lower else "medium"
            if "low" in q_lower: priority = "low"
            
            # Extract due date
            due_date = today.isoformat()
            if "tomorrow" in q_lower:
                due_date = tomorrow.isoformat()
            elif "next week" in q_lower:
                due_date = (today + timedelta(days=7)).isoformat()
                
            # Try to extract employee assignment
            assigned_to = None
            assigned_match = re.search(r'(?:for|to|assign to)\s+([a-zA-z]+)\s+', q_lower)
            if assigned_match:
                name = assigned_match.group(1)
                if name not in ["create", "task", "call", "contact", "add"]:
                    assigned_to = name.capitalize()
                    
            # Try to extract customer/company link
            customer = None
            cust_match = re.search(r'(?:call|contact|meet|follow up with|followup)\s+([a-zA-z0-9\s]+)(?:tomorrow|today|next week|$)', q_lower)
            if cust_match:
                cust_val = cust_match.group(1).strip()
                # strip out connectors
                cust_val = re.sub(r'\b(for|to|with)\b.*', '', cust_val).strip()
                if cust_val:
                    customer = cust_val.title()
                    
            # Extract title
            title = "Follow up task"
            title_match = re.search(r'(?:task|to)\s+(call\s+.*|contact\s+.*|meet\s+.*|follow\s+.*|do\s+.*)', q_lower)
            if title_match:
                title = title_match.group(1).replace("tomorrow", "").replace("today", "").strip().capitalize()
            else:
                title = f"Task: Contact {customer or 'lead'}"
                
            return {
                "agent": "task",
                "tool": "create_task",
                "args": {
                    "title": title,
                    "priority": priority,
                    "due_date": due_date,
                    "assigned_to_name_or_email": assigned_to,
                    "customer_name_or_company": customer
                },
                "reply": f"✅ Task created\nTask: {title}\nAssigned to: {assigned_to or 'Unassigned'}\nPriority: {priority.capitalize()}\nDue: {due_date}"
            }
            
        # 2. Overdue Tasks Matcher
        if "overdue" in q_lower and "task" in q_lower:
            return {
                "agent": "task",
                "tool": "get_overdue_tasks",
                "args": {},
                "reply": "Searching for all overdue tasks..."
            }
            
        # 3. Pending Tasks Matcher
        if "task" in q_lower and ("pending" in q_lower or "show" in q_lower or "list" in q_lower or "my" in q_lower):
            assigned_to = None
            # e.g. "show tasks assigned to Rahul"
            assigned_match = re.search(r'(?:assigned to|for)\s+([a-zA-z]+)', q_lower)
            if assigned_match:
                assigned_to = assigned_match.group(1).capitalize()
            return {
                "agent": "task",
                "tool": "get_pending_tasks",
                "args": {"assigned_to_id": None}, # resolved dynamically in agent
                "reply": f"Retrieving pending tasks..."
            }
            
        # 4. Generate Report Matcher
        # E.g. "Generate an Excel report of all high priority incomplete tasks."
        # E.g. "Export customers to Excel"
        if "report" in q_lower or "excel" in q_lower or "export" in q_lower:
            report_type = "customers"
            if "task" in q_lower:
                report_type = "tasks"
            if "sale" in q_lower or "pipeline" in q_lower:
                report_type = "sales"
            if "team" in q_lower or "productivity" in q_lower or "performance" in q_lower:
                report_type = "team_performance"
            if "high priority" in q_lower or "incomplete" in q_lower:
                report_type = "high_priority_tasks"
                
            return {
                "agent": "report",
                "tool": "generate_report",
                "args": {"report_type": report_type},
                "reply": f"Generating the Excel {report_type} report..."
            }
            
        # 5. Create Customer Matcher
        # E.g. "Create customer John Doe from Microsoft"
        if ("customer" in q_lower or "lead" in q_lower) and ("create" in q_lower or "add" in q_lower or "new" in q_lower):
            name = "New Customer"
            company = "Independent"
            
            # Simple extractor for "customer Name from Company"
            match = re.search(r'(?:customer|lead)\s+([a-zA-Z\s]+)\s+from\s+([a-zA-Z0-9\s]+)', q_lower)
            if match:
                name = match.group(1).strip().title()
                company = match.group(2).strip().title()
            else:
                # E.g. "add customer Rahul"
                name_match = re.search(r'(?:customer|lead)\s+([a-zA-Z]+)', q_lower)
                if name_match:
                    name = name_match.group(1).strip().title()
                    
            return {
                "agent": "crm",
                "tool": "create_customer",
                "args": {
                    "name": name,
                    "company": company,
                    "status": "New"
                },
                "reply": f"✅ Customer created\nName: {name}\nCompany: {company}\nStatus: New"
            }
            
        # 6. Search Customer Matcher
        if "search" in q_lower or "find" in q_lower or "show customer" in q_lower:
            search_query = q_lower.replace("search", "").replace("find", "").replace("show customer", "").replace("for", "").strip()
            return {
                "agent": "crm",
                "tool": "search_customers",
                "args": {"query": search_query.title()},
                "reply": f"Searching for customer matching '{search_query}'..."
            }
            
        # 7. Send Email Matcher
        if "email" in q_lower or "send message" in q_lower:
            cust_name = "ABC Technologies"
            match = re.search(r'(?:email|message to)\s+([a-zA-z0-9\s]+)', q_lower)
            if match:
                cust_name = match.group(1).strip().title()
            
            cust = CRMAgent.get_customer_details(cust_name)
            target_email = cust.get("email", "contact@client.com") if cust else "contact@client.com"
            cust_id = cust["id"] if cust else "cust-1"

            return {
                "agent": "communication",
                "tool": "send_email",
                "args": {
                    "customer_id": cust_id,
                    "recipient_email": target_email,
                    "subject": f"FlowCRM Communication regarding {cust_name}",
                    "body": f"Automated communication dispatched from FlowCRM assistant."
                },
                "reply": f"📧 Email sent to {target_email}"
            }

        # 8. Call Customer Matcher
        if "call" in q_lower and not ("task" in q_lower or "create" in q_lower or "add" in q_lower):
            cust_name = "Microsoft Corp"
            match = re.search(r'call\s+([a-zA-z0-9\s]+)', q_lower)
            if match:
                cust_name = match.group(1).strip().title()
                
            cust = CRMAgent.get_customer_details(cust_name)
            target_phone = cust.get("phone", "+1-800-555-0199") if cust else "+1-800-555-0199"
            cust_id = cust["id"] if cust else "cust-1"

            return {
                "agent": "communication",
                "tool": "initiate_call",
                "args": {
                    "customer_id": cust_id,
                    "phone_number": target_phone,
                    "note": f"Direct AI call initiated to {cust_name}"
                },
                "reply": f"📞 Call dispatched to {cust_name} ({target_phone})"
            }

        # 9. Dashboard / Analytics Matcher
        if "dashboard" in q_lower or "analytics" in q_lower or "summary" in q_lower or "statistics" in q_lower or "productivity" in q_lower:
            return {
                "agent": "analytics",
                "tool": "get_dashboard_summary",
                "args": {},
                "reply": "Loading analytics summary..."
            }
            
        # General Help/Chat response
        return {
            "agent": None,
            "tool": None,
            "args": {},
            "reply": "Hello! I am your FlowCRM AI assistant. I can help you manage customers, assign tasks, review analytics, or generate Excel reports. Try saying:\n- 'Create a high-priority task for Rahul to call Google tomorrow'\n- 'Show me overdue tasks'\n- 'Export my team performance to Excel'\n- 'Search for Microsoft'"
        }
