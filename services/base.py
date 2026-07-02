import enum
from typing import Protocol, runtime_checkable


class Risk(enum.Enum):
    SAFE = "SAFE"
    GUARDED = "GUARDED"


@runtime_checkable
class Service(Protocol):
    name: str
    display_name: str

    def auth(self) -> None: ...
    def tools(self) -> list: ...
    def classify(self, tool_name: str) -> Risk: ...
    def specialist_instructions(self) -> str: ...
