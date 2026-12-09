KAAMSETU – Project Development Explanation


1. Project Introduction
KaamSetu is a Labour Management and Booking System designed to connect customers with workers through an organized management platform.

The main objective is to simplify the process of finding, booking, assigning, and managing labourers.

The system has four types of users:
User	Responsibility
Admin	Manages the overall platform, executives, and labour categories.
Executive	Onboards labourers, manages bookings, and handles labour assignments.
Customer	Registers, logs in, and books labourers according to their requirements.
Labour	Performs assigned work. Does not require a separate login account.


How the system works
1. A customer registers on the platform.
2. The customer logs in and requests labour according to their requirements.
3. An Executive manages labourers and their onboarding.
4. The Executive connects suitable labourers with customer bookings.
5. Attendance and payment information are managed through the system.
6. The Admin supervises the overall platform.
2. Technology Stack
We selected the following technologies for development.
Technology	Purpose
Node.js	JavaScript runtime for backend development.
Express.js	Building REST APIs and handling HTTP requests.
MySQL	Relational database for storing application data.
TypeORM	ORM used to interact with MySQL.
JavaScript	Primary backend programming language.
JWT	User authentication and token-based security.
bcryptjs	Password hashing.
dotenv	Managing environment variables.
Swagger	API documentation and testing.
React.js	Frontend development (planned/in progress).


We are using CommonJS JavaScript rather than TypeScript.

Our backend follows a layered architecture consisting of:
- Routes
- Controllers
- Services
- Entities
- Middleware
- Configuration
3. Database Architecture
We decided to use a single users table for Admin, Executive, and Customer.

Labourers have a separate table because they do not require login credentials.
Why did we choose this architecture?
Admin, Executive, and Customer share common information:
- Name
- Email
- Password
- Phone number
- Account status
- Creation date
Instead of maintaining three different authentication tables, we use one common table and distinguish users through the role column.
Database Tables
We have implemented eight main database entities.

1. Users

Stores Admin, Executive, and Customer information.

Important fields:
- ID
- Name
- Email
- Password
- Phone
- Role
- IsActive
- CreatedAt
- UpdatedAt
The role field identifies whether a user is ADMIN, EXECUTIVE, or CUSTOMER.

2. Labour Categories

Stores different labour categories, such as:
- Electrician
- Plumber
- Carpenter
- Painter
- Mason
3. Labours

Stores labourer information.

Important fields:
- Name
- Phone
- Address
- Daily Wage
- Availability
- Category ID
- Executive ID
The Executive ID identifies which Executive onboarded the labourer.

4. Bookings

Stores customer booking information.

It includes:
- Booking date
- Site address
- Description
- Booking status
- Customer ID
- Assigned Executive ID
5. Booking Requirements

Stores the labour requirements associated with a booking.

For example, a customer might request:
- Two electricians
- Three helpers
- One plumber
6. Booking Labours

Stores the labourers assigned to a particular booking.

It maintains the relationship between bookings and labourers.

It also stores:
- Agreed daily wage
- Assignment status
- Assignment date
7. Attendances

Stores attendance information for assigned labourers.

It includes:
- Attendance date
- Present/Absent/Half Day status
- Check-in
- Check-out
- Remarks
8. Payments

Stores payment information.

It supports two payment types:
- CUSTOMER_PAYMENT
- LABOUR_PAYOUT
Payment methods include:
- CASH
- ONLINE
Payment statuses include:
- PENDING
- COMPLETED
- FAILED
Database Relationships
Our database uses relational connections between entities.

For example:
- One customer can have multiple bookings.
- One booking can have multiple requirements.
- One booking can have multiple assigned labourers.
- One labour category can contain multiple labourers.
- One labourer can have multiple booking assignments over time.
- One booking assignment can have multiple attendance records.
We use TypeORM EntitySchema definitions to establish these relationships.

During development, we have enabled TypeORM's synchronize option to automatically create or update database tables based on entity definitions. For production, we plan to use migrations instead.
4. Backend Architecture
We have organized the backend into separate layers.
Routes
Routes define the API endpoints and connect requests to the appropriate middleware and controller.

For example, an Admin route handles Executive management requests.
Controllers
Controllers handle incoming HTTP requests.

Their responsibilities include:
- Reading request parameters.
- Reading request body.
- Validating required inputs.
- Calling the appropriate service.
- Returning HTTP responses.
Services
Services contain the main business logic.

For example, our AdminService handles:
- Creating Executives.
- Fetching all Executives.
- Fetching a particular Executive.
- Updating Executive account status.
Middleware
Middleware executes before the controller.

We currently use two important middleware functions:
1. Authentication Middleware
2. Role-Based Authorization Middleware
This separation makes the backend easier to maintain and extend.
5. Authentication System
Authentication answers one important question:

Who is trying to access the application?

We implemented authentication using JWT (JSON Web Token).

Our authentication module contains:
- AuthService.js
- AuthController.js
- auth.routes.js
- auth.middleware.js
We have implemented three authentication APIs.
Method	Endpoint	Purpose
POST	/api/auth/signup	Customer registration
POST	/api/auth/login	User login
GET	/api/auth/profile	Fetch logged-in user's profile


A. Customer Registration
When a customer registers, the system receives:
- Name
- Email
- Password
- Phone number
The system checks whether the email is already registered.

If the email is available, the password is hashed using bcryptjs.

The user is then saved in the database with the CUSTOMER role.

An important security decision is that users cannot select their own role during public registration.

Public signup always creates a CUSTOMER account.

Executive accounts are created by the Admin, while labourers are onboarded by Executives.
B. Login Process
When a user logs in, the system:
1. Receives the email and password.
2. Searches for the user in the database.
3. Checks whether the account exists.
4. Checks whether the account is active.
5. Compares the entered password with the stored bcrypt hash.
6. Generates a JWT token if authentication succeeds.
7. Returns the user information and token.
The JWT payload contains the user's ID and role.

The token has an expiry time of one day.
C. Profile API
The Profile API is protected.

A user must provide a valid JWT token to access their profile.

The backend verifies the token, fetches the user from the database, and returns the authenticated user's information.

All three login-based roles can access their own profile through this API.

We have successfully implemented and tested these authentication APIs.
6. Role-Based Access Control (RBAC)
This is one of the most important security features we have implemented.

RBAC stands for Role-Based Access Control.

It ensures that users can access only those resources and operations permitted for their roles.

Our application has three login-based roles:
- ADMIN
- EXECUTIVE
- CUSTOMER
Authentication vs Authorization
These two concepts are different.

Authentication: Verifies the identity of a user.

Authorization: Determines what an authenticated user is allowed to do.

For example:

A customer may successfully log in, but that does not mean the customer can create an Executive account.

Only an Admin should have that permission.
How did we implement RBAC?
We created:

src/middlewares/role.middleware.js

This middleware accepts a list of allowed roles.

For example, when an API requires the ADMIN role, the middleware checks whether the currently authenticated user has that role.

If the role matches, the request proceeds to the controller.

If the role does not match, the server returns a 403 Forbidden response.
Complete RBAC Request Flow
The request follows this sequence:

Step 1: Client Request

The frontend sends an API request with a JWT token.

Step 2: Authentication Middleware

The authentication middleware extracts the token from the Authorization header.

Step 3: JWT Verification

The backend verifies the token using the JWT secret.

Step 4: Database Verification

The backend fetches the user from the database and checks whether the account is active.

Step 5: Attach User Information

The middleware attaches the user's information to the request object as req.user.

This includes:
- User ID
- Name
- Email
- Role
Step 6: Authorization Middleware

The role middleware checks whether the user's role is included in the roles allowed for that API.

Step 7: Controller Execution

If the role is authorized, the controller executes.

Otherwise, the server returns a 403 Forbidden response.
RBAC Flow Diagram
        CLIENT
           |
           v
      API REQUEST
           |
           v
 AUTHENTICATION MIDDLEWARE
           |
           v
      JWT VERIFICATION
           |
           v
    FETCH USER FROM DB
           |
           v
      CHECK isActive
           |
           v
      ATTACH req.user
           |
           v
 AUTHORIZATION MIDDLEWARE
           |
           v
       CHECK ROLE
           |
       +---+---+
       |       |
       v       v
   ALLOWED   DENIED
       |       |
       v       v
   CONTROLLER 403 ERROR
       |
       v
    SERVICE
       |
       v
   DATABASE

Where have we applied RBAC?
We have integrated and tested RBAC in the following APIs:
API	Allowed Roles
GET /api/auth/profile	ADMIN, EXECUTIVE, CUSTOMER
POST /api/admin/executives	ADMIN


We also created a temporary Admin-only testing route to verify that unauthorized users receive a 403 response.

The Executive Listing, Single Executive Details, and Executive Status APIs also use Admin-only authorization.
7. Initial Admin Account Setup
We needed an Admin account before implementing Admin management functionality.

Instead of allowing anyone to register as Admin, we created an initial Admin setup script.

File:

src/scripts/createAdmin.js
How does it work?
1. The script connects to the MySQL database through TypeORM.
2. It accesses the existing users table.
3. It checks whether an Admin account already exists.
4. If an Admin exists, it avoids creating another one.
5. Otherwise, it prepares the initial Admin details.
6. It hashes the password using bcryptjs.
7. It assigns the ADMIN role.
8. It saves the Admin account in the users table.
We executed the script through the Node.js terminal.

This approach avoids exposing Admin registration through a public signup API.
Admin Security
We have implemented several security mechanisms:
Security Feature	Purpose
bcryptjs	Password hashing
JWT	Authentication
RBAC	Role-based permissions
isActive	Account activation control
dotenv	Environment configuration
.gitignore	Preventing sensitive files from being committed


Some additional security improvements, such as changing the initial Admin password through an API and login rate limiting, are still pending.
8. Admin Module – Executive Management
After completing authentication and RBAC, we started the Admin Module.

The first responsibility of the Admin is managing Executive accounts.

We decided that only Admin can create Executive accounts.

Executives cannot register themselves through public signup.

We implemented four Executive management APIs.
A. Create Executive API
Endpoint:

POST /api/admin/executives

Purpose:

Allows the Admin to create a new Executive account.
Working Process
1. Admin logs in.
2. Admin receives a JWT token.
3. Admin sends a request to create an Executive.
4. Authentication middleware verifies the token.
5. RBAC checks whether the user is ADMIN.
6. AdminController validates the input.
7. AdminService checks whether the email already exists.
8. The password is hashed using bcryptjs.
9. The Executive is saved in the users table.
10. The API returns the Executive details without the password.
The role is automatically assigned as EXECUTIVE.

This API has been successfully implemented and tested.
B. Get All Executives API
Endpoint:

GET /api/admin/executives

Purpose:

Allows Admin to view all registered Executives.
Working Process
1. Admin sends the request with a JWT token.
2. Authentication middleware verifies the user.
3. RBAC checks the ADMIN role.
4. AdminController calls AdminService.
5. AdminService fetches users whose role is EXECUTIVE.
6. Only the required fields are selected.
7. The Executive list is returned.
The API does not return password information.

This API has been successfully implemented and tested.
C. Get Executive by ID API
Endpoint:

GET /api/admin/executives/:id

Purpose:

Allows Admin to view the details of a particular Executive.
Working Process
1. Admin provides an Executive ID.
2. The request passes authentication.
3. RBAC verifies the ADMIN role.
4. The Controller validates the ID.
5. AdminService searches the database using the ID and EXECUTIVE role.
6. If the Executive exists, the details are returned.
7. If no matching Executive exists, the API returns 404 Not Found.
This ensures that the API does not accidentally return an Admin or Customer when an unrelated ID is provided.

This API has been successfully implemented and tested.
D. Activate/Deactivate Executive API
Endpoint:

PATCH /api/admin/executives/:id/status

Purpose:

Allows Admin to activate or deactivate an Executive account.

The API accepts a Boolean value.

For example:
- true means the account is active.
- false means the account is inactive.
Working Process
1. Admin sends the Executive ID.
2. Admin provides the new account status.
3. Authentication middleware verifies the JWT.
4. RBAC checks the ADMIN role.
5. Controller validates the ID and Boolean status.
6. AdminService searches for the Executive.
7. The account status is updated.
8. The updated Executive information is returned.
The service checks both the ID and EXECUTIVE role before updating the account.

An inactive Executive cannot log in because the login service checks the isActive field.

This API has also been successfully implemented and tested.
9. API Documentation Using Swagger
We integrated Swagger using:
- swagger-jsdoc
- swagger-ui-express
Swagger provides interactive API documentation.

We configured Swagger in:

src/config/swagger.js

We also configured the JWT Bearer Authentication scheme.

The documentation is accessible through:

http://localhost:5000/api-docs
Why are we using Swagger?
Swagger helps developers:
1. View available API endpoints.
2. Understand request parameters.
3. Understand request bodies.
4. View possible API responses.
5. Authenticate using JWT.
6. Test APIs without requiring a separate frontend.
We have added Swagger documentation to our implemented authentication and Admin APIs.
10. Security Architecture
Security is an important part of KaamSetu.

We have implemented security at different levels.
Password Security
Passwords are hashed using bcryptjs before being stored in MySQL.

The application does not return password fields in API responses.
Authentication Security
JWT tokens are used to authenticate users.

Protected APIs require a valid Bearer token.
Authorization Security
RBAC prevents users from accessing APIs outside their assigned permissions.
Account Security
The isActive field allows the application to disable accounts.

Inactive users cannot log in.
Environment Security
Database credentials and JWT secrets are stored in environment variables rather than being directly included in application configuration.
Git Security
We created a .gitignore file to exclude sensitive files such as .env and dependency folders from Git commits.

Note: Some production-level security improvements are still planned, including login rate limiting, secure initial Admin password management, and production secret management.
11. Complete Application Architecture
The overall backend architecture currently looks like this:
                  KAAMSETU
                     |
                     |
              CLIENT / FRONTEND
                     |
                     |
                API REQUEST
                     |
                     v
              EXPRESS SERVER
                     |
                     |
              ROUTE HANDLING
                     |
                     v
            AUTHENTICATION MIDDLEWARE
                     |
                     v
               JWT VALIDATION
                     |
                     v
             DATABASE USER CHECK
                     |
                     v
             AUTHORIZATION MIDDLEWARE
                     |
                     v
                 ROLE CHECK
                     |
                     v
                 CONTROLLER
                     |
                     v
                  SERVICE
                     |
                     v
               TYPEORM ENTITY
                     |
                     v
                MYSQL DATABASE

This layered architecture separates responsibilities and makes the application easier to maintain.
