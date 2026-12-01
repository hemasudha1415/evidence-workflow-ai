
import os
import shutil
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from backend.models import Case, BlockchainBlock
from backend.routes.blockchain_routes import verify_blockchain

# Copy the original database to a separate test database.
project_dir = os.path.dirname(os.path.abspath(__file__))
main_db = os.path.join(project_dir, "evidence_workflow.db")
test_db = os.path.join(project_dir, "evidence_workflow_test.db")

if not os.path.exists(main_db):
    raise FileNotFoundError("Original database was not found.")

# Always start with a fresh copy for each test.
if os.path.exists(test_db):
    os.remove(test_db)

shutil.copy2(main_db, test_db)

engine = create_engine(
    f"sqlite:///{test_db}",
    connect_args={"check_same_thread": False},
)
TestSession = sessionmaker(bind=engine)
db = TestSession()


try:
    block = (
        db.query(BlockchainBlock)
        .filter(BlockchainBlock.record_type == "CASE")
        .first()
    )

    case = None

    if block:
        case = db.query(Case).filter(
            Case.id == int(block.record_id)
        ).first()

    if case is None:
        print("No case linked to a blockchain block was found.")
    else:
        print("Case found:", case.case_number)

        # Simulate tampering in the copied test database only.
        case.title = str(case.title) + " - TAMPER TEST"
        db.commit()


    print("\nCases in test database:")
    for item in db.query(Case).all():
        print(item.id, item.case_number, item.title)

    print("\nBlockchain blocks:")
    for block in db.query(BlockchainBlock).all():
        print(
            "Block:", block.block_number,
            "| Record type:", block.record_type,
            "| Record ID:", block.record_id,
            "| Data hash:", block.data_hash,
        )

    result = verify_blockchain(db, current_user=None)

    print("\nVerification result:")
    print("Valid:", result["valid"])
    print("Blocks checked:", result["blocks_checked"])
    print("Errors:", result["errors"])

finally:
    db.close()
    engine.dispose()
