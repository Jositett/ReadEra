# ReadEra Test Execution Guide

## 🎯 **IMMEDIATE TESTING PLAN**

This guide provides step-by-step instructions for executing comprehensive tests on ReadEra's API and frontend integration.

---

## 📋 **PRE-TESTING CHECKLIST**

### **Environment Setup** ✅
```bash
# 1. Verify servers are running
curl http://localhost:4000/health  # Backend health check
curl http://localhost:3000         # Frontend accessibility

# 2. Check database connection
npm run db:status

# 3. Verify environment variables
cat .env | grep -E "(DATABASE_URL|JWT_SECRET|PORT)"
```

### **Dependencies Check** ✅
```bash
# Backend dependencies
npm list --depth=0

# Frontend dependencies  
cd frontend && npm list --depth=0
```

---

## 🔧 **PHASE 1: API TESTING** ✅ (100% Complete)

### **Current Status: All Tests Passing**
```bash
# Run complete API test suite
npm test

# Expected Output:
# Test Suites: 7 passed, 7 total
# Tests:       43 passed, 43 total
# Snapshots:   0 total
# Time:        XX.XXXs
```

### **Individual Test Suite Verification**
```bash
# Authentication tests (5/5 passing)
npm test -- tests/auth.test.ts

# User management tests (9/9 passing)  
npm test -- tests/users.test.ts

# Content management tests (6/6 passing)
npm test -- tests/content.test.ts

# Highlights system tests (8/8 passing)
npm test -- tests/highlights.test.ts

# Reading progress tests (6/6 passing)
npm test -- tests/progress.test.ts

# File upload tests (7/7 passing)
npm test -- tests/upload.test.ts

# Authorization tests (2/2 passing)
npm test -- tests/auth_protection.test.ts
```

---

## 🎨 **PHASE 2: FRONTEND INTEGRATION TESTING**

### **Setup Frontend Testing Environment**
```bash
# Install testing dependencies
cd frontend
npm install --save-dev @testing-library/react @testing-library/jest-dom
npm install --save-dev @testing-library/user-event jest-environment-jsdom
```

### **Create Test Configuration**
```bash
# Create jest.config.js in frontend directory
cat > jest.config.js << 'EOF'
const nextJest = require('next/jest')

const createJestConfig = nextJest({
  dir: './',
})

const customJestConfig = {
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testEnvironment: 'jest-environment-jsdom',
  testMatch: ['<rootDir>/tests/**/*.test.{js,jsx,ts,tsx}'],
}

module.exports = createJestConfig(customJestConfig)
EOF

# Create jest.setup.js
cat > jest.setup.js << 'EOF'
import '@testing-library/jest-dom'
EOF
```

### **Authentication Flow Tests**
```bash
# Create authentication integration test
mkdir -p tests/integration
cat > tests/integration/auth.test.tsx << 'EOF'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { AuthProvider } from '@/contexts/AuthContext'
import LoginPage from '@/app/login/page'

describe('Authentication Integration', () => {
  test('login flow with backend', async () => {
    render(
      <AuthProvider>
        <LoginPage />
      </AuthProvider>
    )

    // Fill login form
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'admin@test.com' }
    })
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'AdminPassword123!' }
    })

    // Submit form
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }))

    // Verify successful login
    await waitFor(() => {
      expect(window.location.pathname).toBe('/dashboard')
    })
  })
})
EOF
```

### **Content Management Tests**
```bash
# Create content management test
cat > tests/integration/content.test.tsx << 'EOF'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { AuthProvider } from '@/contexts/AuthContext'
import AdminUploadPage from '@/app/admin/upload/page'

describe('Content Management Integration', () => {
  test('admin upload interface', async () => {
    // Mock authenticated admin user
    const mockUser = {
      id: '1',
      email: 'admin@test.com',
      role: 'ADMIN',
      canUpload: true
    }

    render(
      <AuthProvider value={{ user: mockUser, isAuthenticated: true }}>
        <AdminUploadPage />
      </AuthProvider>
    )

    // Verify admin upload options are visible
    expect(screen.getByText(/upload book/i)).toBeInTheDocument()
    expect(screen.getByText(/create article/i)).toBeInTheDocument()
    expect(screen.getByText(/create newsletter/i)).toBeInTheDocument()
  })
})
EOF
```

### **Run Frontend Tests**
```bash
# Execute frontend test suite
cd frontend
npm test
```

---

## 🔄 **PHASE 3: END-TO-END TESTING**

### **Install Playwright**
```bash
# Install Playwright for E2E testing
npm install --save-dev @playwright/test
npx playwright install
```

### **Create E2E Test Configuration**
```bash
# Create playwright.config.ts
cat > playwright.config.ts << 'EOF'
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'npm run dev',
      port: 4000,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'cd frontend && npm run dev',
      port: 3000,
      reuseExistingServer: !process.env.CI,
    },
  ],
})
EOF
```

### **Create User Journey Tests**
```bash
# Create E2E test directory
mkdir -p tests/e2e

# Complete user registration journey
cat > tests/e2e/user-registration.spec.ts << 'EOF'
import { test, expect } from '@playwright/test'

test('complete user registration and login flow', async ({ page }) => {
  // Navigate to registration page
  await page.goto('/register')
  
  // Fill registration form
  await page.fill('[name="email"]', 'newuser@test.com')
  await page.fill('[name="username"]', 'newuser')
  await page.fill('[name="password"]', 'NewUserPassword123!')
  await page.fill('[name="confirmPassword"]', 'NewUserPassword123!')
  
  // Submit registration
  await page.click('button[type="submit"]')
  
  // Verify redirect to login
  await expect(page).toHaveURL('/login')
  
  // Login with new credentials
  await page.fill('[name="email"]', 'newuser@test.com')
  await page.fill('[name="password"]', 'NewUserPassword123!')
  await page.click('button[type="submit"]')
  
  // Verify successful login
  await expect(page).toHaveURL('/dashboard')
  await expect(page.locator('text=Welcome')).toBeVisible()
})
EOF

# Admin content management workflow
cat > tests/e2e/admin-workflow.spec.ts << 'EOF'
import { test, expect } from '@playwright/test'

test('admin content management workflow', async ({ page }) => {
  // Login as admin
  await page.goto('/login')
  await page.fill('[name="email"]', 'admin@test.com')
  await page.fill('[name="password"]', 'AdminPassword123!')
  await page.click('button[type="submit"]')
  
  // Navigate to admin upload
  await page.click('text=Admin')
  await page.click('text=Upload Content')
  
  // Verify admin upload interface
  await expect(page.locator('text=Upload Book')).toBeVisible()
  await expect(page.locator('text=Create Article')).toBeVisible()
  
  // Test article creation
  await page.click('text=Create Article')
  await page.fill('[name="title"]', 'Test Article')
  await page.fill('[name="description"]', 'Test article description')
  
  // Use rich text editor
  await page.click('.ProseMirror')
  await page.type('.ProseMirror', 'This is test article content.')
  
  // Save article
  await page.click('button:has-text("Save")')
  
  // Verify success
  await expect(page.locator('text=Article saved successfully')).toBeVisible()
})
EOF
```

### **Run E2E Tests**
```bash
# Execute E2E test suite
npx playwright test

# Run with UI mode for debugging
npx playwright test --ui

# Generate test report
npx playwright show-report
```

---

## 📊 **PHASE 4: PERFORMANCE TESTING**

### **API Load Testing**
```bash
# Install Artillery for load testing
npm install -g artillery

# Create load test configuration
mkdir -p tests/load
cat > tests/load/api-load-test.yml << 'EOF'
config:
  target: 'http://localhost:4000'
  phases:
    - duration: 60
      arrivalRate: 10
      name: "Warm up"
    - duration: 120
      arrivalRate: 50
      name: "Sustained load"
    - duration: 60
      arrivalRate: 100
      name: "Peak load"

scenarios:
  - name: "Authentication and content access"
    weight: 70
    requests:
      - post:
          url: "/api/auth/login"
          json:
            email: "admin@test.com"
            password: "AdminPassword123!"
          capture:
            - json: "$.token"
              as: "token"
      - get:
          url: "/api/content"
          headers:
            Authorization: "Bearer {{ token }}"
  
  - name: "Content creation"
    weight: 30
    requests:
      - post:
          url: "/api/auth/login"
          json:
            email: "admin@test.com"
            password: "AdminPassword123!"
          capture:
            - json: "$.token"
              as: "token"
      - post:
          url: "/api/content"
          headers:
            Authorization: "Bearer {{ token }}"
          json:
            title: "Load Test Article {{ $randomString() }}"
            content: "This is a load test article content."
            contentType: "ARTICLE"
EOF

# Run load tests
artillery run tests/load/api-load-test.yml
```

### **Frontend Performance Testing**
```bash
# Install Lighthouse CI
npm install -g @lhci/cli

# Create Lighthouse configuration
cat > lighthouserc.js << 'EOF'
module.exports = {
  ci: {
    collect: {
      url: [
        'http://localhost:3000',
        'http://localhost:3000/login',
        'http://localhost:3000/dashboard',
        'http://localhost:3000/library'
      ],
      numberOfRuns: 3,
    },
    assert: {
      assertions: {
        'categories:performance': ['warn', {minScore: 0.8}],
        'categories:accessibility': ['error', {minScore: 0.9}],
        'categories:best-practices': ['error', {minScore: 0.9}],
        'categories:seo': ['warn', {minScore: 0.8}],
      },
    },
  },
}
EOF

# Run Lighthouse tests
lhci autorun
```

---

## 🔒 **PHASE 5: SECURITY TESTING**

### **Authentication Security Tests**
```bash
# Create security test script
cat > tests/security/auth-security.sh << 'EOF'
#!/bin/bash

echo "=== Authentication Security Tests ==="

# Test 1: Invalid JWT token
echo "Testing invalid JWT token..."
curl -s -o /dev/null -w "%{http_code}" \
  -H "Authorization: Bearer invalid.jwt.token" \
  http://localhost:4000/api/users/profile

# Test 2: Expired token (simulate)
echo "Testing token expiration..."
curl -s -o /dev/null -w "%{http_code}" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c" \
  http://localhost:4000/api/users/profile

# Test 3: SQL injection attempt
echo "Testing SQL injection protection..."
curl -s -o /dev/null -w "%{http_code}" \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@test.com'\'' OR 1=1--","password":"anything"}' \
  http://localhost:4000/api/auth/login

# Test 4: XSS attempt
echo "Testing XSS protection..."
curl -s -o /dev/null -w "%{http_code}" \
  -X POST \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"title":"<script>alert(\"XSS\")</script>","content":"test"}' \
  http://localhost:4000/api/content

echo "Security tests completed."
EOF

chmod +x tests/security/auth-security.sh
./tests/security/auth-security.sh
```

### **Rate Limiting Tests**
```bash
# Test rate limiting
cat > tests/security/rate-limit-test.sh << 'EOF'
#!/bin/bash

echo "=== Rate Limiting Tests ==="

# Rapid login attempts
for i in {1..20}; do
  curl -s -o /dev/null -w "%{http_code} " \
    -X POST \
    -H "Content-Type: application/json" \
    -d '{"email":"test@test.com","password":"wrong"}' \
    http://localhost:4000/api/auth/login &
done
wait

echo -e "\nRate limiting test completed."
EOF

chmod +x tests/security/rate-limit-test.sh
./tests/security/rate-limit-test.sh
```

---

## 📈 **TEST EXECUTION SCHEDULE**

### **Immediate (Next 2 Hours)**
```bash
# 1. Verify API tests (5 minutes)
npm test

# 2. Setup frontend testing (15 minutes)
cd frontend
npm install --save-dev @testing-library/react @testing-library/jest-dom @testing-library/user-event jest-environment-jsdom

# 3. Create and run integration tests (30 minutes)
# Follow frontend testing steps above

# 4. Basic E2E setup (30 minutes)
npm install --save-dev @playwright/test
npx playwright install

# 5. Security testing (30 minutes)
# Run security test scripts above
```

### **Extended Testing (Next 4 Hours)**
```bash
# 1. Complete E2E test suite (2 hours)
# Create comprehensive user journey tests

# 2. Performance testing (1 hour)
npm install -g artillery @lhci/cli
# Run load and performance tests

# 3. Security audit (1 hour)
# Comprehensive security testing and vulnerability assessment
```

---

## ✅ **SUCCESS CRITERIA**

### **API Testing** ✅
- [x] All 43 tests passing (100% success rate)
- [x] Authentication and authorization working
- [x] CRUD operations functional
- [x] Error handling proper
- [x] Security measures active

### **Frontend Testing** 🔄
- [ ] Component tests passing
- [ ] Integration tests successful
- [ ] User workflows functional
- [ ] Error boundaries working
- [ ] Performance acceptable

### **E2E Testing** 🔄
- [ ] User registration flow
- [ ] Admin content management
- [ ] Reading experience
- [ ] Cross-browser compatibility
- [ ] Mobile responsiveness

### **Performance Testing** 🔄
- [ ] API response times < 200ms
- [ ] Frontend Core Web Vitals passing
- [ ] Load testing successful
- [ ] Memory usage acceptable
- [ ] Database performance optimal

### **Security Testing** 🔄
- [ ] Authentication secure
- [ ] Authorization enforced
- [ ] Input validation working
- [ ] Rate limiting active
- [ ] No vulnerabilities found

---

## 🎯 **IMMEDIATE NEXT STEPS**

1. **Execute API Verification** (5 minutes)
   ```bash
   npm test
   ```

2. **Setup Frontend Testing** (15 minutes)
   ```bash
   cd frontend && npm install --save-dev @testing-library/react @testing-library/jest-dom @testing-library/user-event jest-environment-jsdom
   ```

3. **Create Integration Tests** (30 minutes)
   - Authentication flow tests
   - Content management tests
   - Admin panel tests

4. **Run Security Tests** (30 minutes)
   - Authentication security
   - Input validation
   - Rate limiting verification

5. **Performance Baseline** (30 minutes)
   - API load testing
   - Frontend performance audit
   - Database query optimization

**GOAL**: Complete comprehensive testing within 2-4 hours to ensure production readiness.

**SUCCESS METRIC**: 100% test coverage with all critical user workflows validated and performance targets met.