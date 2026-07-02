"""Google sign-in (OAuth2). First run opens a browser; after that it's silent.

- credentials.json : the app identity you downloaded from Google Cloud.
- token.json       : YOUR login, saved after the first sign-in (auto-created).
"""
import os
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from google.auth.transport.requests import Request
from googleapiclient.discovery import build

from services.google import config

_DIR = os.path.dirname(__file__)
CREDS_FILE = os.path.join(_DIR, "credentials.json")
TOKEN_FILE = os.path.join(_DIR, "token.json")


def _load_credentials() -> Credentials:
    creds = None
    # Reuse a saved login if we have one.
    if os.path.exists(TOKEN_FILE):
        creds = Credentials.from_authorized_user_file(TOKEN_FILE, config.SCOPES)
    # If missing or expired, refresh or do a fresh browser sign-in.
    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            creds.refresh(Request())
        else:
            flow = InstalledAppFlow.from_client_secrets_file(CREDS_FILE, config.SCOPES)
            creds = flow.run_local_server(port=0)
        with open(TOKEN_FILE, "w") as f:
            f.write(creds.to_json())
    return creds


def get_service(api: str, version: str):
    """Return a ready-to-use Google API client, e.g. get_service('calendar','v3')."""
    return build(api, version, credentials=_load_credentials())


def get_gmail():
    """Return a ready-to-use Gmail API client."""
    return get_service("gmail", "v1")
