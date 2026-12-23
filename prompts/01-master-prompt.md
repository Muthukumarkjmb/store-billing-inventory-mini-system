# Master Prompt

Build a Store Order & Inventory Management System.

The application allows retail billing counters to:

* Manage products.
* Manage customers.
* Create customer orders.
* Add multiple products to an order.
* Calculate subtotal, tax, and grand total.
* Automatically deduct stock after successful order creation.
* View customer order history.
* Identify low-stock products.
* Dispatch an order confirmation queue job.

Important business requirement:

The store has multiple billing counters, and all counters share the same product inventory.

Therefore, inventory consistency and concurrent order processing are critical.

3. Technology Requirements

Use:

* Backend: Laravel
* Language: PHP
* Database: MySQL
* API: RESTful JSON APIs
* Testing: PHPUnit or Pest
* Queue: Laravel Queue
* Frontend: Use the existing frontend stack if available. Otherwise, use Laravel Blade with a clean, responsive interface.
* Database setup: Migrations, factories, and seeders.

Follow the installed Laravel version’s conventions rather than assuming a particular version.

4. Database Design

Design a normalized database schema.

Required tables:

Products

Fields:

* id
* name
* code (unique)
* price
* tax_percentage
* stock_quantity
* timestamps

Customers

Fields:

* id
* name
* email (unique)
* timestamps

Orders

Fields:

* id
* customer_id (foreign key)
* subtotal
* tax
* grand_total
* timestamps

Order Items

Fields:

* id
* order_id (foreign key)
* product_id (foreign key)
* quantity
* unit_price
* tax_percentage
* tax_amount
* line_subtotal
* line_total
* timestamps

Store price and tax snapshots in order items so historical orders remain accurate even when product prices or tax rates change.

Stock Movements (Recommended)

Create an additional table to maintain inventory history.

Fields:

* id
* product_id
* order_id (nullable where appropriate)
* quantity
* movement_type
* timestamps

Use appropriate foreign keys, indexes, unique constraints, decimal precision, and deletion rules.

Avoid unnecessary columns and duplicated data.

5. Eloquent Models and Relationships

Implement proper Eloquent relationships.

Customer:

* hasMany Orders

Order:

* belongsTo Customer
* hasMany OrderItems

OrderItem:

* belongsTo Order
* belongsTo Product

Product:

* hasMany OrderItems
* hasMany StockMovements

StockMovement:

* belongsTo Product
* belongsTo Order (nullable)

Use relationship methods consistently throughout the application.

6. Order Creation API

Implement:

POST /api/orders

Example request:

{
“customer”: {
“name”: “John”,
“email”: “john@example.com”
},
“items”: [
{
“product_id”: 1,
“quantity”: 2
},
{
“product_id”: 2,
“quantity”: 5
}
]
}

Requirements:

1. Validate customer name and email.
2. Validate that each product exists.
3. Validate quantity is a positive integer.
4. Reuse an existing customer when the email already exists.
5. Create a customer when the email does not exist.
6. Validate product stock availability.
7. Calculate product-wise subtotal and tax.
8. Calculate order subtotal, total tax, and grand total.
9. Create the order.
10. Create all order items.
11. Deduct product stock.
12. Record stock movements.
13. Dispatch the order confirmation job after successful transaction commit.
14. Return a structured JSON response containing order details.

Do not trust prices or tax values received from the frontend. Always retrieve the latest values from the database.

7. Critical Requirement: Database Transactions and Concurrency

This is one of the most important parts of the assignment.

Multiple billing counters can create orders simultaneously against the same stock.

Example:

Available stock = 5

Counter A attempts to purchase 4 units.
Counter B attempts to purchase 4 units.

Both orders must not succeed.

Implement:

* DB::transaction()
* SELECT … FOR UPDATE using Laravel’s lockForUpdate()
* Proper product row locking.
* Stock validation after obtaining the lock.
* Atomic stock deduction.
* Rollback on any failure.

Lock products in a consistent order to reduce deadlock risk.

Handle duplicate product IDs in a single order correctly. Either combine duplicate lines or validate them as a single aggregated quantity before stock deduction.

If stock is insufficient, return a suitable HTTP error response and ensure:

* No order is created.
* No order items are created.
* No stock is deducted.
* No confirmation job is dispatched.

Do not implement stock checking outside the transaction and assume it is sufficient.

8. Tax and Billing Calculation

Calculate amounts on the backend.

For each product:

Line Subtotal = Quantity × Unit Price

Tax Amount = Line Subtotal × Tax Percentage / 100

Line Total = Line Subtotal + Tax Amount

Order Subtotal = Sum of Line Subtotals

Order Tax = Sum of Tax Amounts

Grand Total = Order Subtotal + Order Tax

Use appropriate decimal precision or integer minor currency units to avoid floating-point financial calculation errors.

Define a consistent rounding strategy and document it in the README.

9. Customer Order History API

Implement:

GET /api/customers/orders?email=john@example.com

Requirements:

* Validate email.
* Find customer using email.
* Return the customer’s order history.
* Include order items and product information.
* Include subtotal, tax, and grand total.
* Support pagination.
* Return a suitable response when the customer does not exist.

Avoid N+1 queries using eager loading.

10. Low Stock API

Implement:

GET /api/products/low-stock

Requirements:

* Return products whose stock is below a configurable threshold.
* Do not hardcode the threshold inside the controller.
* Configure the threshold through environment/configuration settings.
* Use a sensible default value.
* Return product name, code, and available stock.

Example:

LOW_STOCK_THRESHOLD=10

11. Queue Job – Order Confirmation

Create:

SendOrderConfirmationJob

Requirements:

* Dispatch the job after successful order creation.
* Ensure it is dispatched only after the database transaction commits.
* Load order and customer information.
* Simulate sending an order confirmation email.
* A log entry or Laravel fake mailer is sufficient.
* No real SMTP integration is required.
* Handle job failures appropriately.

Do not delay the API response by performing email simulation synchronously.

12. API Architecture

Follow clean Laravel architecture.

Suggested structure:

app/
Models/
Http/
Controllers/
Api/
Requests/
Resources/
Services/
Jobs/
Events/

Use:

* Form Request classes for validation.
* Service classes for business logic.
* API Resources for consistent JSON responses.
* Proper HTTP status codes.
* Meaningful exception handling.
* Database transactions in the service layer.

Avoid putting the entire order creation workflow inside a controller.

Do not introduce unnecessary abstraction or overengineering.

13. Frontend – Billing Interface

Create a simple, professional, responsive retail billing interface based on the assignment’s wireframe.

The interface should include:

Customer Section

* Customer email input.
* Customer name input.
* Automatically populate customer name when an existing email is entered.
* Allow new customer details.

Products Section

* Product dropdown.
* Quantity input.
* Product price.
* Tax percentage.
* Line total.
* Add Product button.
* Remove Product button.

Allow multiple product rows.

Low Stock Alert

* Display products below the configured stock threshold.
* Show product name and remaining quantity.
* Refresh stock information appropriately.

Payment Section

* Subtotal.
* Total tax.
* Grand total.
* Amount given by customer.
* Balance to return.

Generate Bill

* Validate the form.
* Submit the order to the backend.
* Display the generated bill.
* Display customer and product details.
* Show appropriate success/error messages.

Important:

* Backend calculations are authoritative.
* Frontend calculations are only for live previews.
* Prevent duplicate submissions.
* Show loading states.
* Handle insufficient stock errors clearly.
* Ensure the interface works on mobile and desktop.

Keep the design clean and professional. Do not spend unnecessary time on complex animations.

14. Testing

Write meaningful feature and unit tests using the installed testing framework.

At minimum, cover:

1. Successful order creation.
2. Customer creation when email does not exist.
3. Existing customer reuse.
4. Multiple products in one order.
5. Correct subtotal calculation.
6. Correct tax calculation.
7. Correct grand total calculation.
8. Successful stock deduction.
9. Insufficient stock rejection.
10. Invalid product ID.
11. Zero or negative quantity validation.
12. Database rollback when order creation fails.
13. Queue job dispatch after successful order creation.
14. No job dispatch after failed order creation.
15. Low-stock API behavior.
16. Customer order history API behavior.

Use database refresh mechanisms and factories.

Ensure tests are independent and repeatable.

15. Factories and Seeders

Create factories and seeders for:

* Products
* Customers
* Orders
* Order Items

Insert realistic sample data.

Include products with:

* Different prices.
* Different tax percentages.
* Different stock quantities.
* Some products below the low-stock threshold.

Make sure seeders can run repeatedly without creating unwanted duplicate records.

16. Code Quality and Security

Follow these standards:

* PSR-12 coding standards.
* Laravel naming conventions.
* Proper validation.
* Mass-assignment protection.
* Database constraints.
* Avoid N+1 queries.
* Avoid duplicated business logic.
* Use dependency injection where appropriate.
* Avoid exposing internal exception messages in production responses.
* Never trust frontend prices, taxes, or calculated totals.
* Keep secrets in environment variables.
* Use appropriate logging.
* Keep controllers small and readable.

17. README Documentation

Create a comprehensive README.md containing:

1. Project overview.
2. Features.
3. Technology stack.
4. Requirements.
5. Installation instructions.
6. Environment configuration.
7. Database setup.
8. Migration and seeder commands.
9. Queue configuration and worker commands.
10. API endpoint documentation.
11. Sample request and response payloads.
12. Testing instructions.
13. Architecture explanation.
14. Important business assumptions.
15. Concurrency and inventory handling explanation.

Document any ambiguity and the reasonable assumptions made.

18. Prompt Log – Mandatory Assignment Requirement

The assignment explicitly requires an AI Prompt Log.

Create a /prompts directory.

Maintain exact copies of the prompts used during AI-assisted development.

Requirements:

* Preserve exact wording.
* Preserve chronological order.
* Do not rewrite or summarize prompts.
* Use separate numbered files where appropriate.
* Do not fabricate historical prompts.
* Include this master prompt as the first prompt if it is used to start development.

Example:

prompts/
01-master-prompt.md
02-database-design.md
03-order-api.md
04-inventory-concurrency.md
05-testing.md

Continue maintaining this log for subsequent AI-assisted development.

19. Implementation Workflow

Work in the following phases:

Phase 1: Inspect the project and prepare the implementation plan.

Phase 2: Design database migrations, models, relationships, factories, and seeders.

Phase 3: Implement the order creation service with transaction and concurrency handling.

Phase 4: Implement REST APIs, validation, resources, and exception handling.

Phase 5: Implement queue jobs.

Phase 6: Implement the billing interface.

Phase 7: Write and run automated tests.

Phase 8: Review the entire application, fix issues, and update documentation.

After each phase:

* Explain what was implemented.
* List modified and created files.
* Run relevant tests or checks.
* Report any issues.
* Proceed to the next phase.

Do not skip testing to save time.

20. Final Verification

Before declaring the task complete:

* Verify all migrations.
* Verify all model relationships.
* Verify all API endpoints.
* Verify stock deduction.
* Verify concurrency-safe inventory handling.
* Verify tax calculations.
* Verify queue dispatch.
* Run the complete test suite.
* Check for N+1 queries where relevant.
* Verify frontend integration.
* Verify README instructions.
* Verify the prompt log.

Do not claim that a feature works unless you have actually implemented and verified it.

If something cannot be completed, clearly explain what remains.

⸻

Final Objective

Deliver a complete, functional, maintainable Laravel Store Order & Inventory Management System that satisfies every requirement in the Mallow Technologies Mini Task.

Prioritize correct business logic, inventory consistency, database integrity, clean Laravel architecture, and automated testing over unnecessary UI complexity.

Create an API endpoint /api/products/low-stock that accepts a threshold query parameter (for example, /api/products/low-stock?threshold=10) and returns products whose stock quantity is below that threshold.

Requirements:

Enter customer details and select valid Update the Laravel Order Creation UI validation and flash notification behavior with the following requirements.

1. Inline Validation Messages

When the customer name or email is empty, show the validation error message directly below the corresponding input field.
When no product is selected, show the error message below the product selection field.
When quantity is empty, zero, negative, or invalid, show the validation message below the quantity input.
Use red text for validation errors.
Highlight invalid input fields with a red border.
Remove validation messages automatically when the user corrects the input.
Do not display these validation errors as flash notifications.
2. Insufficient Stock Error

When a user selects a product with insufficient stock, display the error as a danger flash notification.
Example: "Insufficient stock for dolore esse. Available: 4."
Do not show this stock error below the input fields.
Prevent order creation when stock is insufficient.
3. Success Flash Notification

After successfully creating an order, display a success flash notification.
Example: "Order created successfully!"
Display the notification at the top-center of the page.
4. Flash Notification Position and Design

Position all flash notifications at the top-center of the page.
Keep them horizontally centered.
Use green background for success messages.
Use red background for danger/error messages.
Add appropriate padding, rounded corners, and subtle shadow.
Ensure notifications appear above other page elements using an appropriate z-index.
Optionally auto-dismiss notifications after 3–5 seconds.
Keep the notification responsive on desktop and mobile.
5. Important Behavior

Normal form validation errors must appear directly below their respective input fields.
Only business-level errors such as insufficient stock should appear as danger flash notifications.
Only successful order creation should trigger a success flash notification.
Avoid displaying the same error in both inline validation and flash notification.
Preserve existing Laravel backend logic, API functionality, database structure, and stock management logic unless changes are required to fix this behavior.
6. Final Verification
Test the following scenarios:

Submit the form with all fields empty – show inline validation messages.
Submit with invalid email – show error below email input.
Submit without selecting a product – show error below product selection.
Enter invalid quantity – show error below quantity input.
Order quantity exceeds available stock – show red danger notification at the top-center.
Create a valid order – show green success notification at the top-center.
Inspect the existing project files and implement the changes using the project's current frontend framework and coding conventions. Do not unnecessarily rewrite existing components or functionality.

Configurable threshold (the user should be able to change the threshold):
Use the threshold query parameter when provided (e.g., ?threshold=10).
If threshold is omitted, fall back to a configurable default threshold (such as a config/environment setting or database setting) that can be changed easily without hardcoding.
Validate threshold so non-numeric or negative values return a clean 400 Bad Request error response with a clear message.
Return matching products ordered by lowest stock first, along with the applied threshold value in the JSON response.
Provide the backend route/controller implementation and a quick example of how the frontend (loadLowStock) calls /api/products/low-stock?threshold=... and lets the user change the threshold value.

Enhance the existing Laravel Order Creation Blade page with the following UI and functionality. Inspect the existing project structure and implement these changes without breaking current order creation, validation, stock management, or other features.

1. CSS Styling – Separate CSS File
Write all custom styles in a separate CSS file.
Do not write custom CSS directly inside the Blade file.
Import or include the CSS file in the appropriate Blade layout using the project's existing asset structure.
Keep the Blade file clean and maintainable.
Use the existing CSS framework if one is already configured.
Ensure the UI is responsive on desktop, tablet, and mobile.
2. Customer Email – Order History Button
Add a customer email input field in the Order Creation form.
Initially, hide the "Show Order History" button.
When the user enters a valid and complete email address, check whether that customer has previous orders.
If the customer has at least one previous order, display the "Show Order History" button immediately below the customer email input.
If the email is empty, invalid, or the customer has no previous orders, hide the button.
Use AJAX or Fetch API to check the customer's order history without reloading the page.
Avoid sending an API request on every keystroke. Trigger the check after the email is valid and use a debounce mechanism.
3. Show Order History Button
Display the button directly below the customer email input.
Button text: "Show Order History".
Use an attractive button design with an appropriate icon.
The button must only appear when the entered email belongs to a customer who has at least one previous order.
If the email changes, recheck the order history and update the button visibility accordingly.
4. Order History Popup / Modal
When the user clicks the "Show Order History" button:

Open a modal popup without navigating to another page.
Fetch the customer's previous orders using the existing Laravel Order History API.
Display all previous orders belonging to the entered customer email.
Show a loading indicator while fetching the data.
Handle API errors and customers without previous orders gracefully.
5. Order History Popup – Required Details
For each previous order, display:

Order Information

Order ID
Order Date
Order Status
Payment Status
Payment Method
Product Line Items

Display each order's products in a table:

Product Name	Quantity	Unit Price	Tax	Total
Payment Details

Display a clear payment summary:

Subtotal
Total Tax
Grand Total
Amount Paid
Balance Due
Payment Status
Payment Method
Use the actual fields available in the existing database. Do not invent payment information or display fake values. If payment tracking is not implemented, show only the available payment information.

6. Modal Design
Use a clean, professional billing application design.
Center the modal on the screen.
Add a dark transparent background overlay.
Include a close (X) button.
Allow closing by clicking outside the modal or pressing Escape.
Make the modal content scrollable when there are many orders or products.
Use responsive styling for mobile devices.
Clearly separate multiple orders using cards or sections.
7. Laravel Backend and API Integration
Reuse the existing customer order history API wherever possible.
If necessary, update the API to return customer details, order details, product line items, and available payment details.
Use Eloquent relationships and eager loading to avoid N+1 queries.
Validate the email address on the backend.
Ensure customers can only retrieve their own order history based on the supplied email.
Do not modify existing stock deduction or order creation calculations.
8. Expected User Flow
User opens the Order Creation page.
Customer email input is displayed.
Initially, the Order History button is hidden.
User enters a complete valid customer email.
If previous orders exist, the "Show Order History" button appears immediately below the email input.
User clicks the button.
A popup opens.
Previous orders, product line items, and available payment details are displayed.
User closes the popup.
User can continue creating a new order without losing the entered form data.
9. Important Implementation Rules
Keep all custom CSS in a separate CSS file and include it in the Blade layout.
Keep JavaScript in a separate JS file if the project structure supports it.
Follow existing Laravel routes, controllers, models, and relationships.
Do not duplicate APIs unnecessarily.
Do not reload the page when checking email or opening order history.
Preserve existing form validation and flash notification behavior.
Do not change the existing database schema unless additional payment fields are genuinely required.
Implement the complete functionality, not just the UI design.
10. Final Testing
Verify these scenarios:

Empty email – button hidden.
Invalid email – button hidden.
Valid email with no previous orders – button hidden.
Valid email with previous orders – button displayed below email input.
Click button – order history popup opens.
Popup displays all previous orders and product line items.
Available payment details display correctly.
Close popup – return to order form without losing entered data.
Change email – recheck and update button visibility.
Test responsive layout on desktop and mobile.
11. Order History Popup – Lazy Loading and Infinite Scroll
Implement pagination with lazy loading for customers who have many previous orders.

A. Initial Loading

When the user clicks "Show Order History", open the modal.
Fetch only the first 10 orders initially.
Display the latest orders first (descending order by order date or ID).
Show a loading spinner while fetching the initial orders.
B. Scroll-Based Lazy Loading

The order history popup must have its own vertically scrollable content area.
When the user scrolls near the bottom of the popup, automatically fetch the next 10 orders.
Append newly fetched orders below the previously displayed orders.
Do not reload or replace the existing orders.
Do not fetch duplicate orders.
Trigger the next API request only when the previous request has completed.
Continue loading until all customer orders have been displayed.
C. Laravel Backend Pagination

Implement Laravel API pagination using paginate(10) or an equivalent cursor-based approach.
Accept the customer email and page number in the API request.
Return:
Current page
Orders per page
Total orders
Last page
Next page URL or pagination indicator
Order details and product line items
Available payment details
Use Eloquent eager loading for order items and products to avoid N+1 queries.
D. Loading and End States

Show "Loading more orders..." with a spinner when fetching additional orders.
Show "No more orders to load" when all previous orders have been displayed.
Show "No previous orders found" when the customer has no order history.
Display a suitable error message if the API request fails.
Allow retrying a failed pagination request.
E. Modal Scroll Behavior

Keep the modal header fixed.
Keep the modal footer fixed if applicable.
Make only the order history content area scrollable.
Trigger lazy loading when the user approaches the bottom of that scrollable area.
Ensure scrolling works smoothly on desktop and mobile.
Reset pagination and scroll position whenever a different customer's email is selected and their history is opened.
F. Performance and API Optimization

Load only 10 orders per API request.
Do not fetch all orders at once.
Prevent multiple simultaneous pagination requests.
Maintain the existing loaded order data when fetching subsequent pages.
Cancel or ignore outdated requests when the customer email changes.
Preserve the existing order creation form data and functionality.
G. Final Testing

Customer with 5 orders – display all 5 orders.
Customer with 25 orders – initially display 10 orders.
Scroll down – load the next 10 orders.
Scroll down again – load the remaining 5 orders.
Scroll to the bottom after all orders are loaded – no additional API request.
Change customer email – reset pagination and load the new customer's history.
Simulate API failure – display an error and provide a retry option.
Verify that no duplicate orders appear during scrolling.
Implement the complete frontend and backend functionality using the existing Laravel project structure. Keep CSS in a separate CSS file and JavaScript in a separate JS file, and include them correctly in the Blade layout. Do not break existing features.Write feature/unit tests (PHPUnit or Pest) covering order creation, including at least one edge case (e.g. insufficient stock).   explain how to test the