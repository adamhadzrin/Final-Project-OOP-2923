const { ipcRenderer } = require('electron');
const countryInfoDiv = document.getElementById('countryInfo');
const itineraryBtn = document.getElementById('itineraryBtn');
let countryOfficialName = '';

ipcRenderer.on('country-data-loaded', (event, country) => {
    
    countryOfficialName = country.officialName;
    document.getElementById('pageTitle').textContent = `Details for ${countryOfficialName}`;

    countryInfoDiv.innerHTML = `
        <h2>${country.officialName}</h2>
        <div class="flags">
            <img src="${country.flagSvg}" alt="Flag of ${country.officialName}">
            ${country.coatOfArmsSvg ? `<img src="${country.coatOfArmsSvg}" alt="Coat of Arms of ${country.officialName}">` : ''}
        </div>
        <div class="info-grid">
            <div class="info-item"><strong>Capital:</strong> ${country.capital}</div>
            <div class="info-item"><strong>Continent/Region:</strong> ${country.region} / ${country.subregion}</div>
            <div class="info-item"><strong>Population:</strong> ${country.population}</div>
            <div class="info-item"><strong>Area:</strong> ${country.area}</div>
            <div class="info-item"><strong>Spoken Languages:</strong> ${country.languages}</div>
            <div class="info-item"><strong>Time Zones:</strong> ${country.timezones}</div>
        </div>
        <p style="text-align: center; margin-top: 20px;">
            <a href="${country.mapLink}" target="_blank" style="color: #007bff;">View on Google Maps</a>
        </p>
    `;

    itineraryBtn.style.display = 'block';
});


itineraryBtn.addEventListener('click', () => {
    if (countryOfficialName) {
        ipcRenderer.send('open-itinerary-window', countryOfficialName);
    }
});