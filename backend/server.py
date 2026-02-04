from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone
import aiohttp
import asyncio

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# CoinGecko API base URL (free tier, no API key)
COINGECKO_BASE_URL = "https://api.coingecko.com/api/v3"

# Models
class Favorite(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    asset_id: str
    asset_type: str  # 'crypto' or 'stock'
    symbol: str
    name: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class FavoriteCreate(BaseModel):
    asset_id: str
    asset_type: str
    symbol: str
    name: str

# CoinGecko API helper with retry logic
async def fetch_coingecko(endpoint: str, retries: int = 3):
    """Fetch data from CoinGecko API with retry logic"""
    url = f"{COINGECKO_BASE_URL}{endpoint}"
    
    for attempt in range(retries):
        async with aiohttp.ClientSession() as session:
            try:
                await asyncio.sleep(attempt * 1)  # Progressive delay
                async with session.get(url, timeout=aiohttp.ClientTimeout(total=15)) as response:
                    if response.status == 200:
                        return await response.json()
                    elif response.status == 429:
                        # Rate limited, wait longer
                        await asyncio.sleep(5)
                        continue
                    else:
                        logger.warning(f"CoinGecko API returned status {response.status}")
                        if attempt == retries - 1:
                            raise HTTPException(status_code=response.status, detail="CoinGecko API error")
            except asyncio.TimeoutError:
                if attempt == retries - 1:
                    raise HTTPException(status_code=504, detail="CoinGecko API timeout")
            except Exception as e:
                if attempt == retries - 1:
                    logger.error(f"API error: {str(e)}")
                    raise HTTPException(status_code=500, detail=f"API error: {str(e)}")
    
    raise HTTPException(status_code=500, detail="Failed to fetch data after retries")

# Crypto endpoints
@api_router.get("/crypto/markets")
async def get_crypto_markets(limit: int = 50):
    """Get top cryptocurrencies by market cap"""
    data = await fetch_coingecko(
        f"/coins/markets?vs_currency=usd&order=market_cap_desc&per_page={limit}&page=1&sparkline=false&price_change_percentage=24h"
    )
    return data

@api_router.get("/crypto/{coin_id}")
async def get_crypto_detail(coin_id: str):
    """Get detailed information for a specific cryptocurrency"""
    data = await fetch_coingecko(
        f"/coins/{coin_id}?localization=false&tickers=false&community_data=false&developer_data=false"
    )
    return data

@api_router.get("/crypto/{coin_id}/chart")
async def get_crypto_chart(coin_id: str, days: str = "7"):
    """Get price chart data for a cryptocurrency"""
    data = await fetch_coingecko(
        f"/coins/{coin_id}/market_chart?vs_currency=usd&days={days}"
    )
    return data

@api_router.get("/crypto/search")
async def search_crypto(query: str):
    """Search for cryptocurrencies"""
    data = await fetch_coingecko(f"/search?query={query}")
    return data

# Mock stock data (since we're using free CoinGecko, stocks would need a separate API)
@api_router.get("/stocks/markets")
async def get_stock_markets():
    """Get mock stock data"""
    mock_stocks = [
        {
            "id": "AAPL",
            "symbol": "AAPL",
            "name": "Apple Inc.",
            "current_price": 178.50,
            "price_change_percentage_24h": 1.25,
            "market_cap": 2800000000000,
            "total_volume": 52000000000,
            "image": "https://logo.clearbit.com/apple.com"
        },
        {
            "id": "TSLA",
            "symbol": "TSLA",
            "name": "Tesla, Inc.",
            "current_price": 242.80,
            "price_change_percentage_24h": -0.85,
            "market_cap": 770000000000,
            "total_volume": 125000000000,
            "image": "https://logo.clearbit.com/tesla.com"
        },
        {
            "id": "GOOGL",
            "symbol": "GOOGL",
            "name": "Alphabet Inc.",
            "current_price": 142.30,
            "price_change_percentage_24h": 0.65,
            "market_cap": 1800000000000,
            "total_volume": 28000000000,
            "image": "https://logo.clearbit.com/google.com"
        },
        {
            "id": "MSFT",
            "symbol": "MSFT",
            "name": "Microsoft Corporation",
            "current_price": 415.20,
            "price_change_percentage_24h": 0.95,
            "market_cap": 3100000000000,
            "total_volume": 34000000000,
            "image": "https://logo.clearbit.com/microsoft.com"
        },
        {
            "id": "AMZN",
            "symbol": "AMZN",
            "name": "Amazon.com Inc.",
            "current_price": 178.90,
            "price_change_percentage_24h": 1.45,
            "market_cap": 1900000000000,
            "total_volume": 45000000000,
            "image": "https://logo.clearbit.com/amazon.com"
        },
        {
            "id": "NVDA",
            "symbol": "NVDA",
            "name": "NVIDIA Corporation",
            "current_price": 785.50,
            "price_change_percentage_24h": 2.15,
            "market_cap": 1950000000000,
            "total_volume": 52000000000,
            "image": "https://logo.clearbit.com/nvidia.com"
        }
    ]
    return mock_stocks

@api_router.get("/stocks/{stock_id}/chart")
async def get_stock_chart(stock_id: str, days: str = "7"):
    """Get mock chart data for a stock"""
    import random
    from datetime import timedelta
    
    # Generate mock price data
    base_price = 150.0
    prices = []
    now = datetime.now(timezone.utc)
    days_int = int(days) if days.isdigit() else 7
    
    for i in range(days_int * 24):  # hourly data
        timestamp = int((now - timedelta(hours=days_int * 24 - i)).timestamp() * 1000)
        price = base_price + random.uniform(-20, 20)
        prices.append([timestamp, price])
    
    return {"prices": prices}

# Favorites endpoints
@api_router.post("/favorites", response_model=Favorite)
async def add_favorite(favorite: FavoriteCreate):
    """Add an asset to favorites"""
    fav_obj = Favorite(**favorite.model_dump())
    doc = fav_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.favorites.insert_one(doc)
    return fav_obj

@api_router.get("/favorites", response_model=List[Favorite])
async def get_favorites():
    """Get all favorite assets"""
    favorites = await db.favorites.find({}, {"_id": 0}).to_list(1000)
    
    for fav in favorites:
        if isinstance(fav['created_at'], str):
            fav['created_at'] = datetime.fromisoformat(fav['created_at'])
    
    return favorites

@api_router.delete("/favorites/{asset_id}")
async def remove_favorite(asset_id: str):
    """Remove an asset from favorites"""
    result = await db.favorites.delete_one({"asset_id": asset_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Favorite not found")
    
    return {"message": "Favorite removed successfully"}

# Health check
@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "service": "crypto-stock-tracker"}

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