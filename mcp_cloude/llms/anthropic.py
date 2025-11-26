import json
import anthropic
import os
from dotenv import load_dotenv
load_dotenv()

ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY")
client = anthropic.Anthropic(api_key=ANTHROPIC_API_KEY)
def generateJiraContent(prompt: str) -> dict:
    structured_prompt = (
        f"{prompt}\n\n"
        "Respond in JSON format with two keys: 'description' and 'acceptanceCriteria'. "
        "The 'description' should be a short paragraph. "
        "The 'acceptanceCriteria' should be a list of bullet points."
    )

    response = client.messages.create(
        model="claude-sonnet-4-20250514",
        temperature=0.7,
        max_tokens=1024,
        messages=[{"role": "user", "content": structured_prompt}]
    )

    content = response.content[0].text if response.content else ""

    # Clean Claude's response
    cleaned = content.strip()
    if cleaned.startswith("```json"):
        cleaned = cleaned[len("```json"):].strip()
    if cleaned.endswith("```"):
        cleaned = cleaned[:-3].strip()

    try:
        parsed = json.loads(cleaned)

        cleaned_criteria = [item.lstrip("•*- ").strip() for item in parsed.get("acceptanceCriteria", [])]

        return {
            "description": parsed.get("description", "").strip('"'),
            "acceptanceCriteria": cleaned_criteria
        }

    except json.JSONDecodeError:
        print("Claude response was not valid JSON:")
        print(cleaned)
        return {
            "description": cleaned,
            "acceptanceCriteria": []
        }
