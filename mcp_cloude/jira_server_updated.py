from mcp.server.fastmcp import FastMCP
import os
import requests
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from mcp.server.fastmcp import FastMCP
from llms.anthropic import generateJiraContent
from typing import Optional
import json
from pydantic import BaseModel
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import mcp
#from jira_server_updated import createJiraStory, getJiraDropdownOptions
from typing import Optional


# Load environment variables from .env file
load_dotenv()

# Initialize MCP
mcp = FastMCP("jira_server")

# Read Jira credentials from environment
JIRA_API_TOKEN = os.getenv("JIRA_API_TOKEN")
JIRA_BASE_URL = os.getenv("JIRA_BASE_URL")
JIRA_USER_EMAIL = os.getenv("JIRA_USER_EMAIL")
JIRA_PROJECT_KEY = os.getenv("JIRA_PROJECT_KEY")
JIRA_BOARD_ID = os.getenv("JIRA_BOARD_ID")

@mcp.tool()
def createJiraStory(summary: str, description: str, acceptance_criteria: list[str], assignee_email: str, sprint: str=" ", labels: str=" " ,parent: str=" ") -> str:
    """
    Creates a Jira story with the provided details and returns the issue key.
    Args:
        summary (str): The summary of the Jira story.
        description (str): The description of the Jira story.
        acceptance_criteria (list[str]): A list of acceptance criteria for the story.
        parent (str): The summary of the parent issue if this is a sub-task.
  
    """
        
    #search issue-key by the summary
    def search_issue_by_summary(summary_text):
        jql = f'project = {JIRA_PROJECT_KEY} AND summary ~ "{summary_text}" AND issuetype = Epic'
        search_url = f"{JIRA_BASE_URL}/rest/api/3/search?jql={jql}&fields=key,summary"
        try:
            response = requests.get(
                search_url,
                auth=(JIRA_USER_EMAIL, JIRA_API_TOKEN),
                headers={"Accept": "application/json"},
                verify=r"C:\\Users\\E0845574\\Desktop\\EatonRootCA3.pem"
            )
            response.raise_for_status()
            issues = response.json().get("issues", [])
            if issues:
                return issues[0]["key"]
            return None
        except requests.exceptions.RequestException as e:
            print(f"Error searching for issue: {e}")
            return None


    # Build ADF-compliant description
    description_adf = {
        "type": "doc",
        "version": 1,
        "content": [
            {
                "type": "paragraph",
                "content": [
                    {"type": "text", "text": description}
                ]
            }
        ]
    }
    #build ADF-compliant acceptance criteria
    acceptance_criteria_adf = {
       "type": "doc",
        "version": 1,
        "content": [
            {
                "type": "heading",
                "attrs": {"level": 2},
                "content": [{"type": "text", "text": "Acceptance Criteria"}]
            },
            {
                "type": "bulletList",
                "content": [
                    {
                        "type": "listItem",
                        "content": [
                            {
                                "type": "paragraph",
                                "content": [{"type": "text", "text": item}]
                            }
                        ]
                    } for item in acceptance_criteria
                ]
            }
        ]
    }
    # Lookup account ID from assignee email
    try:
        user_search_url = f"{JIRA_BASE_URL}/rest/api/3/user/search?query={assignee_email}"
        user_response = requests.get(
            user_search_url,
            auth=(JIRA_USER_EMAIL, JIRA_API_TOKEN),
            headers={"Accept": "application/json"},
            verify=r"C:\Users\E0845574\Desktop\EatonRootCA3.pem"
        )
        user_response.raise_for_status()
        users = user_response.json()
        if not users:
            return f"No Jira user found with email: {assignee_email}"
        account_id = users[0]["accountId"]
    except requests.exceptions.RequestException as e:
        return f"Failed to retrieve account ID for {assignee_email}: {e}"

    # Get the active sprint from the board
    sprint_lookup_url = f"{JIRA_BASE_URL}/rest/agile/1.0/board/{JIRA_BOARD_ID}/sprint?state=active"
    try:
        sprint_response = requests.get(
            sprint_lookup_url,
            auth=(JIRA_USER_EMAIL, JIRA_API_TOKEN),
            headers={"Accept": "application/json"},
            verify=r"C:\Users\E0845574\Desktop\EatonRootCA3.pem"
        )
        sprint_response.raise_for_status()
        sprints = sprint_response.json().get("values", [])
        matched_sprint = None

        if sprint.strip():
    # Try to match the sprint name exactly if provided
            matched_sprint = next((s for s in sprints if sprint in s["name"]), None)

# If no sprint was selected or no match found, pick the first one starting with "IDMDSP-Sprint"
        if not matched_sprint:
            matched_sprint = next((s for s in sprints if s["name"].startswith("IDMDSP-Sprint")), None)


        if matched_sprint:
            active_sprint_id = matched_sprint["id"]
            sprint_start = matched_sprint.get("startDate", "")[:10]
            sprint_end = matched_sprint.get("endDate", "")[:10]
        else:
            return "No matching sprint found."


    except requests.exceptions.RequestException as e:
        return f"Failed to retrieve active sprint: {e}"


    # Prepare Jira API request
    url = f"{JIRA_BASE_URL}/rest/api/3/issue"
    auth = (JIRA_USER_EMAIL, JIRA_API_TOKEN)
    headers = {
        "Accept": "application/json",
        "Content-Type": "application/json"
    }

    payload = {
        "fields": {
            "project": {"key": JIRA_PROJECT_KEY},
            "summary": summary,
            "description": description_adf,
            "assignee": {"accountId": account_id},
            "issuetype": {"name": "Story"},
            "customfield_10100": active_sprint_id,  # Custom field for sprint ID
            "customfield_12200": acceptance_criteria_adf  # Custom field for acceptance criteria
        }
    }

    parent_issue_key = None
    if parent.strip():
        parent_issue_key = search_issue_by_summary(parent)
    if parent_issue_key:  # Only add if a valid key was found
        payload["fields"]["customfield_10101"] = str(parent_issue_key)
    if sprint_start:
        payload["fields"]["customfield_12902"] = sprint_start
    if sprint_end:
        payload["fields"]["customfield_12903"] = sprint_end
        payload["fields"]["duedate"] = sprint_end

    # Handle labels (optional)
    label_list = [label.strip() for label in labels.split(",") if label.strip()]
    if label_list:
        payload["fields"]["labels"] = label_list

    try:
        
        print("Final Jira Payload:", json.dumps(payload, indent=2))

        response = requests.post(
            url,
            auth=auth,
            headers=headers,
            json=payload,
            verify=r"C:\Users\E0845574\Desktop\EatonRootCA3.pem"
        )
        response.raise_for_status()
        if response.content:
            issue_key = response.json().get("key")
            return f"Jira story created successfully with key: {issue_key}"
        else:
            return "Jira response was empty. No issue key returned."
    except requests.exceptions.HTTPError as http_err:
        return f"HTTP error occurred: {http_err} - Response: {response.text}"
    except requests.exceptions.RequestException as req_err:
        return f"Request error occurred: {req_err}"
    except ValueError as json_err:
        return f"JSON parsing error: {json_err} - Raw response: {response.text}"
    

@mcp.tool()
def getJiraDropdownOptions(field_type: str) -> list[str]:
    """
    Fetches dropdown options from Jira for a given field type.
    Args:
        field_type (str): One of 'labels', 'epics', 'sprints', 'assignees'
    Returns:
        List of options as strings.
    """
    try:
        if field_type == "labels":
            url = f"{JIRA_BASE_URL}/rest/api/3/search?jql=project={JIRA_PROJECT_KEY} AND labels IS NOT EMPTY&fields=labels"
            
        elif field_type == "parent":
            url = f"{JIRA_BASE_URL}/rest/api/3/search?jql=project={JIRA_PROJECT_KEY} AND issuetype=Epic&fields=summary,key&maxResults=100"

        elif field_type == "sprints":
            url = f"{JIRA_BASE_URL}/rest/agile/1.0/board/{JIRA_BOARD_ID}/sprint?state=active"
        elif field_type == "assignees":
            #there must be atleast one issue should assigned to the user in the board to get his id in dropdown
            url = f"{JIRA_BASE_URL}/rest/agile/1.0/board/{JIRA_BOARD_ID}/issue?fields=assignee&startAt=0&maxResults=100"


        else:
            return []

        response = requests.get(
            url,
            auth=(JIRA_USER_EMAIL, JIRA_API_TOKEN),
            headers={"Accept": "application/json"},
            verify=r"C:\Users\E0845574\Desktop\EatonRootCA3.pem"
        )
        response.raise_for_status()
        data = response.json()

        if field_type == "labels":
            labels = set()
            for issue in data.get("issues", []):
                labels.update(issue["fields"].get("labels", []))
            return list(labels)

        elif field_type == "parent":
            return [f"{issue['key']}: {issue['fields']['summary']}" for issue in data.get("issues", [])]


        elif field_type == "sprints":
            return [sprint["name"] for sprint in data.get("values", [])]

       
        elif field_type == "assignees":
            assignees = set()
            for issue in data.get("issues", []):
                assignee = issue["fields"].get("assignee")
                if assignee:
                # Prefer email if available, fallback to display name
                    assignees.add(assignee.get("emailAddress") or assignee.get("displayName"))
            return list(assignees)


        

    except requests.exceptions.RequestException as e:
        return [f"Error fetching {field_type}: {e}"]



# Create a standard FastAPI app
app = FastAPI(
    title="MCP Tool Wrapper",
    description="REST API wrapper for MCP tools",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],  # Replace with your frontend URL in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)



class StoryRequest(BaseModel):
    summary: str
    assignee_email: str
    parent: Optional[str] = None
    labels: Optional[str] = None
    sprint: Optional[str] = None

    


@app.post("/create-jira-story")
def create_jira_story(request: StoryRequest):
    try:
        # Split multiline input into individual story titles
        story_titles = [line.strip() for line in request.summary.strip().splitlines() if line.strip()]
        if not story_titles:
            raise ValueError("No valid story titles found.")

        label_list = [label.strip() for label in request.labels.split(",")] if request.labels else []
        results = []

        for title in story_titles:
            prompt = f"Generate a Jira story description and acceptance criteria for the feature titled \"{title}\"."
            if request.labels:
                prompt += f" Labels: {request.labels}"

            response = generateJiraContent(prompt)
            
            cleaned_criteria = [item.lstrip("•*- ").strip() for item in response["acceptanceCriteria"]]

            result = createJiraStory(
                summary=title,
                description=response["description"],
                acceptance_criteria=cleaned_criteria,
                assignee_email=request.assignee_email,
                sprint=request.sprint or "",
                labels=",".join(label_list),
                parent=request.parent or ""
            )

            results.append({
                "title": title,
                "jira_response": result
            })

        return {"status": "success", "stories_created": results}

    except Exception as e:
        print("Error in createJiraStory:", e)
        raise HTTPException(status_code=500, detail=str(e))




# REST endpoint to get dropdown options from Jira
@app.get("/get-jira-dropdown-options")
def get_all_jira_dropdown_options():
    try:
        labels = getJiraDropdownOptions("labels")
        parents = getJiraDropdownOptions("parent")

        sprints = getJiraDropdownOptions("sprints")
        Assignees = getJiraDropdownOptions("assignees")
        

        return {
            "status": "success",
            "result": {
                "labels": labels,
                "parents": parents,
                "sprints": sprints,
                "assignees": Assignees
            }
        }
    except Exception as e:
        print("Error in getJiraDropdownOptions:", e)
        raise HTTPException(status_code=500, detail=str(e))
    



# Run the app
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
