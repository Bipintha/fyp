import requests
import sys
from datetime import datetime
import json

class NepalVotingSystemTester:
    def __init__(self, base_url="https://nepal-ballot-pro.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.admin_token = None
        self.test_user_id = None
        self.test_election_id = None
        self.test_candidate_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers)
            elif method == 'PATCH':
                response = requests.patch(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json()
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"Response: {response.text}")
                self.failed_tests.append({
                    'name': name,
                    'expected': expected_status,
                    'actual': response.status_code,
                    'response': response.text
                })
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.failed_tests.append({
                'name': name,
                'error': str(e)
            })
            return False, {}

    def test_basic_endpoints(self):
        """Test basic API endpoints"""
        print("=== Testing Basic Endpoints ===")
        
        # Test root endpoint
        self.run_test("Root API", "GET", "", 200)
        
        # Test Nepal provinces
        success, provinces = self.run_test("Get Provinces", "GET", "nepal/provinces", 200)
        if success and provinces:
            print(f"Found {len(provinces)} provinces")
            
            # Test districts for first province
            if provinces:
                province_id = provinces[0]['id']
                success, districts = self.run_test(
                    f"Get Districts for Province {province_id}", 
                    "GET", 
                    f"nepal/districts/{province_id}", 
                    200
                )
                if success and districts:
                    print(f"Found {len(districts)} districts in province {province_id}")

    def test_user_registration_and_login(self):
        """Test user registration and authentication"""
        print("\n=== Testing User Registration & Authentication ===")
        
        # Test user registration
        timestamp = datetime.now().strftime('%H%M%S')
        test_user_data = {
            "full_name": f"Test User {timestamp}",
            "email": f"test{timestamp}@example.com",
            "password": "TestPass123!",
            "citizenship_number": f"12-34-56-{timestamp}",
            "province_id": 3,
            "district": "Kathmandu",
            "date_of_birth": "1990-01-01"
        }
        
        success, response = self.run_test(
            "User Registration", 
            "POST", 
            "auth/register", 
            200, 
            test_user_data
        )
        
        if success and response:
            self.token = response.get('access_token')
            self.test_user_id = response.get('user', {}).get('id')
            print(f"User registered with ID: {self.test_user_id}")
            
            # Test login with same credentials
            login_data = {
                "email": test_user_data["email"],
                "password": test_user_data["password"]
            }
            
            success, login_response = self.run_test(
                "User Login", 
                "POST", 
                "auth/login", 
                200, 
                login_data
            )
            
            if success and login_response:
                print("Login successful")
                
                # Test get current user
                headers = {'Authorization': f'Bearer {self.token}'}
                self.run_test(
                    "Get Current User", 
                    "GET", 
                    "auth/me", 
                    200, 
                    headers=headers
                )

    def create_admin_and_test_data(self):
        """Create admin user and test elections/candidates"""
        print("\n=== Creating Admin User and Test Data ===")
        
        # First, we need to create a regular user and then make them admin via direct DB access
        # Since we can't make admin via API, we'll create test elections manually
        
        # Create admin user
        timestamp = datetime.now().strftime('%H%M%S')
        admin_data = {
            "full_name": f"Admin User {timestamp}",
            "email": f"admin{timestamp}@example.com", 
            "password": "AdminPass123!",
            "citizenship_number": f"99-99-99-{timestamp}",
            "province_id": 3,
            "district": "Kathmandu",
            "date_of_birth": "1985-01-01"
        }
        
        success, response = self.run_test(
            "Admin User Registration", 
            "POST", 
            "auth/register", 
            200, 
            admin_data
        )
        
        if success and response:
            admin_user_id = response.get('user', {}).get('id')
            admin_token = response.get('access_token')
            print(f"Admin user created with ID: {admin_user_id}")
            
            # Try to make user admin (this will likely fail without direct DB access)
            headers = {'Authorization': f'Bearer {admin_token}'}
            self.run_test(
                "Make User Admin", 
                "PATCH", 
                f"admin/users/{admin_user_id}/make-admin", 
                403,  # Expected to fail
                headers=headers
            )
            
            return admin_token, admin_user_id
        
        return None, None

    def test_election_management(self):
        """Test election CRUD operations (requires admin)"""
        print("\n=== Testing Election Management ===")
        
        if not self.token:
            print("❌ No token available, skipping election tests")
            return
            
        headers = {'Authorization': f'Bearer {self.token}'}
        
        # Test get elections (should work for all users)
        success, elections = self.run_test(
            "Get Elections", 
            "GET", 
            "elections", 
            200,
            headers=headers
        )
        
        if success:
            print(f"Found {len(elections)} elections")
            if elections:
                self.test_election_id = elections[0]['id']
                print(f"Using election ID: {self.test_election_id}")
        
        # Test create election (will fail if not admin)
        election_data = {
            "title": f"Test Election {datetime.now().strftime('%H%M%S')}",
            "description": "Test election for API testing",
            "election_type": "national",
            "start_date": "2024-12-01",
            "end_date": "2024-12-31"
        }
        
        success, response = self.run_test(
            "Create Election (Non-Admin)", 
            "POST", 
            "elections", 
            403,  # Expected to fail for non-admin
            election_data,
            headers
        )

    def test_voting_flow(self):
        """Test the voting process"""
        print("\n=== Testing Voting Flow ===")
        
        if not self.token or not self.test_election_id:
            print("❌ Missing token or election ID, skipping voting tests")
            return
            
        headers = {'Authorization': f'Bearer {self.token}'}
        
        # Test get candidates for election
        success, candidates = self.run_test(
            "Get Candidates", 
            "GET", 
            f"candidates?election_id={self.test_election_id}", 
            200,
            headers=headers
        )
        
        if success and candidates:
            print(f"Found {len(candidates)} candidates")
            self.test_candidate_id = candidates[0]['id']
            
            # Test check if already voted
            self.run_test(
                "Check Vote Status", 
                "GET", 
                f"votes/check/{self.test_election_id}", 
                200,
                headers=headers
            )
            
            # Test cast vote (may fail if election not active or user not verified)
            vote_data = {
                "election_id": self.test_election_id,
                "candidate_id": self.test_candidate_id
            }
            
            self.run_test(
                "Cast Vote", 
                "POST", 
                "votes", 
                400,  # Expected to fail if election not active or user not verified
                vote_data,
                headers
            )

    def test_results_and_verification(self):
        """Test results and vote verification"""
        print("\n=== Testing Results & Verification ===")
        
        if not self.test_election_id:
            print("❌ No election ID available, skipping results tests")
            return
        
        # Test get election results (public endpoint)
        self.run_test(
            "Get Election Results", 
            "GET", 
            f"results/{self.test_election_id}", 
            200
        )
        
        # Test vote verification with dummy hash
        self.run_test(
            "Verify Vote Hash", 
            "GET", 
            "votes/verify/DUMMY123", 
            404  # Expected to fail with dummy hash
        )

    def test_admin_endpoints(self):
        """Test admin-only endpoints"""
        print("\n=== Testing Admin Endpoints ===")
        
        if not self.token:
            print("❌ No token available, skipping admin tests")
            return
            
        headers = {'Authorization': f'Bearer {self.token}'}
        
        # These should fail for non-admin users
        self.run_test(
            "Get Admin Stats (Non-Admin)", 
            "GET", 
            "admin/stats", 
            403,
            headers=headers
        )
        
        self.run_test(
            "Get All Users (Non-Admin)", 
            "GET", 
            "admin/users", 
            403,
            headers=headers
        )

    def run_all_tests(self):
        """Run all test suites"""
        print("🚀 Starting Nepal Online Voting System API Tests")
        print(f"Base URL: {self.base_url}")
        
        try:
            self.test_basic_endpoints()
            self.test_user_registration_and_login()
            self.create_admin_and_test_data()
            self.test_election_management()
            self.test_voting_flow()
            self.test_results_and_verification()
            self.test_admin_endpoints()
            
        except Exception as e:
            print(f"\n❌ Test suite failed with error: {str(e)}")
        
        # Print summary
        print(f"\n📊 Test Summary:")
        print(f"Tests run: {self.tests_run}")
        print(f"Tests passed: {self.tests_passed}")
        print(f"Tests failed: {self.tests_run - self.tests_passed}")
        print(f"Success rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        if self.failed_tests:
            print(f"\n❌ Failed Tests:")
            for test in self.failed_tests:
                error_msg = test.get('error', f"Expected {test.get('expected')}, got {test.get('actual')}")
                print(f"  - {test['name']}: {error_msg}")
        
        return self.tests_passed == self.tests_run

def main():
    tester = NepalVotingSystemTester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())