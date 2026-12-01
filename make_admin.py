
from backend.database import get_db
from backend.models import User

db_generator = get_db()
db = next(db_generator)

try:
    username = input("Enter your registered username: ").strip()

    user = db.query(User).filter(User.username == username).first()

    if user is None:
        print("User not found. No changes made.")
    else:
        user.role = "ADMIN"
        db.commit()
        print(f"Success: {user.username} is now an ADMIN.")

finally:
    db.close()
    db_generator.close()
