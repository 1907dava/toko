document.addEventListener('DOMContentLoaded', () => {
    let cart = [];
    let total = 0;
    let masterItems = [];

    const itemNameSelect = document.getElementById('itemName');
    const itemPriceInput = document.getElementById('itemPrice');
    const addItemForm = document.getElementById('addItemForm');
    const addCashoutForm = document.getElementById('addCashoutForm');
    const cartItemsList = document.getElementById('cartItems');
    const cartTotalElement = document.getElementById('cartTotal');
    const cashGivenInput = document.getElementById('cashGiven');
    const changeAmountElement = document.getElementById('changeAmount');
    const checkoutBtn = document.getElementById('checkoutBtn');

    // 0. Fetch Master Items
    async function loadMasterItems() {
        try {
            const response = await fetch('/api/master-items');
            masterItems = await response.json();
            
            itemNameSelect.innerHTML = '<option value="" disabled selected>Pilih Barang...</option>';
            masterItems.forEach(item => {
                const option = document.createElement('option');
                option.value = item.name; // using name as value for simplicity in cart
                option.textContent = item.name;
                option.dataset.price = item.price;
                itemNameSelect.appendChild(option);
            });
        } catch (error) {
            console.error('Failed to load master items:', error);
        }
    }
    loadMasterItems();

    // 0.5 Fill price when item is selected
    itemNameSelect.addEventListener('change', (e) => {
        const selectedOption = e.target.options[e.target.selectedIndex];
        if (selectedOption && selectedOption.dataset.price) {
            itemPriceInput.value = selectedOption.dataset.price;
        }
    });

    // 1. Setup Add Item Logic
    addItemForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('itemName').value;
        const price = parseFloat(document.getElementById('itemPrice').value);
        const quantity = parseInt(document.getElementById('itemQuantity').value);

        addItemToCart(name, price, quantity);
        addItemForm.reset();
    });

    // 2. Setup Cashout (Tarik Tunai) Logic
    addCashoutForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const amount = parseFloat(document.getElementById('cashoutAmount').value);
        // Add as a special item in cart
        addItemToCart('Tarik Tunai', amount, 1);
        addCashoutForm.reset();
    });

    function addItemToCart(name, price, quantity) {
        // Check if item already exists
        const existingItem = cart.find(item => item.name === name);
        if (existingItem) {
            existingItem.quantity += quantity;
        } else {
            cart.push({ name, price, quantity });
        }
        updateCartUI();
    }

    function removeItemFromCart(index) {
        cart.splice(index, 1);
        updateCartUI();
    }

    function updateCartUI() {
        cartItemsList.innerHTML = '';
        total = 0;

        cart.forEach((item, index) => {
            const subtotal = item.price * item.quantity;
            total += subtotal;

            const li = document.createElement('li');
            li.className = 'list-group-item d-flex justify-content-between align-items-center';
            li.innerHTML = `
                <div>
                    <strong>${item.name}</strong><br>
                    <small>Rp ${item.price.toLocaleString()} x ${item.quantity}</small>
                </div>
                <div>
                    <span class="badge bg-primary rounded-pill me-2">Rp ${subtotal.toLocaleString()}</span>
                    <button class="btn btn-danger btn-sm" onclick="window.removeItem(${index})">&times;</button>
                </div>
            `;
            cartItemsList.appendChild(li);
        });

        cartTotalElement.textContent = `Rp ${total.toLocaleString()}`;
        calculateChange();
    }

    // Expose removeItem to global scope for inline onclick handler
    window.removeItem = removeItemFromCart;

    // 3. Setup Change Calculation
    cashGivenInput.addEventListener('input', calculateChange);

    function calculateChange() {
        const cashGiven = parseFloat(cashGivenInput.value) || 0;
        const change = cashGiven - total;
        
        if (change >= 0) {
            changeAmountElement.textContent = `Rp ${change.toLocaleString()}`;
            changeAmountElement.classList.replace('text-danger', 'text-success');
        } else {
            changeAmountElement.textContent = `Rp 0`;
            changeAmountElement.classList.replace('text-success', 'text-danger');
        }
    }

    // 4. Handle Checkout
    checkoutBtn.addEventListener('click', async () => {
        if (cart.length === 0) {
            alert('Keranjang kosong!');
            return;
        }

        const cashGiven = parseFloat(cashGivenInput.value) || 0;
        if (cashGiven < total) {
            alert('Uang dibayar kurang!');
            return;
        }

        try {
            // Send to backend
            const response = await fetch('/checkout', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ items: cart, total: total })
            });

            if (response.ok) {
                printReceipt(cashGiven, cashGiven - total);
                
                // Reset Cart
                cart = [];
                cashGivenInput.value = '';
                updateCartUI();
            } else {
                alert('Gagal menyimpan transaksi!');
            }
        } catch (error) {
            console.error('Error during checkout:', error);
            alert('Terjadi kesalahan koneksi.');
        }
    });

    function printReceipt(cash, change) {
        // Prepare printable area
        const receiptItems = document.getElementById('receiptItems');
        receiptItems.innerHTML = '';
        
        cart.forEach(item => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td class="text-start">${item.name}</td>
                <td class="text-end">${item.quantity}</td>
                <td class="text-end">${item.price.toLocaleString()}</td>
                <td class="text-end">${(item.price * item.quantity).toLocaleString()}</td>
            `;
            receiptItems.appendChild(tr);
        });

        document.getElementById('receiptTotal').textContent = `Rp ${total.toLocaleString()}`;
        document.getElementById('receiptCash').textContent = `Rp ${cash.toLocaleString()}`;
        document.getElementById('receiptChange').textContent = `Rp ${change.toLocaleString()}`;
        document.getElementById('receiptDate').textContent = new Date().toLocaleString('id-ID');

        // Trigger Print Dialog
        window.print();
    }
});
