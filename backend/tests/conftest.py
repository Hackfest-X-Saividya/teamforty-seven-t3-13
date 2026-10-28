import os
import tempfile

# Point the app at a throwaway database before anything imports app.db.
os.environ["CAMPUSLEDGER_DB"] = os.path.join(tempfile.mkdtemp(), "test.db")
