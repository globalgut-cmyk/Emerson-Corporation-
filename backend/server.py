from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, EmailStr, Field, ConfigDict
from typing import List, Optional
import os
import logging
from pathlib import Path
from datetime import datetime, timezone, timedelta
import uuid
import jwt
import bcrypt
import asyncio
import resend
from paypalcheckoutsdk.core import PayPalHttpClient, SandboxEnvironment, LiveEnvironment
from paypalcheckoutsdk.orders import OrdersCreateRequest, OrdersCaptureRequest

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24 * 7  # 7 days

# PayPal Configuration
PAYPAL_CLIENT_ID = os.environ.get('PAYPAL_CLIENT_ID', '')
PAYPAL_SECRET = os.environ.get('PAYPAL_SECRET', '')
PAYPAL_MODE = os.environ.get('PAYPAL_MODE', 'sandbox')  # sandbox or live

# Email Configuration
RESEND_API_KEY = os.environ.get('RESEND_API_KEY', '')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'onboarding@resend.dev')
ADMIN_EMAIL = os.environ.get('ADMIN_EMAIL', 'globalgut@gmail.com')

# Initialize Resend
if RESEND_API_KEY:
    resend.api_key = RESEND_API_KEY

# Initialize PayPal Client
if PAYPAL_CLIENT_ID and PAYPAL_SECRET:
    environment = SandboxEnvironment(client_id=PAYPAL_CLIENT_ID, client_secret=PAYPAL_SECRET) if PAYPAL_MODE == 'sandbox' else LiveEnvironment(client_id=PAYPAL_CLIENT_ID, client_secret=PAYPAL_SECRET)
    paypal_client = PayPalHttpClient(environment)
else:
    paypal_client = None

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Shipping rates
SHIPPING_RATES = {
    "domestic": 15.00,
    "international": 45.00
}

# ============= MODELS =============

class Product(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: int
    name: str
    category: str
    description: str
    price: float
    image: str
    featured: bool = False
    in_stock: bool = True
    stock_quantity: Optional[int] = None
    available_gauges: List[str] = ["Light", "Medium", "Heavy"]
    available_finishes: List[str] = ["Plain Gut", "Varnished"]

class ProductUpdate(BaseModel):
    in_stock: Optional[bool] = None
    stock_quantity: Optional[int] = None

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    password_hash: str
    is_admin: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserSignup(BaseModel):
    email: EmailStr
    name: str
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    is_admin: bool

class CartItem(BaseModel):
    product_id: int
    product_name: str
    price: float
    quantity: int
    image: str

class CartItemAdd(BaseModel):
    product_id: int
    product_name: str
    price: float
    quantity: int = 1
    image: str

class ShippingInfo(BaseModel):
    full_name: str
    address: str
    city: str
    state: str
    postal_code: str
    country: str
    phone: str
    shipping_type: str  # "domestic" or "international"

class OrderCreate(BaseModel):
    items: List[CartItem]
    shipping: ShippingInfo
    subtotal: float
    shipping_cost: float
    total: float

class Order(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    user_email: str
    user_name: str
    items: List[dict]
    shipping: dict
    subtotal: float
    shipping_cost: float
    total: float
    status: str = "pending"  # pending, paid, shipped, delivered
    paypal_order_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# ============= AUTHENTICATION =============

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str) -> str:
    expiration = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    return jwt.encode({"user_id": user_id, "exp": expiration}, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("user_id")
        
        user = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_admin_user(user: dict = Depends(get_current_user)) -> dict:
    if not user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

# ============= AUTH ENDPOINTS =============

@api_router.post("/auth/signup", response_model=dict)
async def signup(user_data: UserSignup):
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user = User(
        email=user_data.email,
        name=user_data.name,
        password_hash=hash_password(user_data.password)
    )
    
    user_dict = user.model_dump()
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    
    token = create_token(user.id)
    
    return {
        "token": token,
        "user": {
            "id": user.id,
            "email": user.email,
            "name": user.name,
            "is_admin": user.is_admin
        }
    }

@api_router.post("/auth/login", response_model=dict)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    
    if not user or not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    token = create_token(user["id"])
    
    return {
        "token": token,
        "user": {
            "id": user["id"],
            "email": user["email"],
            "name": user["name"],
            "is_admin": user.get("is_admin", False)
        }
    }

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(user: dict = Depends(get_current_user)):
    return user

# ============= CART ENDPOINTS =============

@api_router.get("/cart")
async def get_cart(user: dict = Depends(get_current_user)):
    cart_items = await db.cart.find({"user_id": user["id"]}, {"_id": 0}).to_list(100)
    return cart_items

@api_router.post("/cart")
async def add_to_cart(item: CartItemAdd, user: dict = Depends(get_current_user)):
    # Check if item already in cart
    existing = await db.cart.find_one({"user_id": user["id"], "product_id": item.product_id})
    
    if existing:
        # Update quantity
        new_quantity = existing["quantity"] + item.quantity
        await db.cart.update_one(
            {"user_id": user["id"], "product_id": item.product_id},
            {"$set": {"quantity": new_quantity}}
        )
    else:
        # Add new item
        cart_item = {
            "user_id": user["id"],
            "product_id": item.product_id,
            "product_name": item.product_name,
            "price": item.price,
            "quantity": item.quantity,
            "image": item.image
        }
        await db.cart.insert_one(cart_item)
    
    return {"message": "Item added to cart"}

@api_router.put("/cart/{product_id}")
async def update_cart_item(product_id: int, quantity: int, user: dict = Depends(get_current_user)):
    if quantity <= 0:
        await db.cart.delete_one({"user_id": user["id"], "product_id": product_id})
        return {"message": "Item removed from cart"}
    
    await db.cart.update_one(
        {"user_id": user["id"], "product_id": product_id},
        {"$set": {"quantity": quantity}}
    )
    return {"message": "Cart updated"}

@api_router.delete("/cart/{product_id}")
async def remove_from_cart(product_id: int, user: dict = Depends(get_current_user)):
    await db.cart.delete_one({"user_id": user["id"], "product_id": product_id})
    return {"message": "Item removed from cart"}

@api_router.delete("/cart")
async def clear_cart(user: dict = Depends(get_current_user)):
    await db.cart.delete_many({"user_id": user["id"]})
    return {"message": "Cart cleared"}

# ============= ORDER ENDPOINTS =============

@api_router.post("/orders")
async def create_order(order_data: OrderCreate, user: dict = Depends(get_current_user)):
    order = Order(
        user_id=user["id"],
        user_email=user["email"],
        user_name=user["name"],
        items=[item.model_dump() for item in order_data.items],
        shipping=order_data.shipping.model_dump(),
        subtotal=order_data.subtotal,
        shipping_cost=order_data.shipping_cost,
        total=order_data.total
    )
    
    order_dict = order.model_dump()
    order_dict['created_at'] = order_dict['created_at'].isoformat()
    
    await db.orders.insert_one(order_dict)
    
    return {"order_id": order.id, "message": "Order created"}

@api_router.get("/orders")
async def get_user_orders(user: dict = Depends(get_current_user)):
    orders = await db.orders.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    for order in orders:
        if isinstance(order['created_at'], str):
            order['created_at'] = datetime.fromisoformat(order['created_at'])
    
    return orders

@api_router.get("/orders/{order_id}")
async def get_order(order_id: str, user: dict = Depends(get_current_user)):
    order = await db.orders.find_one({"id": order_id, "user_id": user["id"]}, {"_id": 0})
    
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    if isinstance(order['created_at'], str):
        order['created_at'] = datetime.fromisoformat(order['created_at'])
    
    return order

# ============= PAYPAL ENDPOINTS =============

@api_router.post("/paypal/create-order")
async def create_paypal_order(order_id: str, user: dict = Depends(get_current_user)):
    if not paypal_client:
        raise HTTPException(status_code=500, detail="PayPal not configured")
    
    order = await db.orders.find_one({"id": order_id, "user_id": user["id"]})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    request = OrdersCreateRequest()
    request.prefer('return=representation')
    request.request_body({
        "intent": "CAPTURE",
        "purchase_units": [{
            "reference_id": order_id,
            "amount": {
                "currency_code": "USD",
                "value": f"{order['total']:.2f}"
            },
            "description": f"Global Gut Order #{order_id[:8]}"
        }]
    })
    
    try:
        response = paypal_client.execute(request)
        
        await db.orders.update_one(
            {"id": order_id},
            {"$set": {"paypal_order_id": response.result.id}}
        )
        
        return {"paypal_order_id": response.result.id}
    except Exception as e:
        logging.error(f"PayPal order creation failed: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to create PayPal order")

@api_router.post("/paypal/capture-order")
async def capture_paypal_order(paypal_order_id: str, user: dict = Depends(get_current_user)):
    if not paypal_client:
        raise HTTPException(status_code=500, detail="PayPal not configured")
    
    request = OrdersCaptureRequest(paypal_order_id)
    
    try:
        response = paypal_client.execute(request)
        
        # Update order status
        order = await db.orders.find_one({"paypal_order_id": paypal_order_id})
        
        if order:
            await db.orders.update_one(
                {"paypal_order_id": paypal_order_id},
                {"$set": {"status": "paid"}}
            )
            
            # Clear user's cart
            await db.cart.delete_many({"user_id": user["id"]})
            
            # Send email notifications
            if RESEND_API_KEY:
                try:
                    await send_order_emails(order)
                except Exception as e:
                    logging.error(f"Failed to send email: {str(e)}")
        
        return {"status": "success", "order_status": "paid"}
    except Exception as e:
        logging.error(f"PayPal capture failed: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to capture payment")

# ============= EMAIL FUNCTIONALITY =============

async def send_order_emails(order: dict):
    """Send order confirmation to customer and notification to admin"""
    
    items_html = ""
    for item in order['items']:
        items_html += f"""
        <tr>
            <td style="padding: 10px; border-bottom: 1px solid #ddd;">{item['product_name']}</td>
            <td style="padding: 10px; border-bottom: 1px solid #ddd; text-align: center;">{item['quantity']}</td>
            <td style="padding: 10px; border-bottom: 1px solid #ddd; text-align: right;">${item['price']:.2f}</td>
            <td style="padding: 10px; border-bottom: 1px solid #ddd; text-align: right;">${item['price'] * item['quantity']:.2f}</td>
        </tr>
        """
    
    shipping = order['shipping']
    
    # Customer email
    customer_html = f"""
    <html>
        <body style="font-family: Arial, sans-serif; color: #2C2416; background-color: #F5F5DC; padding: 20px;">
            <div style="max-width: 600px; margin: 0 auto; background: white; padding: 30px; border: 2px solid #8B4513;">
                <h1 style="color: #8B4513; font-family: 'Georgia', serif;">Order Confirmation</h1>
                <p>Dear {order['user_name']},</p>
                <p>Thank you for your order! We've received your payment and will begin crafting your natural gut strings.</p>
                
                <h2 style="color: #8B4513;">Order Details</h2>
                <p><strong>Order ID:</strong> {order['id'][:8]}</p>
                
                <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
                    <tr style="background-color: #8B4513; color: white;">
                        <th style="padding: 10px; text-align: left;">Item</th>
                        <th style="padding: 10px; text-align: center;">Qty</th>
                        <th style="padding: 10px; text-align: right;">Price</th>
                        <th style="padding: 10px; text-align: right;">Total</th>
                    </tr>
                    {items_html}
                    <tr>
                        <td colspan="3" style="padding: 10px; text-align: right;"><strong>Subtotal:</strong></td>
                        <td style="padding: 10px; text-align: right;">${order['subtotal']:.2f}</td>
                    </tr>
                    <tr>
                        <td colspan="3" style="padding: 10px; text-align: right;"><strong>Shipping ({shipping['shipping_type']}):</strong></td>
                        <td style="padding: 10px; text-align: right;">${order['shipping_cost']:.2f}</td>
                    </tr>
                    <tr style="background-color: #F5F5DC;">
                        <td colspan="3" style="padding: 10px; text-align: right;"><strong>Total:</strong></td>
                        <td style="padding: 10px; text-align: right;"><strong>${order['total']:.2f}</strong></td>
                    </tr>
                </table>
                
                <h2 style="color: #8B4513;">Shipping Address</h2>
                <p>
                    {shipping['full_name']}<br>
                    {shipping['address']}<br>
                    {shipping['city']}, {shipping['state']} {shipping['postal_code']}<br>
                    {shipping['country']}<br>
                    Phone: {shipping['phone']}
                </p>
                
                <p style="margin-top: 30px;">We'll send you another email when your order ships.</p>
                <p>Best regards,<br><strong>Global Gut Team</strong></p>
            </div>
        </body>
    </html>
    """
    
    # Admin notification
    admin_html = f"""
    <html>
        <body style="font-family: Arial, sans-serif;">
            <h1>New Order Received!</h1>
            <p><strong>Order ID:</strong> {order['id'][:8]}</p>
            <p><strong>Customer:</strong> {order['user_name']} ({order['user_email']})</p>
            <p><strong>Total:</strong> ${order['total']:.2f}</p>
            <p><strong>Shipping:</strong> {shipping['shipping_type']}</p>
            
            <h2>Items:</h2>
            <table border="1" cellpadding="5">
                <tr>
                    <th>Item</th>
                    <th>Qty</th>
                    <th>Price</th>
                </tr>
                {"".join([f"<tr><td>{item['product_name']}</td><td>{item['quantity']}</td><td>${item['price']:.2f}</td></tr>" for item in order['items']])}
            </table>
            
            <h2>Shipping Address:</h2>
            <p>
                {shipping['full_name']}<br>
                {shipping['address']}<br>
                {shipping['city']}, {shipping['state']} {shipping['postal_code']}<br>
                {shipping['country']}<br>
                Phone: {shipping['phone']}
            </p>
        </body>
    </html>
    """
    
    # Send customer email
    await asyncio.to_thread(
        resend.Emails.send,
        {
            "from": SENDER_EMAIL,
            "to": [order['user_email']],
            "subject": f"Order Confirmation - Global Gut #{order['id'][:8]}",
            "html": customer_html
        }
    )
    
    # Send admin notification
    await asyncio.to_thread(
        resend.Emails.send,
        {
            "from": SENDER_EMAIL,
            "to": [ADMIN_EMAIL],
            "subject": f"New Order #{order['id'][:8]} - ${order['total']:.2f}",
            "html": admin_html
        }
    )

# ============= ADMIN ENDPOINTS =============

@api_router.get("/admin/orders")
async def get_all_orders(admin: dict = Depends(get_admin_user)):
    orders = await db.orders.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    
    for order in orders:
        if isinstance(order['created_at'], str):
            order['created_at'] = datetime.fromisoformat(order['created_at'])
    
    return orders

@api_router.put("/admin/orders/{order_id}/status")
async def update_order_status(order_id: str, status: str, admin: dict = Depends(get_admin_user)):
    valid_statuses = ["pending", "paid", "shipped", "delivered"]
    if status not in valid_statuses:
        raise HTTPException(status_code=400, detail="Invalid status")
    
    result = await db.orders.update_one(
        {"id": order_id},
        {"$set": {"status": status}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Order not found")
    
    return {"message": "Order status updated"}

@api_router.get("/admin/stats")
async def get_admin_stats(admin: dict = Depends(get_admin_user)):
    total_orders = await db.orders.count_documents({})
    paid_orders = await db.orders.count_documents({"status": "paid"})
    
    # Calculate total revenue
    pipeline = [
        {"$match": {"status": "paid"}},
        {"$group": {"_id": None, "total": {"$sum": "$total"}}}
    ]
    revenue_result = await db.orders.aggregate(pipeline).to_list(1)
    total_revenue = revenue_result[0]["total"] if revenue_result else 0
    
    total_users = await db.users.count_documents({})
    
    return {
        "total_orders": total_orders,
        "paid_orders": paid_orders,
        "pending_orders": total_orders - paid_orders,
        "total_revenue": total_revenue,
        "total_users": total_users
    }

# ============= BASIC ENDPOINTS =============

@api_router.get("/")
async def root():
    return {"message": "Global Gut API"}

@api_router.get("/shipping-rates")
async def get_shipping_rates():
    return SHIPPING_RATES

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
