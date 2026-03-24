document.addEventListener('DOMContentLoaded', () => {
    const masterForm = document.getElementById('masterForm');
    const itemIdInput = document.getElementById('itemId');
    const itemNameInput = document.getElementById('itemName');
    const itemPriceInput = document.getElementById('itemPrice');
    const masterTableBody = document.getElementById('masterTableBody');

    // Load initial data
    loadItems();

    masterForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const id = itemIdInput.value;
        const name = itemNameInput.value;
        const price = parseFloat(itemPriceInput.value);

        if (id) {
            // Update
            await fetch(`/api/master-items/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, price })
            });
        } else {
            // Create
            await fetch('/api/master-items', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, price })
            });
        }

        // Reset form and reload data
        masterForm.reset();
        itemIdInput.value = '';
        loadItems();
    });

    async function loadItems() {
        try {
            const response = await fetch('/api/master-items');
            const items = await response.json();
            
            masterTableBody.innerHTML = '';
            
            items.forEach((item, index) => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${index + 1}</td>
                    <td>${item.name}</td>
                    <td>Rp ${item.price.toLocaleString('id-ID')}</td>
                    <td>
                        <button class="btn btn-sm btn-warning me-2" onclick="editItem(${item.id}, '${item.name.replace(/'/g, "\\'")}', ${item.price})">Edit</button>
                        <button class="btn btn-sm btn-danger" onclick="deleteItem(${item.id})">Hapus</button>
                    </td>
                `;
                masterTableBody.appendChild(tr);
            });
        } catch (error) {
            console.error('Error loading master items:', error);
            alert('Gagal memuat data master barang.');
        }
    }

    // Expose functions globally for inline handlers
    window.editItem = (id, name, price) => {
        itemIdInput.value = id;
        itemNameInput.value = name;
        itemPriceInput.value = price;
    };

    window.deleteItem = async (id) => {
        if (confirm('Yakin ingin menghapus barang ini?')) {
            try {
                await fetch(`/api/master-items/${id}`, { method: 'DELETE' });
                loadItems();
            } catch (error) {
                console.error('Error deleting item:', error);
                alert('Gagal menghapus barang.');
            }
        }
    };
});
