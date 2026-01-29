import time
from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler
import os

class FileChangeHandler(FileSystemEventHandler):
    def __init__(self, filepath, callback):
        self.filepath = os.path.abspath(filepath)
        self.callback = callback
        self.last_modified = 0

    def on_modified(self, event):
        if os.path.abspath(event.src_path) == self.filepath:
            # Debounce
            current_time = time.time()
            if current_time - self.last_modified > 1:
                self.last_modified = current_time
                print(f"File modified: {self.filepath}")
                self.callback(self.filepath)

class FileWatcherService:
    def __init__(self):
        self.observer = Observer()
        self.watchers = {}

    def start_watching(self, filepath, callback):
        if filepath in self.watchers:
            return # Already watching
        
        directory = os.path.dirname(filepath)
        handler = FileChangeHandler(filepath, callback)
        self.observer.schedule(handler, directory, recursive=False)
        self.watchers[filepath] = handler
        
        if not self.observer.is_alive():
            self.observer.start()
            print("File watcher started.")

    def stop(self):
        self.observer.stop()
        self.observer.join()
