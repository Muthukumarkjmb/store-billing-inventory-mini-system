<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Store Billing</title>
    <link rel="stylesheet" href="{{ asset('css/billing.css') }}">
</head>
<body>
<div id="flash" class="flash" role="status" aria-live="polite" hidden></div>
<main>
    <header><h1>Store Billing — New Order</h1></header>
    <div class="grid">
        <div>
            <section>
                <h2>Customer</h2>
                <div class="fields">
                    <div>
                        <label for="email">Email</label>
                        <input id="email" type="email" placeholder="customer@example.com" aria-describedby="email-error" autocomplete="email">
                        <span id="email-error" class="field-error"></span>
                        <button class="history-button" id="show-order-history" type="button" hidden>
                            <span aria-hidden="true">◷</span> Show Order History
                        </button>
                    </div>
                    <div>
                        <label for="name">Name</label>
                        <input id="name" placeholder="Customer name" aria-describedby="name-error" autocomplete="name">
                        <span id="name-error" class="field-error"></span>
                    </div>
                </div>
            </section>
            <section>
                <h2>Products</h2>
                <div id="lines"></div>
                <button class="secondary" id="add" type="button">+ Add product</button>
            </section>
            <section class="totals">
                <h2>Payment</h2>
                <p><span>Subtotal</span><strong id="subtotal">₹0.00</strong></p>
                <p><span>Tax</span><strong id="tax">₹0.00</strong></p>
                <p><span>Grand total</span><strong id="grand">₹0.00</strong></p>
                <label for="paid">Amount given by customer</label>
                <input id="paid" type="number" min="0" step="0.01" value="0">
                <p><span>Balance to return</span><strong id="balance">₹0.00</strong></p>
                <button class="primary" id="submit" type="button">Generate bill</button>
            </section>
        </div>
        <aside class="alert">
            <h2>⚠ Low Stock Alert</h2>
            <div class="threshold-controls">
                <label for="low-stock-threshold">Alert below (units)</label>
                <input id="low-stock-threshold" type="number" min="0" step="any" placeholder="Use configured default">
                <button class="secondary" id="apply-threshold" type="button">Apply</button>
            </div>
            <p id="low-stock-threshold-used" class="muted"></p>
            <div id="low-stock" class="muted">Loading inventory…</div>
        </aside>
    </div>
</main>

<div id="history-modal" class="history-modal" role="dialog" aria-modal="true" aria-labelledby="history-title" hidden>
    <div class="history-overlay"></div>
    <section class="history-dialog">
        <header class="history-header">
            <div>
                <h2 id="history-title">Order History</h2>
                <p id="history-email" class="muted"></p>
            </div>
            <button id="history-close" class="history-close" type="button" aria-label="Close order history">×</button>
        </header>
        <div id="history-content" class="history-content" tabindex="0" aria-label="Order history results">
            <div id="history-orders"></div>
            <div id="history-state" class="history-state" role="status" aria-live="polite" hidden></div>
        </div>
        <footer class="history-footer">Order and payment fields are shown only when available.</footer>
    </section>
</div>

<script src="{{ asset('js/billing.js') }}" defer></script>
</body>
</html>