"""Google sign-in (OAuth2). First run opens a browser; after that it's silent.

- credentials.json : the app identity you downloaded from Google Cloud.
- token.json       : YOUR login, saved after the first sign-in (auto-created).
"""
import os
from functools import cache

from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from google.auth.transport.requests import Request
from googleapiclient.discovery import build

_DIR = os.path.dirname(__file__)
CREDS_FILE = os.path.join(_DIR, "credentials.json")
TOKEN_FILE = os.path.join(_DIR, "token.json")

# What we ask Google permission for. Gmail and Calendar share this one login,
# so every scope either of them needs goes here.
SCOPES = [
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/gmail.send",
    "https://www.googleapis.com/auth/calendar",
]


def _load_credentials() -> Credentials:
    creds = None
    # Reuse a saved login if we have one.
    if os.path.exists(TOKEN_FILE):
        creds = Credentials.from_authorized_user_file(TOKEN_FILE, SCOPES)
    # If missing or expired, refresh or do a fresh browser sign-in.
    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            creds.refresh(Request())
        else:
            flow = InstalledAppFlow.from_client_secrets_file(CREDS_FILE, SCOPES)
            creds = flow.run_local_server(port=0)
        with open(TOKEN_FILE, "w") as f:
            f.write(creds.to_json())
    return creds


@cache
def get_service(api: str, version: str):
    """Ready-to-use Google API client, e.g. get_service('calendar', 'v3').

    Built on first use (that's when sign-in happens), then reused.
    """
    return build(api, version, credentials=_load_credentials())
