const currency = value => '₹' + Number(value || 0).toFixed(2);
const lines = document.getElementById('lines');
let products = [];
let flashTimeout;
let lineNumber = 0;
let emailCheckTimeout;
let emailCheckController;
let historyRequestController;
let historyRequestId = 0;
let historyLoading = false;
let historyEmail = '';
let historyCurrentPage = 0;
let historyLastPage = 1;
let historyLoadedIds = new Set();

function showFlash(text, type = 'success') {
    const flash = document.getElementById('flash');
    flash.textContent = text;
    flash.classList.toggle('danger', type === 'danger');
    flash.hidden = false;
    clearTimeout(flashTimeout);
    flashTimeout = setTimeout(() => { flash.hidden = true; }, 5000);
}

async function loadProducts() {
    const response = await fetch('/api/products', {headers: {'Accept': 'application/json'}});
    if (!response.ok) throw new Error('Unable to load products.');
    const json = await response.json();
    products = json.data || json;
    if (!lines.children.length) addLine();
}

function addLine() {
    const row = document.createElement('div');
    row.className = 'line';
    const productField = document.createElement('div');
    productField.className = 'line-field';
    const select = document.createElement('select');
    select.setAttribute('aria-label', 'Product');
    const productError = document.createElement('span');
    productError.className = 'field-error';
    productError.id = `product-error-${++lineNumber}`;
    select.setAttribute('aria-describedby', productError.id);
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Select product';
    select.append(placeholder);
    products.forEach(product => {
        const option = document.createElement('option');
        option.value = product.id;
        option.textContent = `${product.name} — ${currency(product.price)} (stock: ${product.stock_quantity})`;
        select.append(option);
    });
    productField.append(select, productError);

    const quantityField = document.createElement('div');
    quantityField.className = 'line-field';
    const quantity = document.createElement('input');
    quantity.type = 'number';
    quantity.min = '1';
    quantity.step = '1';
    quantity.value = '1';
    quantity.setAttribute('aria-label', 'Quantity');
    const quantityError = document.createElement('span');
    quantityError.className = 'field-error';
    quantityError.id = `quantity-error-${lineNumber}`;
    quantity.setAttribute('aria-describedby', quantityError.id);
    quantityField.append(quantity, quantityError);

    const total = document.createElement('input');
    total.readOnly = true;
    total.placeholder = 'Line total';
    total.setAttribute('aria-label', 'Line total');
    const remove = document.createElement('button');
    remove.className = 'danger';
    remove.type = 'button';
    remove.textContent = 'Remove';
    remove.addEventListener('click', () => { row.remove(); calculate(); });

    select.addEventListener('change', () => {
        setInlineError(select, select.value ? '' : 'Select a product.');
        calculate();
        validateSelectedStock(row);
    });
    quantity.addEventListener('input', () => {
        setInlineError(quantity, getQuantityError(quantity));
        calculate();
        validateSelectedStock(row);
    });
    quantity.addEventListener('change', () => setInlineError(quantity, getQuantityError(quantity)));
    row.append(productField, quantityField, total, remove);
    lines.append(row);
    calculate();
}

function setInlineError(input, message) {
    input.classList.toggle('invalid', Boolean(message));
    const error = document.getElementById(input.getAttribute('aria-describedby'));
    if (error) error.textContent = message;
}

function getQuantityError(input) {
    const value = input.value.trim();
    return !value || !Number.isInteger(Number(value)) || Number(value) < 1
        ? 'Enter a whole-number quantity of at least 1.'
        : '';
}

function validateSelectedStock(row) {
    const select = row.querySelector('select');
    const quantity = row.querySelector('input[type="number"]');
    const product = products.find(item => String(item.id) === select.value);
    const requested = Number(quantity.value);
    if (product && Number.isInteger(requested) && requested > Number(product.stock_quantity)) {
        showFlash(`Insufficient stock for ${product.name}. Available: ${product.stock_quantity}.`, 'danger');
        return false;
    }
    return true;
}

function validateOrderForm() {
    let valid = true;
    const name = document.getElementById('name');
    const email = document.getElementById('email');
    const nameError = name.value.trim() ? '' : 'Enter the customer name.';
    const emailError = !email.value.trim()
        ? 'Enter the customer email.'
        : (!email.validity.valid ? 'Enter a valid email address.' : '');
    setInlineError(name, nameError);
    setInlineError(email, emailError);
    valid = !nameError && !emailError;

    [...lines.children].forEach(row => {
        const select = row.querySelector('select');
        const quantity = row.querySelector('input[type="number"]');
        const productError = select.value ? '' : 'Select a product.';
        const quantityError = getQuantityError(quantity);
        setInlineError(select, productError);
        setInlineError(quantity, quantityError);
        valid = valid && !productError && !quantityError;
    });
    return valid;
}

function displayServerValidationErrors(errors) {
    let displayed = false;
    Object.entries(errors).forEach(([key, messages]) => {
        const message = Array.isArray(messages) ? messages[0] : messages;
        if (key === 'customer.name') {
            setInlineError(document.getElementById('name'), message);
            displayed = true;
        } else if (key === 'customer.email') {
            setInlineError(document.getElementById('email'), message);
            displayed = true;
        } else {
            const match = key.match(/^items\.(\d+)\.(product_id|quantity)$/);
            if (!match) return;
            const row = lines.children[Number(match[1])];
            if (!row) return;
            const field = match[2] === 'product_id' ? row.querySelector('select') : row.querySelector('input[type="number"]');
            setInlineError(field, message);
            displayed = true;
        }
    });
    return displayed;
}

function calculate() {
    let subtotal = 0;
    let tax = 0;
    [...lines.children].forEach(row => {
        const product = products.find(item => String(item.id) === row.querySelector('select').value);
        const quantity = Number(row.querySelector('input[type="number"]').value || 0);
        const base = product ? Math.round(quantity * Number(product.price) * 100) / 100 : 0;
        const taxAmount = product ? Math.round(base * Number(product.tax_percentage) / 100 * 100) / 100 : 0;
        row.querySelector('input[readonly]').value = currency(base + taxAmount);
        subtotal += base;
        tax += taxAmount;
    });
    document.getElementById('subtotal').textContent = currency(subtotal);
    document.getElementById('tax').textContent = currency(tax);
    document.getElementById('grand').textContent = currency(subtotal + tax);
    document.getElementById('balance').textContent = currency(Math.max(0, Number(document.getElementById('paid').value || 0) - subtotal - tax));
}

async function loadLowStock() {
    const thresholdValue = document.getElementById('low-stock-threshold').value.trim();
    const query = new URLSearchParams();
    if (thresholdValue !== '') {
        const threshold = Number(thresholdValue);
        if (!Number.isFinite(threshold) || threshold < 0) {
            showFlash('Threshold must be a non-negative number.', 'danger');
            return;
        }
        query.set('threshold', thresholdValue);
    }
    const queryString = query.toString();
    const response = await fetch('/api/products/low-stock' + (queryString ? `?${queryString}` : ''), {
        headers: {'Accept': 'application/json'}
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || 'Unable to load low-stock products.');
    document.getElementById('low-stock-threshold-used').textContent = `Applied threshold: ${result.threshold} units`;
    const list = document.getElementById('low-stock');
    list.replaceChildren();
    if ((result.data || []).length) {
        result.data.forEach(product => {
            const item = document.createElement('p');
            item.textContent = `${product.name} — ${product.stock_quantity} units left`;
            list.append(item);
        });
    } else {
        const empty = document.createElement('p');
        empty.textContent = 'No low-stock products.';
        list.append(empty);
    }
}

function scheduleOrderHistoryCheck() {
    const emailInput = document.getElementById('email');
    const button = document.getElementById('show-order-history');
    const email = emailInput.value.trim();
    if (!document.getElementById('history-modal').hidden && email !== historyEmail) closeOrderHistory();
    clearTimeout(emailCheckTimeout);
    emailCheckController?.abort();
    button.hidden = true;
    button.dataset.email = '';
    if (!email || !emailInput.validity.valid) return;

    emailCheckTimeout = setTimeout(async () => {
        const controller = new AbortController();
        emailCheckController = controller;
        try {
            const params = new URLSearchParams({email, page: '1'});
            const response = await fetch(`/api/customers/orders?${params}`, {
                headers: {'Accept': 'application/json'},
                signal: controller.signal
            });
            if (!response.ok) return;
            const result = await response.json();
            if (controller.signal.aborted || document.getElementById('email').value.trim() !== email) return;
            button.dataset.email = email;
            button.hidden = !(result.meta?.total > 0);
        } catch (error) {
            if (error.name !== 'AbortError') button.hidden = true;
        }
    }, 450);
}

function setHistoryState(message, {loading = false, error = false, retry = false} = {}) {
    const state = document.getElementById('history-state');
    state.replaceChildren();
    state.classList.toggle('error', error);
    if (loading) {
        const spinner = document.createElement('span');
        spinner.className = 'spinner';
        spinner.setAttribute('aria-hidden', 'true');
        state.append(spinner);
    }
    const text = document.createElement('p');
    text.textContent = message;
    state.append(text);
    if (retry) {
        const button = document.createElement('button');
        button.className = 'secondary';
        button.type = 'button';
        button.textContent = 'Retry';
        button.addEventListener('click', () => loadHistoryPage(historyCurrentPage + 1));
        state.append(button);
    }
    state.hidden = !message;
}

function renderOrder(order) {
    const card = document.createElement('article');
    card.className = 'order-card';
    const heading = document.createElement('div');
    heading.className = 'order-heading';
    const title = document.createElement('h3');
    title.textContent = `Order #${order.id}`;
    const date = document.createElement('time');
    date.className = 'order-date';
    date.dateTime = order.created_at || '';
    date.textContent = order.created_at ? new Date(order.created_at).toLocaleString() : 'Date unavailable';
    heading.append(title, date);
    if (order.status) {
        const status = document.createElement('span');
        status.textContent = `Status: ${order.status}`;
        heading.append(status);
    }
    card.append(heading);

    const tableWrap = document.createElement('div');
    tableWrap.className = 'order-items-wrap';
    const table = document.createElement('table');
    table.className = 'order-items';
    const head = document.createElement('thead');
    head.innerHTML = '<tr><th>Product Name</th><th>Quantity</th><th>Unit Price</th><th>Tax</th><th>Total</th></tr>';
    const body = document.createElement('tbody');
    (order.items || []).forEach(item => {
        const row = document.createElement('tr');
        const productName = document.createElement('td');
        productName.textContent = item.product_name || 'Product unavailable';
        row.append(productName);
        [item.quantity, currency(item.unit_price), currency(item.tax_amount), currency(item.line_total)].forEach(value => {
            const cell = document.createElement('td');
            cell.textContent = value;
            row.append(cell);
        });
        body.append(row);
    });
    table.append(head, body);
    tableWrap.append(table);
    card.append(tableWrap);

    const summary = document.createElement('div');
    summary.className = 'order-summary';
    appendSummaryValue(summary, 'Subtotal', order.subtotal, '', true);
    appendSummaryValue(summary, 'Total Tax', order.tax, '', true);
    appendSummaryValue(summary, 'Grand Total', order.grand_total, 'grand-total', true);
    if (order.payment_status) appendSummaryValue(summary, 'Payment Status', order.payment_status);
    if (order.payment_method) appendSummaryValue(summary, 'Payment Method', order.payment_method);
    card.append(summary);
    return card;
}

function appendSummaryValue(container, label, value, className = '', money = false) {
    const row = document.createElement('div');
    if (className) row.className = className;
    const name = document.createElement('span');
    name.textContent = label;
    const amount = document.createElement('strong');
    amount.textContent = money ? currency(value) : (value ?? '—');
    row.append(name, amount);
    container.append(row);
}

async function loadHistoryPage(page) {
    if (document.getElementById('history-modal').hidden || historyLoading || page > historyLastPage) return;
    historyLoading = true;
    historyRequestController?.abort();
    const controller = new AbortController();
    historyRequestController = controller;
    const requestId = ++historyRequestId;
    const email = historyEmail;
    const isInitial = page === 1;
    setHistoryState(isInitial ? 'Loading order history…' : 'Loading more orders…', {loading: true});
    try {
        const params = new URLSearchParams({email, page: String(page)});
        const response = await fetch(`/api/customers/orders?${params}`, {
            headers: {'Accept': 'application/json'},
            signal: controller.signal
        });
        const result = await response.json();
        if (!response.ok) {
            const messages = Object.values(result.errors || {}).flat();
            throw new Error(messages.join(' ') || result.message || 'Unable to load order history.');
        }
        if (requestId !== historyRequestId || email !== historyEmail) return;

        const orders = result.data || [];
        let appended = 0;
        orders.forEach(order => {
            if (historyLoadedIds.has(String(order.id))) return;
            historyLoadedIds.add(String(order.id));
            document.getElementById('history-orders').append(renderOrder(order));
            appended++;
        });
        historyCurrentPage = Number(result.meta?.current_page || page);
        historyLastPage = Number(result.meta?.last_page || 1);
        document.getElementById('history-state').hidden = true;
        if (isInitial && !appended) setHistoryState('No previous orders found');
        else if (historyCurrentPage >= historyLastPage) setHistoryState('No more orders to load');
        else {
            const content = document.getElementById('history-content');
            if (!appended || content.scrollHeight <= content.clientHeight + 180) {
                const nextPage = historyCurrentPage + 1;
                setTimeout(() => loadHistoryPage(nextPage), 0);
            }
        }
    } catch (error) {
        if (error.name !== 'AbortError' && requestId === historyRequestId) {
            setHistoryState(error.message || 'Unable to load order history.', {error: true, retry: true});
        }
    } finally {
        if (requestId === historyRequestId) historyLoading = false;
    }
}

function openOrderHistory() {
    const email = document.getElementById('email').value.trim();
    if (!email || !document.getElementById('email').validity.valid) return;
    historyRequestController?.abort();
    historyRequestId++;
    historyLoading = false;
    historyEmail = email;
    historyCurrentPage = 0;
    historyLastPage = 1;
    historyLoadedIds = new Set();
    document.getElementById('history-orders').replaceChildren();
    document.getElementById('history-email').textContent = email;
    document.getElementById('history-content').scrollTop = 0;
    document.getElementById('history-modal').hidden = false;
    document.body.style.overflow = 'hidden';
    loadHistoryPage(1);
}

function closeOrderHistory() {
    document.getElementById('history-modal').hidden = true;
    document.body.style.overflow = '';
    historyRequestId++;
    historyRequestController?.abort();
    historyLoading = false;
}

function onHistoryScroll() {
    const content = document.getElementById('history-content');
    if (content.scrollTop + content.clientHeight >= content.scrollHeight - 180) {
        loadHistoryPage(historyCurrentPage + 1);
    }
}

document.getElementById('paid').addEventListener('input', calculate);
document.getElementById('add').addEventListener('click', addLine);
document.getElementById('name').addEventListener('input', event => {
    const input = event.currentTarget;
    setInlineError(input, input.value.trim() ? '' : 'Enter the customer name.');
});
document.getElementById('email').addEventListener('input', event => {
    const input = event.currentTarget;
    const error = !input.value.trim() ? 'Enter the customer email.' : (!input.validity.valid ? 'Enter a valid email address.' : '');
    setInlineError(input, error);
    scheduleOrderHistoryCheck();
});
document.getElementById('apply-threshold').addEventListener('click', () => {
    loadLowStock().catch(error => showFlash(error.message, 'danger'));
});
document.getElementById('show-order-history').addEventListener('click', openOrderHistory);
document.getElementById('history-close').addEventListener('click', closeOrderHistory);
document.querySelector('.history-overlay').addEventListener('click', closeOrderHistory);
document.getElementById('history-content').addEventListener('scroll', onHistoryScroll);
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !document.getElementById('history-modal').hidden) closeOrderHistory();
});

document.getElementById('submit').addEventListener('click', async () => {
    if (!validateOrderForm()) return;
    const orderRows = [...lines.children];
    const items = orderRows.map(row => ({
        product_id: Number(row.querySelector('select').value),
        quantity: Number(row.querySelector('input[type="number"]').value)
    }));
    if (orderRows.some(row => !validateSelectedStock(row))) return;

    const button = document.getElementById('submit');
    button.disabled = true;
    button.textContent = 'Processing…';
    try {
        const response = await fetch('/api/orders', {
            method: 'POST',
            headers: {'Content-Type': 'application/json', 'Accept': 'application/json'},
            body: JSON.stringify({
                customer: {name: document.getElementById('name').value, email: document.getElementById('email').value},
                items
            })
        });
        const result = await response.json();
        if (!response.ok) {
            const errors = result.errors || {};
            const messages = Object.values(errors).flat();
            const stockError = messages.find(error => error.startsWith('Insufficient stock for '));
            if (stockError) {
                showFlash(stockError, 'danger');
                return;
            }
            if (displayServerValidationErrors(errors)) return;
            throw new Error(messages.join(' ') || result.message || 'Order failed.');
        }
        showFlash('Order created successfully!');
        document.getElementById('paid').value = '0';
        await loadLowStock();
        await loadProducts();
        lines.replaceChildren();
        addLine();
        calculate();
        scheduleOrderHistoryCheck();
    } catch (error) {
        showFlash(error.message, 'danger');
    } finally {
        button.disabled = false;
        button.textContent = 'Generate bill';
    }
});

loadProducts().then(loadLowStock).catch(() => showFlash('Unable to load products. Check database setup.', 'danger'));
