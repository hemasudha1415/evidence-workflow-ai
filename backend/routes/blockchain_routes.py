
import hashlib
import json
from datetime import timezone

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.models import BlockchainBlock, Case
from backend.routes.auth_routes import require_roles


router = APIRouter(
    prefix="/api/blockchain",
    tags=["Blockchain"],
)


def normalize_timestamp(value):
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    else:
        value = value.astimezone(timezone.utc)

    return value.isoformat()


def calculate_block_hash(block):
    contents = {
        "block_number": block.block_number,
        "timestamp": normalize_timestamp(block.timestamp),
        "record_type": block.record_type,
        "record_id": block.record_id,
        "data_hash": block.data_hash,
        "previous_hash": block.previous_hash,
        "created_by": block.created_by,
    }

    canonical = json.dumps(
        contents,
        sort_keys=True,
        separators=(",", ":"),
    )

    return hashlib.sha256(
        canonical.encode("utf-8")
    ).hexdigest()


def calculate_case_data_hash(case):
    status_value = case.status

    if hasattr(status_value, "value"):
        status_value = status_value.value

    case_data = {
        "case_number": case.case_number,
        "title": case.title,
        "description": case.description,
        "case_type": case.case_type,
        "status": status_value,
    }

    canonical = json.dumps(
        case_data,
        sort_keys=True,
        separators=(",", ":"),
    )

    return hashlib.sha256(
        canonical.encode("utf-8")
    ).hexdigest()


@router.get("/verify")
def verify_blockchain(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN")),
):
    blocks = (
        db.query(BlockchainBlock)
        .order_by(BlockchainBlock.block_number.asc())
        .all()
    )

    errors = []
    expected_previous_hash = "0" * 64

    for expected_number, block in enumerate(blocks, start=1):
        if block.block_number != expected_number:
            errors.append(
                f"Block numbering issue at block {block.block_number}."
            )

        if block.previous_hash != expected_previous_hash:
            errors.append(
                f"Previous-hash mismatch at block {block.block_number}."
            )

        calculated_hash = calculate_block_hash(block)

        if calculated_hash != block.block_hash:
            errors.append(
                f"Block hash mismatch at block {block.block_number}."
            )

        if block.record_type == "CASE":
            try:
                case_id = int(block.record_id)
                case = (
                    db.query(Case)
                    .filter(Case.id == case_id)
                    .first()
                )
            except (ValueError, TypeError):
                case = None

            if case is None:
                errors.append(
                    f"Case referenced by block {block.block_number} "
                    "was not found."
                )
            else:
                current_data_hash = calculate_case_data_hash(case)

                if current_data_hash != block.data_hash:
                    errors.append(
                        f"Case data mismatch for case ID {case.id}."
                    )

        expected_previous_hash = block.block_hash

    return {
        "valid": len(errors) == 0,
        "blocks_checked": len(blocks),
        "errors": errors,
        "message": (
            "Blockchain integrity verified."
            if not errors
            else "Integrity problems detected. Review the errors."
        ),
    }
