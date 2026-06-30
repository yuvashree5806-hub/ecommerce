<img width="1873" height="963" alt="Screenshot 2026-06-30 133426" src="https://github.com/user-attachments/assets/2e075883-783e-4798-8238-915a135ada3b" /><div align="center">

# ⚡Yuva Shop

### A Full-Stack E-Commerce Platform Built with Django

A modern e-commerce platform featuring dedicated **Customer**, **Seller**, and **Admin** portals with inventory management, order processing, analytics, and secure authentication.

![Python](https://img.shields.io/badge/Python-3.11-blue?style=for-the-badge&logo=python)
![Django](https://img.shields.io/badge/Django-5.x-green?style=for-the-badge&logo=django)
![SQLite](https://img.shields.io/badge/SQLite-Database-blue?style=for-the-badge&logo=sqlite)
![HTML5](https://img.shields.io/badge/HTML5-orange?style=for-the-badge&logo=html5)
![CSS3](https://img.shields.io/badge/CSS3-blue?style=for-the-badge&logo=css3)
![JavaScript](https://img.shields.io/badge/JavaScript-yellow?style=for-the-badge&logo=javascript)

</div>

---

# About

Yuva Shop is a complete e-commerce web application developed using **Python Django**. It provides separate portals for **Customers**, **Sellers**, and **Administrators**, enabling secure shopping, inventory management, analytics, and order processing.

The project demonstrates backend development concepts such as:

- Django MVC Architecture
- Authentication & Authorization
- Middleware
- REST API
- Database Design
- Session Management
- Inventory Management
- Order Processing
- Logging & Monitoring

---

#  Features

##  Customer

- User Registration
- Secure Login
- Browse Products
- Product Search
- Category Filtering
- Shopping Cart
- Checkout
- Order Placement
- Order History
- User Profile

---

##  Seller

- Seller Registration
- Seller Login
- Seller Dashboard
- Add Products
- Edit Products
- Delete Products
- Inventory Management
- Stock Monitoring
- Brand Information

---

##  Admin

- Admin Dashboard
- Product Management
- Customer Management
- Seller Management
- Order Management
- Revenue Analytics
- Sales History
- Low Stock Alerts

---

#  Screenshots

## Home Page

<img width="1873" height="963" alt="Screenshot 2026-06-30 133426" src="https://github.com/user-attachments/assets/1d4e8e66-6826-4595-8cee-44f583449ff0" />


---

## Product Catalog

<img width="1863" height="971" alt="Screenshot 2026-06-30 133409" src="https://github.com/user-attachments/assets/f99f007c-fd79-40f1-a0e8-b421c5c7f05a" />


---

## Shopping Cart

<img width="1863" height="966" alt="Screenshot 2026-06-30 133452" src="https://github.com/user-attachments/assets/1b4c0219-9cd1-4fea-bd56-5609b9444636" />


---

## Checkout

<img width="1852" height="887" alt="Screenshot 2026-06-30 133511" src="https://github.com/user-attachments/assets/b4d24ece-1aa4-4671-9b2e-968fe038fe4e" />


---

## Order Success

<img width="1815" height="877" alt="Screenshot 2026-06-30 133605" src="https://github.com/user-attachments/assets/14263b0d-11d1-41e0-9e1c-65b02e43b934" />


---

## Order History

<img width="1828" height="868" alt="Screenshot 2026-06-30 133619" src="https://github.com/user-attachments/assets/a520ddd6-820b-40d2-b014-4c67d47c2e72" />


---

## Customer Login

<img width="1353" height="893" alt="Screenshot 2026-06-30 133628" src="https://github.com/user-attachments/assets/601da0c6-cb07-46ec-b72d-efe91234174f" />

---

## Admin Dashboard

<img width="1852" height="870" alt="Screenshot 2026-06-30 133650" src="https://github.com/user-attachments/assets/4d97403e-9cc6-4543-a13e-bedd1f7745b1" />


---

## Seller Dashboard

<img width="1862" height="882" alt="Screenshot 2026-06-30 133746" src="https://github.com/user-attachments/assets/e32d26e7-08be-4335-9127-d25aa29f1d72" />


---

#  Project Architecture

```
                   User

                     │

             Django URL Routing

                     │

              Views / Controllers

                     │

        Business Logic & Middleware

                     │

          Django Models (ORM)

                     │

              SQLite / MySQL

```

---

# Project Structure

```
YuvaShop/

│

├── backend/

│   ├── yuvashop/

│   │   ├── settings.py

│   │   ├── urls.py

│   │   ├── asgi.py

│   │   └── wsgi.py

│   │

│   ├── accounts/

│   ├── products/

│   ├── orders/

│   ├── cart/

│   ├── seller/

│   ├── middleware/

│   ├── static/

│   ├── templates/

│   └── manage.py

│

├── assets/

│   └── screenshots/

│

└── README.md
```

---

# Tech Stack

| Category | Technology |
|-----------|------------|
| Language | Python |
| Framework | Django |
| Frontend | HTML5, CSS3, JavaScript |
| Database | SQLite / MySQL |
| Authentication | Django Auth + JWT |
| API | Django REST Framework |
| Version Control | Git & GitHub |

---

#  Authentication

- Customer Login
- Seller Login
- Admin Login
- Session Authentication
- JWT Authentication
- Password Hashing

---

#  Middleware

The project implements custom middleware for monitoring and security.

## Request Logging Middleware

Logs every incoming request.

Stores:

- Request Method
- URL
- User
- IP Address
- Browser
- Response Time

Example:

```
GET /products/

IP : 192.168.1.5

Response : 210ms
```

---

## Authentication Middleware

Responsible for

- Protecting Admin pages

- Protecting Seller Dashboard

- Session Validation

- Unauthorized Access Prevention

---

## User Activity Middleware

Tracks

- Login

- Logout

- Product Added

- Product Updated

- Product Deleted

- Order Placement

Useful for auditing user activities.

---

#  Database Design

Main Tables

- Users

- Sellers

- Products

- Categories

- Cart

- Cart Items

- Orders

- Order Items

- User Activity

Relationships

```
User

│

├── Cart

│      └── Cart Items

│

└── Orders

       └── Order Items



Seller

│

└── Products

```

---

#  Workflow

```
User Login

↓

Browse Products

↓

Search Products

↓

Add to Cart

↓

Checkout

↓

Place Order

↓

Database Updated

↓

Inventory Updated

↓

Order History Updated

↓

Admin Dashboard Updated

```

---

#  Admin Dashboard

Shows

- Total Revenue

- Orders

- Sales Analytics

- Customers

- Sellers

- Low Stock Products

- Product Statistics

---

#  Seller Dashboard

Provides

- Brand Summary

- Total Products

- Stock Alerts

- Inventory Overview

- Product Management

---

#  Shopping Workflow

```
Browse

↓

Product

↓

Add to Cart

↓

Checkout

↓

Shipping Details

↓

Order Confirmation

↓

Track Order

```

---

#  Installation

Clone Repository

```bash
git clone https://github.com/yourusername/YuvaShop.git
```

Go to backend

```bash
cd backend
```

Create Virtual Environment

```bash
python -m venv venv
```

Activate

Windows

```bash
venv\Scripts\activate
```

Install Packages

```bash
pip install -r requirements.txt
```

Run Migrations

```bash
python manage.py migrate
```

Start Server

```bash
python manage.py runserver
```

Open

```
http://127.0.0.1:8000
```

---

#  Future Enhancements

- Razorpay Integration
- Stripe Integration
- Email Notifications
- Wishlist
- Product Reviews
- AI Product Recommendation
- Chatbot Support
- OTP Login
- Coupons
- Multi-Vendor Marketplace
- Product Recommendation Engine

---

#  Learning Outcomes

This project demonstrates practical implementation of:

- Django Architecture
- Middleware
- REST APIs
- Authentication
- Database Relationships
- CRUD Operations
- Session Management
- Inventory Management
- Order Processing
- MVC Design Pattern
- Backend Development Best Practices
