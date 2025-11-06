const { ipcRenderer } = require('electron');

const title = document.getElementById('title');
const itineraryIdInput = document.getElementById('itineraryId');
const dateInput = document.getElementById('dateInput');
const planInput = document.getElementById('planInput');
const saveBtn = document.getElementById('saveBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const itinerariesContainer = document.getElementById('itinerariesContainer');

let selectedCountry = '';

ipcRenderer.on('country-selected', (event, country) => {
    selectedCountry = country;
    title.textContent = `Travel Itinerary Manager for ${country}`;
    loadItineraries();
});

async function loadItineraries() {
    itinerariesContainer.innerHTML = '';
    
    const itineraries = await ipcRenderer.invoke('read-itineraries', selectedCountry); 

    if (itineraries.length === 0) {
        itinerariesContainer.innerHTML = `<p style="text-align: center; color: #6c757d;">No itineraries saved for ${selectedCountry} yet.</p>`;
        return;
    }

    itineraries.sort((a, b) => new Date(a.date) - new Date(b.date));

    itineraries.forEach(item => {
        const itemDiv = document.createElement('div');
        itemDiv.className = 'itinerary-item';
        itemDiv.setAttribute('data-id', item.id);
        
        itemDiv.innerHTML = `
            <div class="itinerary-details">
                <strong>Date: ${item.date}</strong>
                <p>${item.plan}</p>
            </div>
            <div class="actions">
                <button class="edit-btn">Edit</button>
                <button class="delete-btn">Delete</button>
            </div>
        `;
        itinerariesContainer.appendChild(itemDiv);
    });

    itinerariesContainer.querySelectorAll('.edit-btn').forEach(button => {
        button.addEventListener('click', (e) => {
            const id = e.target.closest('.itinerary-item').getAttribute('data-id');
            const itineraryToEdit = itineraries.find(item => item.id === id);
            startEdit(itineraryToEdit);
        });
    });

    itinerariesContainer.querySelectorAll('.delete-btn').forEach(button => {
        button.addEventListener('click', (e) => {
            const id = e.target.closest('.itinerary-item').getAttribute('data-id');
            if (confirm('Are you sure you want to delete this itinerary?')) {
                ipcRenderer.send('delete-itinerary', id);
            }
        });
    });
}

function startEdit(itinerary) {
    itineraryIdInput.value = itinerary.id;
    dateInput.value = itinerary.date;
    planInput.value = itinerary.plan;
    saveBtn.textContent = 'Update Itinerary';
    cancelEditBtn.style.display = 'inline';
}

function resetForm() {
    itineraryIdInput.value = '';
    dateInput.value = '';
    planInput.value = '';
    saveBtn.textContent = 'Create Itinerary';
    cancelEditBtn.style.display = 'none';
}

saveBtn.addEventListener('click', () => {
    const date = dateInput.value;
    const plan = planInput.value.trim();
    const id = itineraryIdInput.value;

    if (!date || !plan) {
        alert('Please fill in both the date and the itinerary plan.');
        return;
    }

    const itineraryData = {
        id: id || null,
        country: selectedCountry,
        date: date,
        plan: plan,
    };

    ipcRenderer.send('save-itinerary', itineraryData);
});

cancelEditBtn.addEventListener('click', resetForm);

ipcRenderer.on('itinerary-saved', () => {
    alert(itineraryIdInput.value ? 'Itinerary successfully updated!' : 'Itinerary successfully created!');
    resetForm();
    loadItineraries();
});

ipcRenderer.on('itinerary-deleted', () => {
    alert(`Itinerary deleted.`);
    loadItineraries();
});