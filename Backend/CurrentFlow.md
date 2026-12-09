## 1. User Roles in KaamSetu

![alt text](image.png)


             KAAMSETU
                 |
       +---------+---------+
       |         |         |
     ADMIN   EXECUTIVE  CUSTOMER
       |         |         |
       |         |      Signup/Login
       |         |
       |      Manage Labour
       |      Manage Booking
       |      Attendance
       |      Payments
       |
   Manage Platform
   Create Executives
   Monitor Operations

          LABOUR
             |
     No Separate Login
     Executive Managed

#######################################################################

## How the Register API Works (Step-by-Step)

### 2. The Request (Client → Server)
**Endpoint:** `POST /api/auth/signup`

The client sends a JSON body like:
```json
{
  "name": "Rahul Kumar",
  "email": "rahul@gmail.com",
  "password": "Rahul@123",
  "phone": "9876543210"
}
```

**Route** (`Backend/src/routes/auth.routes.js`, line 50):
The route maps this endpoint to `AuthController.signup`.

### 2. The Controller (`Backend/src/controllers/AuthController.js`)
- Extracts `name`, `email`, `password`, `phone` from `req.body`.
- **Validates** that `name`, `email`, and `password` are present (returns `400` if missing).
- Calls `AuthService.signup({ name, email, password, phone })`.
- On success, returns `201` with:
  ```json
  {
    "success": true,
    "message": "Registration successful",
    "data": { "id": ..., "name": ..., "email": ..., "phone": ..., "role": "CUSTOMER" }
  }
  ```
- On error:
  - If email already exists → `409 Conflict` ("Email already registered")
  - Any other error → `500 Internal Server Error`

### 3. The Service (`Backend/src/services/AuthService.js`)
This is where the core business logic lives:

1. **Get User repository** from TypeORM (`AppDataSource.getRepository('User')`).
2. **Check for existing user** by email. If found, throw `'Email already registered'`.
3. **Hash the password** using `bcrypt.hash(password, 12)` (never stores plain-text passwords).
4. **Create the user** with all provided fields **plus** `role: 'CUSTOMER'`.
5. **Save** to the MySQL database.
6. **Return** the saved user data (excluding the hashed password), including the role.

### 4. The Database Entity (`Backend/src/entities/User.js`)
The `users` table has a `role` column defined as an enum:
```js
role: {
    type: 'enum',
    enum: ['ADMIN', 'EXECUTIVE', 'CUSTOMER'],
    nullable: false
}
```
So the database only allows these three roles.

---

## How You Are Getting the Role

**The role is hardcoded — it is NOT sent by the client.**

Look at `Backend/src/services/AuthService.js`, line 31:

```js
const user = userRepository.create({
    name,
    email,
    password: hashedPassword,
    phone,
    role: 'CUSTOMER'   // <-- Always hardcoded to CUSTOMER
});
```

### Key takeaways:

| Question | Answer |
|----------|--------|
| Does the client send a `role`? | **No.** The request body only has `name, email, password, phone`. |
| What role does every new user get? | **`CUSTOMER`** — always. |
| Can a user register as `ADMIN` or `EXECUTIVE` via this API? | **No.** Those roles are not assignable through self-registration. |
| Where is the role stored? | In the `users` table `role` column (enum: `ADMIN`, `EXECUTIVE`, `CUSTOMER`). |
| Where is the role returned? | In the signup response (`data.role`) and also embedded in the JWT token during login (`AuthService.login`, line 75). |

---

## Architecture Context (from your AGENTS.md)

Your project has four user roles: **Admin, Executive, Customer, Labour**.

- **Labour** does not require a separate login — executives manage labour profiles.
- **Executives** manage labour and operations.
- This register API is specifically for **customers** to self-register.

If you ever need to allow registration with a different role (e.g., an executive signing themselves up), you would need to modify `AuthService.signup` to accept and validate a `role` field, and likely add admin authorization checks. But currently, this API is customer-only by design.

---

## Summary of the Data Flow

```
Client (POST /api/auth/signup)
        │
        ▼
auth.routes.js  →  AuthController.signup
        │
        ▼
AuthService.signup()
        │
        ├─ Check email uniqueness
        ├─ Hash password (bcrypt)
        ├─ Create user with role = 'CUSTOMER'  ← ROLE ASSIGNED HERE
        ├─ Save to MySQL (users table)
        └─ Return user data (id, name, email, phone, role)
        │
        ▼
AuthController  →  Response 201 { success, message, data: { ..., role: 'CUSTOMER' } }
        │
        ▼
Client receives response
```
##############################################################################4

## why auth.middleware.js is needed and what this file is doing ?

1. JWT Authentication ki zaroorat kyun hai?
Maan lo Rahul ek customer hai. Usne KaamSetu par account create kiya aur login kiya.

Login ke baad server usko ek JWT token deta hai.

Example:
Customer Login
      |
      v
Email + Password Verification
      |
      v
JWT Token Generated
      |
      v
Token Customer ko milta hai

Ab jab Rahul booking create karna chahega, toh server ko verify karna hoga ki request genuinely logged-in customer ki hai.

Yahin JWT ka use hota hai.
2. JWT Authentication Middleware kya karta hai?
Middleware ek security guard ki tarah kaam karta hai.

Maan lo koi user ye API call karta hai:
POST /api/bookings

Server check karega:
1. Kya request ke saath JWT token hai?
2. Kya token valid hai?
3. Kya token expire toh nahi hua?
4. Token kis user ka hai?
Agar token valid hai, toh request controller tak jaayegi.

Agar invalid hai, toh request reject ho jayegi.
Without JWT Middleware
Customer
   |
   v
POST /api/bookings
   |
   v
Booking Controller
   |
   v
Booking Created

Problem: Koi bhi person booking API access kar sakta hai, even without login.
With JWT Middleware
Customer
   |
   v
POST /api/bookings
   |
   v
JWT Middleware
   |
   |---- Invalid Token ---> 401 Unauthorized
   |
   |---- Valid Token
             |
             v
      Booking Controller
             |
             v
       Booking Created

#################################################################################

## 1. Humare project mein RBAC kaise kaam kar raha hai?

RBAC ka full form hai Role-Based Access Control.

Humare system mein 3 login-based roles hain:

ADMIN	Admin-related operations
EXECUTIVE	Labour aur booking management
CUSTOMER	Apni bookings aur profile


LABOUR ka login nahi hai, isliye uske liye RBAC login flow nahi hai.

Humne RBAC ke liye ye file banayi hai:

backend/src/middlewares/role.middleware.js

Ismein humne authorize() function banaya hai.
const authorize = (...allowedRoles) => {
    return (req, res, next) => {

        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required'
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'You do not have permission to access this resource'
            });
        }

        next();
    };
};

module.exports = authorize;

Iska kaam hai check karna ki logged-in user ka role API access karne ke liye allowed hai ya nahi.
2. Humare project mein RBAC ka actual flow
Maan lo ADMIN kisi API ko access karna chahta hai.

Request:
POST /api/admin/executives

Frontend request ke saath JWT token bhejega:
Authorization: Bearer <JWT_TOKEN>

Ab request ka flow dekho:


        CLIENT
          |
          |
          v
   API REQUEST
          |
          v
  AUTH MIDDLEWARE
          |
          |
    JWT Verification
          |
          v
   Fetch User from DB
          |
          v
    Check isActive
          |
          v
    Create req.user
          |
          v
  ROLE MIDDLEWARE
          |
          |
    Check User Role
          |
          v
   Is role allowed?
       /       \
     YES        NO
      |          |
      v          v
    next()     403 Error
      |
      v
   CONTROLLER
      |
      v
    SERVICE
      |
      v
   DATABASE

Ab is flow ko samjho.
Step 1: Authentication Middleware
File:

src/middlewares/auth.middleware.js

Sabse pehle ye middleware execute hota hai.

JWT verify karta hai:
const decoded = jwt.verify(token, process.env.JWT_SECRET);

Uske baad database se user fetch karta hai:
const user = await userRepository.findOne({
    where: { id: decoded.id }
});

Finally:
req.user = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
};

Ab request ke paas logged-in user ki information available hai.
Step 2: Authorization Middleware
Ab role.middleware.js execute hota hai.

Example:
authorize('ADMIN')

Agar logged-in user ka role ADMIN hai, toh:
allowedRoles.includes(req.user.role)

Result:
true

Aur next() execute ho jayega.

Lekin agar user CUSTOMER hai:
['ADMIN'].includes('CUSTOMER')

Result:
false

Server 403 Forbidden return karega.
Step 3: Controller
Agar user authorized hai, tabhi Controller execute hoga.

Example:
AdminController.createExecutive

Step 4: Service
Controller Service ko call karega.
AdminService.createExecutive()

Service database mein Executive create karega.
3. Abhi tak humne kin APIs mein RBAC lagaya hai?
Ye sabse important part hai.

Humne abhi tak 2 actual API routes mein RBAC integrate kiya hai.
API	Method	RBAC Permission	Status
/api/auth/profile	GET	ADMIN, EXECUTIVE, CUSTOMER	Tested
/api/admin/executives	POST	ADMIN only	Tested


API 1: Profile API
File:

src/routes/auth.routes.js
router.get(
    '/profile',
    authenticate,
    authorize('ADMIN', 'EXECUTIVE', 'CUSTOMER'),
    AuthController.getProfile
);

Iska matlab:
- ADMIN apni profile dekh sakta hai.
- EXECUTIVE apni profile dekh sakta hai.
- CUSTOMER apni profile dekh sakta hai.
Tino roles allowed hain.
API 2: Create Executive API
File:

src/routes/admin.routes.js
router.post(
    '/executives',
    authenticate,
    authorize('ADMIN'),
    AdminController.createExecutive
);

Iska matlab:
- ADMIN Executive create kar sakta hai.
- EXECUTIVE nahi kar sakta.
- CUSTOMER nahi kar sakta.
Humne ADMIN-only testing ke liye ek temporary /admin-test route bhi banaya tha. Usmein ADMIN ko 200 aur EXECUTIVE/CUSTOMER ko 403 mila tha. Woh actual business API nahi thi, balki RBAC testing ke liye thi.
4. 401 aur 403 mein difference
Ye interview ke liye bhi important hai.
Scenario	Response
Token nahi bheja	401
Invalid JWT token	401
Expired JWT token	401
Valid token, lekin wrong role	403
Valid token aur correct role	Request proceeds


Example:

Scenario 1: CUSTOMER ne ADMIN-only API access ki, valid token ke saath.

Result:
403 Forbidden

Scenario 2: Kisi ne token hi nahi bheja.

Result:
401 Unauthorized

5. Humara current RBAC implementation
KaamSetu
   |
   |
   |--- auth.middleware.js
   |        |
   |        |--- JWT Verify
   |        |--- User Fetch
   |        |--- Account Status Check
   |        |--- req.user
   |
   |
   |--- role.middleware.js
            |
            |--- Allowed Roles Check
            |--- 401 / 403
            |--- next()

## 1. Admin account kaise create kiya?
Humne ye file create ki thi:
backend/
└── src/
    └── scripts/
        └── createAdmin.js

Is script ka purpose initial Admin account create karna tha.

Humne terminal se ise execute kiya:
node .\src\scripts\createAdmin.js

Script ka working process
Step 1: Database connection
await AppDataSource.initialize();

TypeORM ke through MySQL database connect kiya.

Step 2: User repository access
const userRepository = AppDataSource.getRepository('User');

Humne existing users table access ki.

Step 3: Existing Admin check
const existingAdmin = await userRepository.findOne({
    where: { role: 'ADMIN' }
});

Iska purpose tha check karna ki Admin pehle se exist karta hai ya nahi.

Agar Admin already exist karta hai, toh script duplicate Admin create nahi karti.

Step 4: Admin details

Humne initial details define ki thi:
const name = 'System Admin';
const email = 'admin@kaamsetu.com';
const password = 'ChangeThis@123';

Step 5: Password hashing
const hashedPassword = await bcrypt.hash(password, 12);

Yahan password ko bcrypt se hash kiya.

Step 6: Admin create
const admin = userRepository.create({
    name,
    email,
    password: hashedPassword,
    role: 'ADMIN',
    isActive: true
});

Yahan important baat hai:
role: 'ADMIN'

Admin ka role humne automatically set kiya. Public signup se koi ADMIN nahi ban sakta.

Step 7: Database mein save
await userRepository.save(admin);

Ab Admin account users table mein save ho gaya.
2. Admin ki security kaise maintain ki?
Humne kuch important security measures implement kiye hain.
Security	Implementation
Password hashing	bcryptjs
Hashing rounds	12
Authentication	JWT
Authorization	RBAC
Account status	isActive
Duplicate Admin check	Database lookup
Secret management	.env
Git security	.gitignore


Inhe detail mein samjho.
A. Password security
Database mein actual password store nahi hota.

Example:

Actual password:
ChangeThis@123

Database mein bcrypt hash store hota hai:
$2b$12$...

Isliye database access hone par bhi original password directly visible nahi hota.
B. JWT Authentication
Admin login karta hai:
POST /api/auth/login

Successful login ke baad JWT token generate hota hai.

Token mein user ID aur role hota hai.

Protected APIs access karte waqt token bhejna zaroori hai:
Authorization: Bearer <JWT_TOKEN>

C. RBAC Authorization
Humne role.middleware.js banaya.

Admin-only API mein:
authorize('ADMIN')

Iska matlab sirf ADMIN API access kar sakta hai.

Agar CUSTOMER ya EXECUTIVE request bhejta hai, toh:
403 Forbidden

D. Account Active/Inactive Check
Authentication middleware database se user fetch karta hai aur check karta hai:
if (!user.isActive) {
    return res.status(403).json({
        success: false,
        message: 'Your account is inactive'
    });
}

Agar Admin account inactive hai, toh woh protected APIs access nahi kar sakta.
E. Environment Variables
Humne .env mein JWT secret aur database credentials rakhe hain.

Example:
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=kaamsetu

JWT_SECRET=your_secret_key

Aur .gitignore mein add kiya:
.env
.env.*
!.env.example

Isse Git ke through .env upload hone se bachaya jaata hai, provided file pehle se Git mein tracked na ho.
3. Admin login ka complete flow
Ab samjho jab Admin login karta hai toh kya hota hai.
       ADMIN
         |
         v
    Login Request
         |
         v
    AuthController
         |
         v
     AuthService
         |
         v
   Find User in DB
         |
         v
   Compare Password
         |
         v
     bcrypt.compare()
         |
         v
    Generate JWT
         |
         v
     Return Token
         |
         v
  Access Protected API
         |
         v
  Authentication Middleware
         |
         v
  Authorization Middleware
         |
         v
     ADMIN Access

Is tarah Admin authenticated aur authorized requests kar sakta hai.            