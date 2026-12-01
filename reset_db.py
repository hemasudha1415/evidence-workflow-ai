"""
Development database reset.

Deletes evidence_workflow.db and recreates an empty schema. This is
DELIBERATELY a separate, manually-run script — the application itself
(backend/database.py: init_db()) never drops existing data on startup.

Run with:
    python reset_db.py

After resetting, reseed with:
    python -m backend.seed.seed_data
    python -m backend.seed.run_analysis
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from backend.database import DATABASE_PATH, init_db  # noqa: E402


def main():
    if os.path.exists(DATABASE_PATH):
        confirm = input(
            f"This will permanently delete {DATABASE_PATH} and all data in it. Type 'yes' to continue: "
        )
        if confirm.strip().lower() != "yes":
            print("Aborted — no changes made.")
            return
        os.remove(DATABASE_PATH)
        print(f"Deleted {DATABASE_PATH}")
    else:
        print("No existing database file found — nothing to delete.")

    from backend import models  # noqa: F401  (register models before create_all)

    init_db()
    print("Created a fresh, empty database schema.")


if __name__ == "__main__":
    main()
