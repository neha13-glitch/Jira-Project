from mcp.server.fastmcp import FastMCP
import requests
from dotenv import load_dotenv
import os
from fastapi import FastAPI, HTTPException

load_dotenv()
mcp = FastMCP("teams_server")

CLIENT_ID_TEAMS = os.getenv("CLIENT_ID_TEAMS")
TENANT_ID_TEAMS = os.getenv("TENANT_ID_TEAMS")
CLIENT_SECRET_TEAMS = os.getenv("CLIENT_SECRET_TEAMS")




def get_teams_token():
    """
    Get the access token for Microsoft Teams using client credentials.
    """
    url = "https://login.microsoftonline.com/{tenant_id}/oauth2/v2.0/token".format(
        tenant_id=TENANT_ID_TEAMS
    )
    headers = {
        "Content-Type": "application/x-www-form-urlencoded"
    }
    data = {
        "grant_type": "client_credentials",
        "client_id": CLIENT_ID_TEAMS,
        "client_secret": CLIENT_SECRET_TEAMS,
        "scope": "https://graph.microsoft.com/.default"
    }
    
    response = requests.post(url, headers=headers, data=data)
    
    if response.status_code == 200:
        
        return response.json().get("access_token")
    else:
        raise Exception("Failed to get access token: {}".format(response.text))


GRAPH_API_BASE = "https://graph.microsoft.com/v1.0"

# Replace with your actual token retrieval logic
def get_access_token():
    # You should implement OAuth 2.0 Authorization Code Flow here
    return get_teams_token()

@mcp.tool()
def sendChannelMessageToUser(assignee_email: str, story_summary: str) -> str:
    access_token = get_access_token()

    # Step 1: send message in channel 
    channel_url = f""
   
   
  
# Create a standard FastAPI app
app = FastAPI(
    title="MCP Tool Wrapper",
    description="REST API wrapper for MCP tools",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json"
)

    
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8002)
