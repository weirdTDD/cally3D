from fastapi import APIRouter

from app.api.v1.routes import journal, me

router = APIRouter()
router.include_router(me.router, tags=["personal workspace"])
router.include_router(journal.router, prefix="/journal-entries", tags=["journal"])
