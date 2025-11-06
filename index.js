const { ipcRenderer } = require('electron');
const searchBtn = document.getElementById('searchBtn');
const countryInput = document.getElementById('countryInput');
const loadingMsg = document.getElementById('loadingMsg');
const recentContainer = document.getElementById('recentContainer');

document.addEventListener('DOMContentLoaded', loadRecentSearches);

async function loadRecentSearches() {
    recentContainer.innerHTML = '';
    const searches = await ipcRenderer.invoke('read-recent-searches');

    if (searches.length === 0) {
        recentContainer.innerHTML = `<p style="text-align: center; color: #6c757d;">No recent searches yet.</p>`;
        return;
    }

    searches.forEach(item => {
        const itemDiv = document.createElement('div');
        itemDiv.className = 'recent-item';
        itemDiv.setAttribute('data-country-name', item.name);

        const infoDiv = document.createElement('div');
        infoDiv.className = 'recent-item-info';
        infoDiv.innerHTML = `
            <img src="${item.flag}" alt="Flag of ${item.name}">
            <span>${item.name}</span>
        `;

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'delete-recent-btn';
        deleteBtn.textContent = 'Delete';

        infoDiv.addEventListener('click', () => {
            ipcRenderer.send('open-detail-window', item.data);
        });

        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation(); 
            if (confirm(`Are you sure you want to remove ${item.name} from recent searches?`)) {
                ipcRenderer.send('delete-recent-search', item.name);
            }
        });

        itemDiv.appendChild(infoDiv);
        itemDiv.appendChild(deleteBtn);
        recentContainer.appendChild(itemDiv);
    });
}

ipcRenderer.on('recent-search-deleted', () => {
    loadRecentSearches();
});

searchBtn.addEventListener('click', async () => {
    const countryName = countryInput.value.trim();
    if (!countryName) {
        alert('Please enter a country name.');
        return;
    }
    
    loadingMsg.textContent = 'Searching for country data...';

    try {
        const response = await fetch(`https://restcountries.com/v3.1/name/${countryName}?fullText=true`);
        
        if (!response.ok) {
            throw new Error('Country not found.');
        }

        const data = await response.json();
        const country = data[0];

        const countryData = {
            officialName: country.name.official,
            capital: country.capital ? country.capital.join(', ') : 'N/A',
            region: country.region || 'N/A',
            subregion: country.subregion || 'N/A',
            population: country.population ? country.population.toLocaleString() : 'N/A',
            area: country.area ? country.area.toLocaleString() + ' km²' : 'N/A',
            languages: country.languages ? Object.values(country.languages).join(', ') : 'N/A',
            timezones: country.timezones ? country.timezones.join(', ') : 'N/A',
            flagSvg: country.flags.svg,
            coatOfArmsSvg: country.coatOfArms ? country.coatOfArms.svg : '',
            mapLink: country.maps.googleMaps,
        };
        
        loadingMsg.textContent = '';
        countryInput.value = '';

        ipcRenderer.send('add-recent-search', countryData);
        loadRecentSearches();

        ipcRenderer.send('open-detail-window', countryData);

    } catch (error) {
        loadingMsg.textContent = '';
        alert(`Error: ${error.message}. Please try another country name.`);
    }
});