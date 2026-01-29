from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Settings
SECRET_KEY = os.environ.get('JWT_SECRET', 'nepal-voting-secret-key-2024')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS = 24

# Create the main app
app = FastAPI(title="Nepal Online Voting System")
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Nepal Data
NEPAL_PROVINCES = [
    {"id": 1, "name": "Koshi Province", "name_np": "कोशी प्रदेश"},
    {"id": 2, "name": "Madhesh Province", "name_np": "मधेश प्रदेश"},
    {"id": 3, "name": "Bagmati Province", "name_np": "बागमती प्रदेश"},
    {"id": 4, "name": "Gandaki Province", "name_np": "गण्डकी प्रदेश"},
    {"id": 5, "name": "Lumbini Province", "name_np": "लुम्बिनी प्रदेश"},
    {"id": 6, "name": "Karnali Province", "name_np": "कर्णाली प्रदेश"},
    {"id": 7, "name": "Sudurpashchim Province", "name_np": "सुदूरपश्चिम प्रदेश"},
]

NEPAL_DISTRICTS = {
    1: ["Bhojpur", "Dhankuta", "Ilam", "Jhapa", "Khotang", "Morang", "Okhaldhunga", "Panchthar", "Sankhuwasabha", "Solukhumbu", "Sunsari", "Taplejung", "Terhathum", "Udayapur"],
    2: ["Bara", "Dhanusha", "Mahottari", "Parsa", "Rautahat", "Saptari", "Sarlahi", "Siraha"],
    3: ["Bhaktapur", "Chitwan", "Dhading", "Dolakha", "Kathmandu", "Kavrepalanchok", "Lalitpur", "Makwanpur", "Nuwakot", "Ramechhap", "Rasuwa", "Sindhuli", "Sindhupalchok"],
    4: ["Baglung", "Gorkha", "Kaski", "Lamjung", "Manang", "Mustang", "Myagdi", "Nawalpur", "Parbat", "Syangja", "Tanahun"],
    5: ["Arghakhanchi", "Banke", "Bardiya", "Dang", "Gulmi", "Kapilvastu", "Nawalparasi West", "Palpa", "Pyuthan", "Rolpa", "Rukum East", "Rupandehi"],
    6: ["Dailekh", "Dolpa", "Humla", "Jajarkot", "Jumla", "Kalikot", "Mugu", "Rukum West", "Salyan", "Surkhet"],
    7: ["Achham", "Baitadi", "Bajhang", "Bajura", "Dadeldhura", "Darchula", "Doti", "Kailali", "Kanchanpur"],
}

# Pydantic Models
class UserRegister(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    citizenship_number: str
    province_id: int
    district: str
    date_of_birth: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    full_name: str
    email: str
    citizenship_number: str
    province_id: int
    district: str
    is_verified: bool
    is_admin: bool
    created_at: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

class ElectionCreate(BaseModel):
    title: str
    description: str
    election_type: str
    province_id: Optional[int] = None
    start_date: str
    end_date: str

class ElectionResponse(BaseModel):
    id: str
    title: str
    description: str
    election_type: str
    province_id: Optional[int]
    start_date: str
    end_date: str
    status: str
    total_votes: int
    created_at: str

class CandidateCreate(BaseModel):
    election_id: str
    full_name: str
    party_name: str
    party_symbol: str
    bio: str
    photo_url: Optional[str] = None

class CandidateResponse(BaseModel):
    id: str
    election_id: str
    full_name: str
    party_name: str
    party_symbol: str
    bio: str
    photo_url: Optional[str]
    vote_count: int

class VoteCreate(BaseModel):
    election_id: str
    candidate_id: str

class VoteResponse(BaseModel):
    id: str
    election_id: str
    candidate_id: str
    voter_id: str
    vote_hash: str
    voted_at: str

# Helper Functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(hours=ACCESS_TOKEN_EXPIRE_HOURS)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_admin_user(user: dict = Depends(get_current_user)):
    if not user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

# Auth Routes
@api_router.post("/auth/register", response_model=TokenResponse)
async def register(data: UserRegister):
    existing = await db.users.find_one({"$or": [
        {"email": data.email},
        {"citizenship_number": data.citizenship_number}
    ]})
    if existing:
        raise HTTPException(status_code=400, detail="Email or Citizenship number already registered")
    
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "full_name": data.full_name,
        "email": data.email,
        "password_hash": hash_password(data.password),
        "citizenship_number": data.citizenship_number,
        "province_id": data.province_id,
        "district": data.district,
        "date_of_birth": data.date_of_birth,
        "is_verified": False,
        "is_admin": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    
    token = create_access_token({"sub": user_id})
    user_response = UserResponse(
        id=user_id,
        full_name=data.full_name,
        email=data.email,
        citizenship_number=data.citizenship_number,
        province_id=data.province_id,
        district=data.district,
        is_verified=False,
        is_admin=False,
        created_at=user_doc["created_at"]
    )
    return TokenResponse(access_token=token, token_type="bearer", user=user_response)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(data: UserLogin):
    user = await db.users.find_one({"email": data.email}, {"_id": 0})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    token = create_access_token({"sub": user["id"]})
    user_response = UserResponse(
        id=user["id"],
        full_name=user["full_name"],
        email=user["email"],
        citizenship_number=user["citizenship_number"],
        province_id=user["province_id"],
        district=user["district"],
        is_verified=user["is_verified"],
        is_admin=user["is_admin"],
        created_at=user["created_at"]
    )
    return TokenResponse(access_token=token, token_type="bearer", user=user_response)

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(user: dict = Depends(get_current_user)):
    return UserResponse(
        id=user["id"],
        full_name=user["full_name"],
        email=user["email"],
        citizenship_number=user["citizenship_number"],
        province_id=user["province_id"],
        district=user["district"],
        is_verified=user["is_verified"],
        is_admin=user["is_admin"],
        created_at=user["created_at"]
    )

# Nepal Data Routes
@api_router.get("/nepal/provinces")
async def get_provinces():
    return NEPAL_PROVINCES

@api_router.get("/nepal/districts/{province_id}")
async def get_districts(province_id: int):
    if province_id not in NEPAL_DISTRICTS:
        raise HTTPException(status_code=404, detail="Province not found")
    return NEPAL_DISTRICTS[province_id]

# Election Routes
@api_router.post("/elections", response_model=ElectionResponse)
async def create_election(data: ElectionCreate, admin: dict = Depends(get_admin_user)):
    election_id = str(uuid.uuid4())
    election_doc = {
        "id": election_id,
        "title": data.title,
        "description": data.description,
        "election_type": data.election_type,
        "province_id": data.province_id,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "status": "upcoming",
        "total_votes": 0,
        "created_by": admin["id"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.elections.insert_one(election_doc)
    return ElectionResponse(**{k: v for k, v in election_doc.items() if k != "created_by"})

@api_router.get("/elections", response_model=List[ElectionResponse])
async def get_elections(status: Optional[str] = None):
    query = {}
    if status:
        query["status"] = status
    elections = await db.elections.find(query, {"_id": 0, "created_by": 0}).to_list(100)
    return elections

@api_router.get("/elections/{election_id}", response_model=ElectionResponse)
async def get_election(election_id: str):
    election = await db.elections.find_one({"id": election_id}, {"_id": 0, "created_by": 0})
    if not election:
        raise HTTPException(status_code=404, detail="Election not found")
    return election

@api_router.put("/elections/{election_id}", response_model=ElectionResponse)
async def update_election(election_id: str, data: ElectionCreate, admin: dict = Depends(get_admin_user)):
    election = await db.elections.find_one({"id": election_id})
    if not election:
        raise HTTPException(status_code=404, detail="Election not found")
    
    update_data = data.model_dump()
    await db.elections.update_one({"id": election_id}, {"$set": update_data})
    
    updated = await db.elections.find_one({"id": election_id}, {"_id": 0, "created_by": 0})
    return updated

@api_router.patch("/elections/{election_id}/status")
async def update_election_status(election_id: str, status: str, admin: dict = Depends(get_admin_user)):
    if status not in ["upcoming", "active", "completed"]:
        raise HTTPException(status_code=400, detail="Invalid status")
    
    result = await db.elections.update_one({"id": election_id}, {"$set": {"status": status}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Election not found")
    return {"message": "Status updated successfully"}

@api_router.delete("/elections/{election_id}")
async def delete_election(election_id: str, admin: dict = Depends(get_admin_user)):
    result = await db.elections.delete_one({"id": election_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Election not found")
    await db.candidates.delete_many({"election_id": election_id})
    await db.votes.delete_many({"election_id": election_id})
    return {"message": "Election deleted successfully"}

# Candidate Routes
@api_router.post("/candidates", response_model=CandidateResponse)
async def create_candidate(data: CandidateCreate, admin: dict = Depends(get_admin_user)):
    election = await db.elections.find_one({"id": data.election_id})
    if not election:
        raise HTTPException(status_code=404, detail="Election not found")
    
    candidate_id = str(uuid.uuid4())
    candidate_doc = {
        "id": candidate_id,
        "election_id": data.election_id,
        "full_name": data.full_name,
        "party_name": data.party_name,
        "party_symbol": data.party_symbol,
        "bio": data.bio,
        "photo_url": data.photo_url,
        "vote_count": 0,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.candidates.insert_one(candidate_doc)
    return CandidateResponse(**{k: v for k, v in candidate_doc.items() if k != "created_at"})

@api_router.get("/candidates", response_model=List[CandidateResponse])
async def get_candidates(election_id: Optional[str] = None):
    query = {}
    if election_id:
        query["election_id"] = election_id
    candidates = await db.candidates.find(query, {"_id": 0, "created_at": 0}).to_list(100)
    return candidates

@api_router.get("/candidates/{candidate_id}", response_model=CandidateResponse)
async def get_candidate(candidate_id: str):
    candidate = await db.candidates.find_one({"id": candidate_id}, {"_id": 0, "created_at": 0})
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    return candidate

@api_router.delete("/candidates/{candidate_id}")
async def delete_candidate(candidate_id: str, admin: dict = Depends(get_admin_user)):
    result = await db.candidates.delete_one({"id": candidate_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Candidate not found")
    return {"message": "Candidate deleted successfully"}

# Voting Routes
@api_router.post("/votes", response_model=VoteResponse)
async def cast_vote(data: VoteCreate, user: dict = Depends(get_current_user)):
    # Check if election exists and is active
    election = await db.elections.find_one({"id": data.election_id})
    if not election:
        raise HTTPException(status_code=404, detail="Election not found")
    if election["status"] != "active":
        raise HTTPException(status_code=400, detail="Election is not active")
    
    # Check if user already voted in this election
    existing_vote = await db.votes.find_one({
        "election_id": data.election_id,
        "voter_id": user["id"]
    })
    if existing_vote:
        raise HTTPException(status_code=400, detail="You have already voted in this election")
    
    # Check if candidate exists
    candidate = await db.candidates.find_one({"id": data.candidate_id, "election_id": data.election_id})
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    # Create vote
    vote_id = str(uuid.uuid4())
    vote_hash = str(uuid.uuid4())[:8].upper()
    voted_at = datetime.now(timezone.utc).isoformat()
    
    vote_doc = {
        "id": vote_id,
        "election_id": data.election_id,
        "candidate_id": data.candidate_id,
        "voter_id": user["id"],
        "vote_hash": vote_hash,
        "voted_at": voted_at
    }
    await db.votes.insert_one(vote_doc)
    
    # Update candidate vote count
    await db.candidates.update_one(
        {"id": data.candidate_id},
        {"$inc": {"vote_count": 1}}
    )
    
    # Update election total votes
    await db.elections.update_one(
        {"id": data.election_id},
        {"$inc": {"total_votes": 1}}
    )
    
    return VoteResponse(**{k: v for k, v in vote_doc.items()})

@api_router.get("/votes/my-votes", response_model=List[VoteResponse])
async def get_my_votes(user: dict = Depends(get_current_user)):
    votes = await db.votes.find({"voter_id": user["id"]}, {"_id": 0}).to_list(100)
    return votes

@api_router.get("/votes/verify/{vote_hash}")
async def verify_vote(vote_hash: str):
    vote = await db.votes.find_one({"vote_hash": vote_hash}, {"_id": 0, "voter_id": 0})
    if not vote:
        raise HTTPException(status_code=404, detail="Vote not found")
    
    candidate = await db.candidates.find_one({"id": vote["candidate_id"]}, {"_id": 0})
    election = await db.elections.find_one({"id": vote["election_id"]}, {"_id": 0})
    
    return {
        "vote": vote,
        "candidate": candidate,
        "election": election
    }

@api_router.get("/votes/check/{election_id}")
async def check_if_voted(election_id: str, user: dict = Depends(get_current_user)):
    vote = await db.votes.find_one({
        "election_id": election_id,
        "voter_id": user["id"]
    }, {"_id": 0})
    return {"has_voted": vote is not None, "vote": vote}

# Results Routes
@api_router.get("/results/{election_id}")
async def get_election_results(election_id: str):
    election = await db.elections.find_one({"id": election_id}, {"_id": 0, "created_by": 0})
    if not election:
        raise HTTPException(status_code=404, detail="Election not found")
    
    candidates = await db.candidates.find(
        {"election_id": election_id}, 
        {"_id": 0, "created_at": 0}
    ).sort("vote_count", -1).to_list(100)
    
    total_votes = sum(c["vote_count"] for c in candidates)
    
    results = []
    for c in candidates:
        percentage = (c["vote_count"] / total_votes * 100) if total_votes > 0 else 0
        results.append({
            **c,
            "percentage": round(percentage, 2)
        })
    
    return {
        "election": election,
        "candidates": results,
        "total_votes": total_votes
    }

# Admin Routes
@api_router.get("/admin/stats")
async def get_admin_stats(admin: dict = Depends(get_admin_user)):
    total_users = await db.users.count_documents({})
    total_elections = await db.elections.count_documents({})
    active_elections = await db.elections.count_documents({"status": "active"})
    total_votes = await db.votes.count_documents({})
    
    return {
        "total_users": total_users,
        "total_elections": total_elections,
        "active_elections": active_elections,
        "total_votes": total_votes
    }

@api_router.get("/admin/users")
async def get_all_users(admin: dict = Depends(get_admin_user)):
    users = await db.users.find({}, {"_id": 0, "password_hash": 0}).to_list(1000)
    return users

@api_router.patch("/admin/users/{user_id}/verify")
async def verify_user(user_id: str, admin: dict = Depends(get_admin_user)):
    result = await db.users.update_one({"id": user_id}, {"$set": {"is_verified": True}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User verified successfully"}

@api_router.patch("/admin/users/{user_id}/make-admin")
async def make_admin(user_id: str, admin: dict = Depends(get_admin_user)):
    result = await db.users.update_one({"id": user_id}, {"$set": {"is_admin": True}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User is now an admin"}

# Root route
@api_router.get("/")
async def root():
    return {"message": "Nepal Online Voting System API", "version": "1.0.0"}

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
