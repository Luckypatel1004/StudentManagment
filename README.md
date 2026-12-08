# Student Management System

Spring Boot + PostgreSQL + HTML/CSS/JS

## Requirements
- JDK 17 or newer
- PostgreSQL

## Setup
1. Create the database: `CREATE DATABASE student_db;`
2. Open `src/main/resources/application.properties` and set your
   PostgreSQL username and password.
3. Run `StudentManagmentApplication` (or `mvnw spring-boot:run`).
4. Open http://localhost:8080

## Features
- Add, edit, delete students (name, email, course, marks)
- Automatic grade calculation
- Search, sort and grade filter
- Dashboard statistics
- Export to CSV, dark mode

## REST API
GET/POST `/api/students`, GET/PUT/DELETE `/api/students/{id}`