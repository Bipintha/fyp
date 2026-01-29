from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, UploadFile, File, Form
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
from datetime import datetime, timezone, timedelta, date
import jwt
import bcrypt
import smtplib
import random
import string
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import base64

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

# Gmail SMTP Settings
SMTP_EMAIL = os.environ.get('SMTP_EMAIL', '')
SMTP_PASSWORD = os.environ.get('SMTP_PASSWORD', '')
SMTP_HOST = 'smtp.gmail.com'
SMTP_PORT = 587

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

class VerifyEmail(BaseModel):
    email: EmailStr
    code: str

class ResendCode(BaseModel):
    email: EmailStr

class ForgotPassword(BaseModel):
    email: EmailStr

class ResetPassword(BaseModel):
    email: EmailStr
    code: str
    new_password: str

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
    date_of_birth: Optional[str] = None
    citizenship_photo: Optional[str] = None
    user_photo: Optional[str] = None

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

def generate_verification_code() -> str:
    return ''.join(random.choices(string.digits, k=6))

def send_verification_email(to_email: str, code: str, full_name: str) -> bool:
    """Send verification email via Gmail SMTP"""
    if not SMTP_EMAIL or not SMTP_PASSWORD:
        logger.warning("SMTP credentials not configured, skipping email")
        return False
    
    try:
        msg = MIMEMultipart('alternative')
        msg['Subject'] = f'DIGITAL-NEPAL: Email Verification Code - {code}'
        msg['From'] = SMTP_EMAIL
        msg['To'] = to_email
        
        html_content = f"""
        <html>
        <body style="font-family: 'Public Sans', Arial, sans-serif; background-color: #F8F9FA; padding: 40px;">
            <div style="max-width: 500px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
                <div style="background: linear-gradient(135deg, #D90429 0%, #003049 100%); padding: 30px; text-align: center;">
                    <h1 style="color: white; margin: 0; font-size: 28px;">DIGITAL-NEPAL</h1>
                    <p style="color: rgba(255,255,255,0.8); margin: 5px 0 0 0; font-size: 12px;">YOUR VOTE FOR BETTER TOMORROW</p>
                </div>
                <div style="padding: 40px;">
                    <h2 style="color: #003049; margin-top: 0;">Verify Your Email</h2>
                    <p style="color: #64748B;">Namaste {full_name},</p>
                    <p style="color: #64748B;">Welcome to DIGITAL-NEPAL! Use the verification code below to complete your registration:</p>
                    <div style="background: #F8F9FA; border-radius: 8px; padding: 20px; text-align: center; margin: 30px 0;">
                        <span style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #D90429;">{code}</span>
                    </div>
                    <p style="color: #64748B; font-size: 14px;">This code expires in 15 minutes.</p>
                    <p style="color: #64748B; font-size: 14px;">If you didn't request this, please ignore this email.</p>
                </div>
                <div style="background: #003049; padding: 20px; text-align: center;">
                    <p style="color: rgba(255,255,255,0.6); margin: 0; font-size: 12px;">© {datetime.now().year} DIGITAL-NEPAL. All rights reserved.</p>
                </div>
            </div>
        </body>
        </html>
        """
        
        msg.attach(MIMEText(html_content, 'html'))
        
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as server:
            server.starttls()
            server.login(SMTP_EMAIL, SMTP_PASSWORD)
            server.sendmail(SMTP_EMAIL, to_email, msg.as_string())
        
        logger.info(f"Verification email sent to {to_email}")
        return True
    except Exception as e:
        logger.error(f"Failed to send email: {str(e)}")
        return False

def send_rejection_email(to_email: str, full_name: str) -> bool:
    """Send rejection notification email via Gmail SMTP"""
    if not SMTP_EMAIL or not SMTP_PASSWORD:
        logger.warning("SMTP credentials not configured, skipping email")
        return False
    
    try:
        msg = MIMEMultipart('alternative')
        msg['Subject'] = 'DIGITAL-NEPAL: Account Verification Rejected'
        msg['From'] = SMTP_EMAIL
        msg['To'] = to_email
        
        html_content = f"""
        <html>
        <body style="font-family: 'Public Sans', Arial, sans-serif; background-color: #F8F9FA; padding: 40px;">
            <div style="max-width: 500px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
                <div style="background: linear-gradient(135deg, #D90429 0%, #003049 100%); padding: 30px; text-align: center;">
                    <h1 style="color: white; margin: 0; font-size: 28px;">DIGITAL-NEPAL</h1>
                    <p style="color: rgba(255,255,255,0.8); margin: 5px 0 0 0; font-size: 12px;">YOUR VOTE FOR BETTER TOMORROW</p>
                </div>
                <div style="padding: 40px;">
                    <h2 style="color: #D90429; margin-top: 0;">⚠️ Verification Rejected</h2>
                    <p style="color: #64748B;">Namaste {full_name},</p>
                    <p style="color: #64748B;">We regret to inform you that your account verification has been <strong style="color: #D90429;">rejected</strong> by our verification team.</p>
                    
                    <div style="background: #FEF2F2; border: 1px solid #FECACA; border-radius: 8px; padding: 20px; margin: 20px 0;">
                        <p style="color: #991B1B; margin: 0; font-weight: 600;">Possible reasons for rejection:</p>
                        <ul style="color: #64748B; margin: 10px 0 0 0; padding-left: 20px;">
                            <li>Citizenship photo was unclear or unreadable</li>
                            <li>Selfie did not match the citizenship photo</li>
                            <li>Documents appeared to be invalid or tampered</li>
                            <li>Information mismatch between form and documents</li>
                        </ul>
                    </div>
                    
                    <p style="color: #64748B;">Your account has been removed from our system. To participate in elections, please <strong>register again</strong> with valid and clear documents.</p>
                    
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="#" style="display: inline-block; background: #D90429; color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600;">Register Again</a>
                    </div>
                    
                    <p style="color: #64748B; font-size: 14px;">If you believe this was an error, please contact our support team.</p>
                </div>
                <div style="background: #003049; padding: 20px; text-align: center;">
                    <p style="color: rgba(255,255,255,0.6); margin: 0; font-size: 12px;">© {datetime.now().year} DIGITAL-NEPAL. All rights reserved.</p>
                </div>
            </div>
        </body>
        </html>
        """
        
        msg.attach(MIMEText(html_content, 'html'))
        
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as server:
            server.starttls()
            server.login(SMTP_EMAIL, SMTP_PASSWORD)
            server.sendmail(SMTP_EMAIL, to_email, msg.as_string())
        
        logger.info(f"Rejection email sent to {to_email}")
        return True
    except Exception as e:
        logger.error(f"Failed to send rejection email: {str(e)}")
        return False

def send_verified_email(to_email: str, full_name: str) -> bool:
    """Send verification success notification email via Gmail SMTP"""
    if not SMTP_EMAIL or not SMTP_PASSWORD:
        logger.warning("SMTP credentials not configured, skipping email")
        return False
    
    try:
        msg = MIMEMultipart('alternative')
        msg['Subject'] = 'DIGITAL-NEPAL: Account Verified Successfully! ✓'
        msg['From'] = SMTP_EMAIL
        msg['To'] = to_email
        
        html_content = f"""
        <html>
        <body style="font-family: 'Public Sans', Arial, sans-serif; background-color: #F8F9FA; padding: 40px;">
            <div style="max-width: 500px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
                <div style="background: linear-gradient(135deg, #2E8B57 0%, #003049 100%); padding: 30px; text-align: center;">
                    <h1 style="color: white; margin: 0; font-size: 28px;">DIGITAL-NEPAL</h1>
                    <p style="color: rgba(255,255,255,0.8); margin: 5px 0 0 0; font-size: 12px;">YOUR VOTE FOR BETTER TOMORROW</p>
                </div>
                <div style="padding: 40px;">
                    <div style="text-align: center; margin-bottom: 30px;">
                        <div style="width: 80px; height: 80px; background: #2E8B57; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;">
                            <span style="font-size: 40px; color: white;">✓</span>
                        </div>
                    </div>
                    
                    <h2 style="color: #2E8B57; margin-top: 0; text-align: center;">Congratulations!</h2>
                    <p style="color: #64748B; text-align: center;">Namaste {full_name},</p>
                    <p style="color: #64748B; text-align: center; font-size: 18px;">Your account has been <strong style="color: #2E8B57;">successfully verified</strong> by the Election Commission.</p>
                    
                    <div style="background: #F0FDF4; border: 1px solid #BBF7D0; border-radius: 8px; padding: 20px; margin: 30px 0;">
                        <p style="color: #166534; margin: 0; font-weight: 600; text-align: center;">🎉 You are now eligible to vote!</p>
                    </div>
                    
                    <p style="color: #64748B;">You can now participate in all active elections. Log in to your account to:</p>
                    <ul style="color: #64748B; padding-left: 20px;">
                        <li>View active and upcoming elections</li>
                        <li>Cast your vote securely</li>
                        <li>Track your voting history</li>
                        <li>View election results in real-time</li>
                    </ul>
                    
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="#" style="display: inline-block; background: #D90429; color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600;">Login & Vote Now</a>
                    </div>
                    
                    <p style="color: #64748B; font-size: 14px; text-align: center;">Thank you for being part of Nepal's digital democracy.</p>
                </div>
                <div style="background: #003049; padding: 20px; text-align: center;">
                    <p style="color: rgba(255,255,255,0.6); margin: 0; font-size: 12px;">© {datetime.now().year} DIGITAL-NEPAL. All rights reserved.</p>
                </div>
            </div>
        </body>
        </html>
        """
        
        msg.attach(MIMEText(html_content, 'html'))
        
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as server:
            server.starttls()
            server.login(SMTP_EMAIL, SMTP_PASSWORD)
            server.sendmail(SMTP_EMAIL, to_email, msg.as_string())
        
        logger.info(f"Verification success email sent to {to_email}")
        return True
    except Exception as e:
        logger.error(f"Failed to send verification success email: {str(e)}")
        return False

def send_password_reset_email(to_email: str, code: str, full_name: str) -> bool:
    """Send password reset code email via Gmail SMTP"""
    if not SMTP_EMAIL or not SMTP_PASSWORD:
        logger.warning("SMTP credentials not configured, skipping email")
        return False
    
    try:
        msg = MIMEMultipart('alternative')
        msg['Subject'] = f'DIGITAL-NEPAL: Password Reset Code - {code}'
        msg['From'] = SMTP_EMAIL
        msg['To'] = to_email
        
        html_content = f"""
        <html>
        <body style="font-family: 'Public Sans', Arial, sans-serif; background-color: #F8F9FA; padding: 40px;">
            <div style="max-width: 500px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
                <div style="background: linear-gradient(135deg, #D90429 0%, #003049 100%); padding: 30px; text-align: center;">
                    <h1 style="color: white; margin: 0; font-size: 28px;">DIGITAL-NEPAL</h1>
                    <p style="color: rgba(255,255,255,0.8); margin: 5px 0 0 0; font-size: 12px;">YOUR VOTE FOR BETTER TOMORROW</p>
                </div>
                <div style="padding: 40px;">
                    <h2 style="color: #003049; margin-top: 0;">Password Reset Request</h2>
                    <p style="color: #64748B;">Namaste {full_name},</p>
                    <p style="color: #64748B;">We received a request to reset your password. Use the code below to set a new password:</p>
                    <div style="background: #F8F9FA; border-radius: 8px; padding: 20px; text-align: center; margin: 30px 0;">
                        <span style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #D90429;">{code}</span>
                    </div>
                    <p style="color: #64748B; font-size: 14px;">This code expires in 15 minutes.</p>
                    
                    <div style="background: #FEF3C7; border: 1px solid #FCD34D; border-radius: 8px; padding: 15px; margin: 20px 0;">
                        <p style="color: #92400E; margin: 0; font-size: 14px;">
                            <strong>⚠️ Security Notice:</strong> If you didn't request this password reset, please ignore this email and your password will remain unchanged.
                        </p>
                    </div>
                </div>
                <div style="background: #003049; padding: 20px; text-align: center;">
                    <p style="color: rgba(255,255,255,0.6); margin: 0; font-size: 12px;">© {datetime.now().year} DIGITAL-NEPAL. All rights reserved.</p>
                </div>
            </div>
        </body>
        </html>
        """
        
        msg.attach(MIMEText(html_content, 'html'))
        
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as server:
            server.starttls()
            server.login(SMTP_EMAIL, SMTP_PASSWORD)
            server.sendmail(SMTP_EMAIL, to_email, msg.as_string())
        
        logger.info(f"Password reset email sent to {to_email}")
        return True
    except Exception as e:
        logger.error(f"Failed to send password reset email: {str(e)}")
        return False

def calculate_age(birth_date_str: str) -> int:
    """Calculate age from date of birth string"""
    try:
        birth_date = datetime.strptime(birth_date_str, "%Y-%m-%d").date()
        today = date.today()
        age = today.year - birth_date.year - ((today.month, today.day) < (birth_date.month, birth_date.day))
        return age
    except:
        return 0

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
@api_router.post("/auth/register")
async def register(data: UserRegister):
    existing = await db.users.find_one({"$or": [
        {"email": data.email},
        {"citizenship_number": data.citizenship_number}
    ]})
    if existing:
        if existing.get("email") == data.email and not existing.get("email_verified", False):
            # Allow re-registration if email not verified - delete old record
            await db.users.delete_one({"email": data.email})
            await db.verification_codes.delete_many({"email": data.email})
        else:
            raise HTTPException(status_code=400, detail="Email or Citizenship number already registered")
    
    user_id = str(uuid.uuid4())
    verification_code = generate_verification_code()
    code_expiry = datetime.now(timezone.utc) + timedelta(minutes=15)
    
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
        "email_verified": False,
        "citizenship_photo": None,
        "user_photo": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    
    # Store verification code
    await db.verification_codes.delete_many({"email": data.email})
    await db.verification_codes.insert_one({
        "email": data.email,
        "code": verification_code,
        "expires_at": code_expiry.isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    # Send verification email
    email_sent = send_verification_email(data.email, verification_code, data.full_name)
    
    return {
        "message": "Registration successful. Please verify your email.",
        "email": data.email,
        "email_sent": email_sent,
        "requires_verification": True,
        "user_id": user_id
    }

@api_router.post("/auth/upload-photos")
async def upload_verification_photos(
    user_id: str = Form(...),
    citizenship_photo: UploadFile = File(...),
    user_photo: UploadFile = File(...)
):
    """Upload citizenship and user photos for verification"""
    # Validate file types
    allowed_types = ["image/jpeg", "image/png", "image/jpg", "image/webp"]
    if citizenship_photo.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Citizenship photo must be JPEG, PNG or WebP")
    if user_photo.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="User photo must be JPEG, PNG or WebP")
    
    # Check file sizes (max 5MB each)
    max_size = 5 * 1024 * 1024
    citizenship_content = await citizenship_photo.read()
    user_content = await user_photo.read()
    
    if len(citizenship_content) > max_size:
        raise HTTPException(status_code=400, detail="Citizenship photo too large (max 5MB)")
    if len(user_content) > max_size:
        raise HTTPException(status_code=400, detail="User photo too large (max 5MB)")
    
    # Convert to base64
    citizenship_b64 = f"data:{citizenship_photo.content_type};base64,{base64.b64encode(citizenship_content).decode()}"
    user_b64 = f"data:{user_photo.content_type};base64,{base64.b64encode(user_content).decode()}"
    
    # Update user
    result = await db.users.update_one(
        {"id": user_id},
        {"$set": {
            "citizenship_photo": citizenship_b64,
            "user_photo": user_b64
        }}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {"message": "Photos uploaded successfully"}

@api_router.post("/auth/verify-email", response_model=TokenResponse)
async def verify_email(data: VerifyEmail):
    # Find verification code
    code_doc = await db.verification_codes.find_one({"email": data.email}, {"_id": 0})
    if not code_doc:
        raise HTTPException(status_code=400, detail="No verification code found. Please register again.")
    
    # Check expiry
    expiry = datetime.fromisoformat(code_doc["expires_at"])
    if datetime.now(timezone.utc) > expiry:
        await db.verification_codes.delete_one({"email": data.email})
        raise HTTPException(status_code=400, detail="Verification code expired. Please request a new one.")
    
    # Check code
    if code_doc["code"] != data.code:
        raise HTTPException(status_code=400, detail="Invalid verification code")
    
    # Mark email as verified
    await db.users.update_one({"email": data.email}, {"$set": {"email_verified": True}})
    await db.verification_codes.delete_one({"email": data.email})
    
    # Get user and return token
    user = await db.users.find_one({"email": data.email}, {"_id": 0})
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

@api_router.post("/auth/resend-code")
async def resend_verification_code(data: ResendCode):
    user = await db.users.find_one({"email": data.email}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if user.get("email_verified", False):
        raise HTTPException(status_code=400, detail="Email already verified")
    
    verification_code = generate_verification_code()
    code_expiry = datetime.now(timezone.utc) + timedelta(minutes=15)
    
    await db.verification_codes.delete_many({"email": data.email})
    await db.verification_codes.insert_one({
        "email": data.email,
        "code": verification_code,
        "expires_at": code_expiry.isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    email_sent = send_verification_email(data.email, verification_code, user["full_name"])
    
    return {"message": "Verification code sent", "email_sent": email_sent}

@api_router.post("/auth/forgot-password")
async def forgot_password(data: ForgotPassword):
    """Request password reset code"""
    user = await db.users.find_one({"email": data.email}, {"_id": 0})
    if not user:
        # Don't reveal if user exists for security
        return {"message": "If your email is registered, you will receive a reset code", "email_sent": True}
    
    reset_code = generate_verification_code()
    code_expiry = datetime.now(timezone.utc) + timedelta(minutes=15)
    
    # Store reset code
    await db.password_resets.delete_many({"email": data.email})
    await db.password_resets.insert_one({
        "email": data.email,
        "code": reset_code,
        "expires_at": code_expiry.isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    email_sent = send_password_reset_email(data.email, reset_code, user["full_name"])
    
    return {"message": "If your email is registered, you will receive a reset code", "email_sent": email_sent}

@api_router.post("/auth/reset-password")
async def reset_password(data: ResetPassword):
    """Reset password with verification code"""
    # Find reset code
    reset_doc = await db.password_resets.find_one({"email": data.email}, {"_id": 0})
    if not reset_doc:
        raise HTTPException(status_code=400, detail="No reset request found. Please request a new code.")
    
    # Check expiry
    expiry = datetime.fromisoformat(reset_doc["expires_at"])
    if datetime.now(timezone.utc) > expiry:
        await db.password_resets.delete_one({"email": data.email})
        raise HTTPException(status_code=400, detail="Reset code expired. Please request a new one.")
    
    # Check code
    if reset_doc["code"] != data.code:
        raise HTTPException(status_code=400, detail="Invalid reset code")
    
    # Validate new password
    if len(data.new_password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    
    # Update password
    new_hash = hash_password(data.new_password)
    result = await db.users.update_one(
        {"email": data.email},
        {"$set": {"password_hash": new_hash}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Delete reset code
    await db.password_resets.delete_one({"email": data.email})
    
    return {"message": "Password reset successfully. You can now login with your new password."}

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(data: UserLogin):
    user = await db.users.find_one({"email": data.email}, {"_id": 0})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Check if email is verified
    if not user.get("email_verified", False):
        raise HTTPException(status_code=403, detail="Please verify your email first")
    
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
    # Check if user is verified by admin
    if not user.get("is_verified"):
        raise HTTPException(status_code=403, detail="Your account must be verified by admin to vote")
    
    # Check if user is 18+
    if user.get("date_of_birth"):
        age = calculate_age(user["date_of_birth"])
        if age < 18:
            raise HTTPException(status_code=403, detail="You must be 18 years or older to vote")
    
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
    # Add age to each user
    for user in users:
        if user.get("date_of_birth"):
            user["age"] = calculate_age(user["date_of_birth"])
        else:
            user["age"] = None
    return users

@api_router.get("/admin/users/{user_id}")
async def get_user_details(user_id: str, admin: dict = Depends(get_admin_user)):
    """Get full user details including photos for verification"""
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if user.get("date_of_birth"):
        user["age"] = calculate_age(user["date_of_birth"])
    
    return user

@api_router.patch("/admin/users/{user_id}/verify")
async def verify_user(user_id: str, admin: dict = Depends(get_admin_user)):
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    result = await db.users.update_one({"id": user_id}, {"$set": {"is_verified": True}})
    
    # Send verification success email
    email_sent = send_verified_email(user["email"], user["full_name"])
    
    return {"message": "User verified successfully", "email_sent": email_sent}

@api_router.post("/admin/users/{user_id}/reject")
async def reject_user_verification(user_id: str, admin: dict = Depends(get_admin_user)):
    """Reject user verification and notify via email"""
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if user.get("is_verified"):
        raise HTTPException(status_code=400, detail="User is already verified")
    
    # Send rejection email
    email_sent = send_rejection_email(user["email"], user["full_name"])
    
    # Delete the user so they can register again
    await db.users.delete_one({"id": user_id})
    await db.verification_codes.delete_many({"email": user["email"]})
    
    return {"message": "User rejected and notified via email", "email_sent": email_sent}

@api_router.delete("/admin/users/{user_id}")
async def delete_user(user_id: str, admin: dict = Depends(get_admin_user)):
    """Delete a user permanently"""
    # Prevent self-deletion
    if user_id == admin["id"]:
        raise HTTPException(status_code=400, detail="Cannot delete your own account")
    
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Delete user and related data
    await db.users.delete_one({"id": user_id})
    await db.votes.delete_many({"voter_id": user_id})
    await db.verification_codes.delete_many({"email": user["email"]})
    
    return {"message": "User deleted successfully"}

@api_router.patch("/admin/users/{user_id}/make-admin")
async def make_admin(user_id: str, admin: dict = Depends(get_admin_user)):
    result = await db.users.update_one({"id": user_id}, {"$set": {"is_admin": True}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User is now an admin"}

@api_router.patch("/admin/users/{user_id}/remove-admin")
async def remove_admin(user_id: str, admin: dict = Depends(get_admin_user)):
    # Prevent self-demotion
    if user_id == admin["id"]:
        raise HTTPException(status_code=400, detail="Cannot remove your own admin privileges")
    
    result = await db.users.update_one({"id": user_id}, {"$set": {"is_admin": False}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "Admin privileges removed"}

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
