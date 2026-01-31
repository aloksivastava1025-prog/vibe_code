from .data_parser import DataParser
from .ai_engine import AIEngine

class WorkspaceManager:
    def __init__(self):
        # Map workspace_id -> DataParser instance
        self.parsers = {}
        # Map workspace_id -> AIEngine instance (if AI state needs to be isolated too)
        self.ai_engines = {}
        
    def get_parser(self, workspace_id: int) -> DataParser:
        if workspace_id not in self.parsers:
            print(f"[DEBUG] Creating new DataParser for Workspace {workspace_id}")
            self.parsers[workspace_id] = DataParser()
        return self.parsers[workspace_id]

    def get_ai_engine(self, workspace_id: int) -> AIEngine:
        if workspace_id not in self.ai_engines:
            print(f"[DEBUG] Creating new AIEngine for Workspace {workspace_id}")
            self.ai_engines[workspace_id] = AIEngine()
        return self.ai_engines[workspace_id]

# Singleton instance
workspace_manager = WorkspaceManager()
