#!/usr/bin/env python3
"""
Backend API Testing for Crypto/Stock Tracker
Tests all API endpoints including CoinGecko integration and MongoDB favorites
"""

import requests
import sys
import json
from datetime import datetime
import time

class CryptoStockTrackerTester:
    def __init__(self, base_url="https://fervent-taussig-1.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat()
        })

    def test_health_check(self):
        """Test health endpoint"""
        try:
            response = requests.get(f"{self.api_url}/health", timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            if success:
                data = response.json()
                details += f", Response: {data}"
            self.log_test("Health Check", success, details)
            return success
        except Exception as e:
            self.log_test("Health Check", False, f"Error: {str(e)}")
            return False

    def test_crypto_markets(self):
        """Test crypto markets endpoint"""
        try:
            response = requests.get(f"{self.api_url}/crypto/markets?limit=10", timeout=15)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            
            if success:
                data = response.json()
                if isinstance(data, list) and len(data) > 0:
                    first_crypto = data[0]
                    required_fields = ['id', 'symbol', 'name', 'current_price', 'market_cap']
                    missing_fields = [field for field in required_fields if field not in first_crypto]
                    if missing_fields:
                        success = False
                        details += f", Missing fields: {missing_fields}"
                    else:
                        details += f", Got {len(data)} cryptos, First: {first_crypto['name']} (${first_crypto['current_price']})"
                else:
                    success = False
                    details += ", Empty or invalid response"
            
            self.log_test("Crypto Markets API", success, details)
            return success, response.json() if success else None
        except Exception as e:
            self.log_test("Crypto Markets API", False, f"Error: {str(e)}")
            return False, None

    def test_stock_markets(self):
        """Test stock markets endpoint (mocked data)"""
        try:
            response = requests.get(f"{self.api_url}/stocks/markets", timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            
            if success:
                data = response.json()
                if isinstance(data, list) and len(data) > 0:
                    first_stock = data[0]
                    required_fields = ['id', 'symbol', 'name', 'current_price', 'market_cap']
                    missing_fields = [field for field in required_fields if field not in first_stock]
                    if missing_fields:
                        success = False
                        details += f", Missing fields: {missing_fields}"
                    else:
                        details += f", Got {len(data)} stocks, First: {first_stock['name']} (${first_stock['current_price']})"
                else:
                    success = False
                    details += ", Empty or invalid response"
            
            self.log_test("Stock Markets API (Mocked)", success, details)
            return success, response.json() if success else None
        except Exception as e:
            self.log_test("Stock Markets API (Mocked)", False, f"Error: {str(e)}")
            return False, None

    def test_crypto_detail(self, crypto_id="bitcoin"):
        """Test crypto detail endpoint"""
        try:
            response = requests.get(f"{self.api_url}/crypto/{crypto_id}", timeout=15)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            
            if success:
                data = response.json()
                required_fields = ['id', 'name', 'symbol']
                missing_fields = [field for field in required_fields if field not in data]
                if missing_fields:
                    success = False
                    details += f", Missing fields: {missing_fields}"
                else:
                    details += f", Got details for {data['name']}"
            
            self.log_test(f"Crypto Detail API ({crypto_id})", success, details)
            return success
        except Exception as e:
            self.log_test(f"Crypto Detail API ({crypto_id})", False, f"Error: {str(e)}")
            return False

    def test_crypto_chart(self, crypto_id="bitcoin", days="7"):
        """Test crypto chart endpoint"""
        try:
            response = requests.get(f"{self.api_url}/crypto/{crypto_id}/chart?days={days}", timeout=15)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            
            if success:
                data = response.json()
                if 'prices' in data and isinstance(data['prices'], list):
                    details += f", Got {len(data['prices'])} price points"
                else:
                    success = False
                    details += ", Invalid chart data format"
            
            self.log_test(f"Crypto Chart API ({crypto_id}, {days}d)", success, details)
            return success
        except Exception as e:
            self.log_test(f"Crypto Chart API ({crypto_id}, {days}d)", False, f"Error: {str(e)}")
            return False

    def test_stock_chart(self, stock_id="AAPL", days="7"):
        """Test stock chart endpoint (mocked)"""
        try:
            response = requests.get(f"{self.api_url}/stocks/{stock_id}/chart?days={days}", timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            
            if success:
                data = response.json()
                if 'prices' in data and isinstance(data['prices'], list):
                    details += f", Got {len(data['prices'])} price points"
                else:
                    success = False
                    details += ", Invalid chart data format"
            
            self.log_test(f"Stock Chart API (Mocked) ({stock_id}, {days}d)", success, details)
            return success
        except Exception as e:
            self.log_test(f"Stock Chart API (Mocked) ({stock_id}, {days}d)", False, f"Error: {str(e)}")
            return False

    def test_favorites_crud(self):
        """Test favorites CRUD operations"""
        # Test GET favorites (should be empty initially)
        try:
            response = requests.get(f"{self.api_url}/favorites", timeout=10)
            success = response.status_code == 200
            details = f"GET Status: {response.status_code}"
            
            if success:
                favorites = response.json()
                details += f", Initial favorites count: {len(favorites)}"
            
            self.log_test("Get Favorites", success, details)
            
            if not success:
                return False
            
            # Test POST favorite
            test_favorite = {
                "asset_id": "bitcoin",
                "asset_type": "crypto",
                "symbol": "BTC",
                "name": "Bitcoin"
            }
            
            response = requests.post(f"{self.api_url}/favorites", json=test_favorite, timeout=10)
            success = response.status_code == 200
            details = f"POST Status: {response.status_code}"
            
            if success:
                created_fav = response.json()
                details += f", Created favorite: {created_fav['name']}"
            
            self.log_test("Add Favorite", success, details)
            
            if not success:
                return False
            
            # Test GET favorites again (should have 1 item)
            response = requests.get(f"{self.api_url}/favorites", timeout=10)
            success = response.status_code == 200 and len(response.json()) > 0
            details = f"GET Status: {response.status_code}, Count: {len(response.json()) if response.status_code == 200 else 0}"
            
            self.log_test("Get Favorites After Add", success, details)
            
            # Test DELETE favorite
            response = requests.delete(f"{self.api_url}/favorites/bitcoin", timeout=10)
            success = response.status_code == 200
            details = f"DELETE Status: {response.status_code}"
            
            self.log_test("Delete Favorite", success, details)
            
            # Test GET favorites final (should be empty again)
            response = requests.get(f"{self.api_url}/favorites", timeout=10)
            success = response.status_code == 200 and len(response.json()) == 0
            details = f"GET Status: {response.status_code}, Final count: {len(response.json()) if response.status_code == 200 else 0}"
            
            self.log_test("Get Favorites After Delete", success, details)
            
            return True
            
        except Exception as e:
            self.log_test("Favorites CRUD", False, f"Error: {str(e)}")
            return False

    def test_crypto_search(self):
        """Test crypto search endpoint"""
        try:
            response = requests.get(f"{self.api_url}/crypto/search?query=bitcoin", timeout=15)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            
            if success:
                data = response.json()
                if 'coins' in data and isinstance(data['coins'], list):
                    details += f", Found {len(data['coins'])} results"
                else:
                    success = False
                    details += ", Invalid search response format"
            
            self.log_test("Crypto Search API", success, details)
            return success
        except Exception as e:
            self.log_test("Crypto Search API", False, f"Error: {str(e)}")
            return False

    def run_all_tests(self):
        """Run all backend tests"""
        print("🚀 Starting Backend API Tests for Crypto/Stock Tracker")
        print("=" * 60)
        
        # Basic connectivity
        if not self.test_health_check():
            print("❌ Health check failed - stopping tests")
            return False
        
        # Market data endpoints
        crypto_success, crypto_data = self.test_crypto_markets()
        stock_success, stock_data = self.test_stock_markets()
        
        # Detail endpoints (if market data works)
        if crypto_success and crypto_data:
            first_crypto_id = crypto_data[0]['id']
            self.test_crypto_detail(first_crypto_id)
            self.test_crypto_chart(first_crypto_id)
        
        if stock_success and stock_data:
            first_stock_id = stock_data[0]['id']
            self.test_stock_chart(first_stock_id)
        
        # Search functionality
        self.test_crypto_search()
        
        # Favorites CRUD
        self.test_favorites_crud()
        
        # Summary
        print("\n" + "=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All backend tests passed!")
            return True
        else:
            print(f"⚠️  {self.tests_run - self.tests_passed} tests failed")
            return False

def main():
    tester = CryptoStockTrackerTester()
    success = tester.run_all_tests()
    
    # Save detailed results
    with open('/app/backend_test_results.json', 'w') as f:
        json.dump({
            'summary': {
                'total_tests': tester.tests_run,
                'passed_tests': tester.tests_passed,
                'success_rate': f"{(tester.tests_passed/tester.tests_run*100):.1f}%" if tester.tests_run > 0 else "0%",
                'timestamp': datetime.now().isoformat()
            },
            'detailed_results': tester.test_results
        }, f, indent=2)
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())