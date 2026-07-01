// Weather Dashboard Application

class WeatherDashboard {
    constructor() {
        this.currentCity = null;
        this.currentWeatherData = null;
        this.forecastData = null;
        this.temperatureUnit = 'celsius';
        this.savedCities = [];
        
        this.initializeDOM();
        this.setupEventListeners();
        this.loadPreferences();
        this.loadDefaultCity();
    }

    // Initialize DOM elements
    initializeDOM() {
        this.elements = {
            searchInput: document.getElementById('searchInput'),
            searchBtn: document.getElementById('searchBtn'),
            currentWeather: document.getElementById('currentWeather'),
            weatherDetails: document.getElementById('weatherDetails'),
            forecastContainer: document.getElementById('forecastContainer'),
            savedCitiesContainer: document.getElementById('savedCitiesContainer'),
            savedCitiesSection: document.getElementById('savedCitiesSection'),
            themeToggle: document.getElementById('themeToggle'),
            unitBtns: document.querySelectorAll('.unit-btn'),
            alerts: document.getElementById('alerts'),
            lastUpdate: document.getElementById('lastUpdate')
        };
    }

    // Setup event listeners
    setupEventListeners() {
        this.elements.searchBtn.addEventListener('click', () => this.handleSearch());
        this.elements.searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.handleSearch();
        });

        this.elements.unitBtns.forEach(btn => {
            btn.addEventListener('click', (e) => this.switchTemperatureUnit(e.target.dataset.unit));
        });

        this.elements.themeToggle.addEventListener('click', () => this.toggleTheme());
    }

    // Load user preferences from localStorage
    loadPreferences() {
        const saved = localStorage.getItem(CONFIG.STORAGE_KEYS.SAVED_CITIES);
        if (saved) {
            this.savedCities = JSON.parse(saved);
        }

        const unit = localStorage.getItem(CONFIG.STORAGE_KEYS.TEMPERATURE_UNIT);
        if (unit) {
            this.temperatureUnit = unit;
            this.updateUnitButtons();
        }

        const theme = localStorage.getItem(CONFIG.STORAGE_KEYS.THEME);
        if (theme === 'light') {
            document.body.classList.add('light-mode');
            this.elements.themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
        }
    }

    // Load default city on startup
    loadDefaultCity() {
        const lastCity = localStorage.getItem(CONFIG.STORAGE_KEYS.LAST_CITY);
        const cityToLoad = lastCity || CONFIG.DEFAULT_CITY;
        this.searchCity(cityToLoad);
    }

    // Handle search
    handleSearch() {
        const city = this.elements.searchInput.value.trim();
        if (city) {
            this.searchCity(city);
            this.elements.searchInput.value = '';
        } else {
            this.showAlert('Please enter a city name', 'error');
        }
    }

    // Search for city weather
    async searchCity(city) {
        try {
            if (!CONFIG.API_KEY || CONFIG.API_KEY === 'YOUR_API_KEY_HERE') {
                this.showAlert('API key not configured. Please update config.js', 'error');
                return;
            }

            this.showLoading();
            this.currentCity = city;

            // Fetch current weather
            const weatherUrl = `${CONFIG.API_BASE_URL}/weather?q=${city}&appid=${CONFIG.API_KEY}&units=${this.temperatureUnit === 'celsius' ? 'metric' : 'imperial'}`;
            const weatherResponse = await fetch(weatherUrl);

            if (!weatherResponse.ok) {
                throw new Error('City not found');
            }

            this.currentWeatherData = await weatherResponse.json();

            // Fetch forecast
            const forecastUrl = `${CONFIG.API_BASE_URL}/forecast?q=${city}&appid=${CONFIG.API_KEY}&units=${this.temperatureUnit === 'celsius' ? 'metric' : 'imperial'}`;
            const forecastResponse = await fetch(forecastUrl);
            this.forecastData = await forecastResponse.json();

            // Save last searched city
            localStorage.setItem(CONFIG.STORAGE_KEYS.LAST_CITY, city);

            // Update UI
            this.displayCurrentWeather();
            this.displayWeatherDetails();
            this.displayForecast();
            this.updateSavedCitiesList();
            this.updateLastUpdate();

            this.showAlert(`Weather data for ${city} loaded successfully`, 'success');
        } catch (error) {
            this.showAlert(`Error: ${error.message}`, 'error');
            console.error('Search error:', error);
        }
    }

    // Display current weather
    displayCurrentWeather() {
        if (!this.currentWeatherData) return;

        const data = this.currentWeatherData;
        const weatherIcon = CONFIG.WEATHER_ICONS[data.weather[0].icon] || '🌤️';
        const unitSymbol = this.temperatureUnit === 'celsius' ? '°C' : '°F';
        const isSaved = this.savedCities.includes(data.name);

        const html = `
            <div class="weather-card">
                <div class="weather-icon">${weatherIcon}</div>
                <div class="weather-main">
                    <h2>${data.name}, ${data.sys.country}</h2>
                    <div class="temperature">
                        <span>${Math.round(data.main.temp)}</span>
                        <span class="temperature-unit">${unitSymbol}</span>
                    </div>
                    <div class="condition">${data.weather[0].main}</div>
                    <div class="description">${data.weather[0].description}</div>
                    <div class="feels-like">Feels like ${Math.round(data.main.feels_like)}${unitSymbol}</div>
                </div>
                <button class="save-btn ${isSaved ? 'saved' : ''}" id="saveBtn">
                    <i class="fas fa-star"></i> ${isSaved ? 'Saved' : 'Save City'}
                </button>
            </div>
        `;

        this.elements.currentWeather.innerHTML = html;
        document.getElementById('saveBtn').addEventListener('click', () => this.toggleSaveCity(data.name));
    }

    // Display weather details
    displayWeatherDetails() {
        if (!this.currentWeatherData) return;

        const data = this.currentWeatherData;
        const unitSymbol = this.temperatureUnit === 'celsius' ? '°C' : '°F';

        const detailsHTML = `
            <div class="detail-card">
                <div class="detail-label"><i class="fas fa-thermometer-half"></i> Max Temperature</div>
                <div class="detail-value">${Math.round(data.main.temp_max)}${unitSymbol}</div>
            </div>
            <div class="detail-card">
                <div class="detail-label"><i class="fas fa-thermometer-half"></i> Min Temperature</div>
                <div class="detail-value">${Math.round(data.main.temp_min)}${unitSymbol}</div>
            </div>
            <div class="detail-card">
                <div class="detail-label"><i class="fas fa-droplets"></i> Humidity</div>
                <div class="detail-value">${data.main.humidity}%</div>
            </div>
            <div class="detail-card">
                <div class="detail-label"><i class="fas fa-wind"></i> Wind Speed</div>
                <div class="detail-value">${data.wind.speed} ${this.temperatureUnit === 'celsius' ? 'm/s' : 'mph'}</div>
            </div>
            <div class="detail-card">
                <div class="detail-label"><i class="fas fa-eye"></i> Visibility</div>
                <div class="detail-value">${(data.visibility / 1000).toFixed(1)} km</div>
            </div>
            <div class="detail-card">
                <div class="detail-label"><i class="fas fa-compress"></i> Pressure</div>
                <div class="detail-value">${data.main.pressure} hPa</div>
            </div>
            <div class="detail-card">
                <div class="detail-label"><i class="fas fa-cloud"></i> Cloudiness</div>
                <div class="detail-value">${data.clouds.all}%</div>
            </div>
            ${data.rain ? `
            <div class="detail-card">
                <div class="detail-label"><i class="fas fa-water"></i> Rain (1h)</div>
                <div class="detail-value">${data.rain['1h']} mm</div>
            </div>
            ` : ''}
        `;

        this.elements.weatherDetails.innerHTML = detailsHTML;
    }

    // Display 5-day forecast
    displayForecast() {
        if (!this.forecastData) return;

        const forecasts = this.forecastData.list;
        const dailyForecasts = {};
        const unitSymbol = this.temperatureUnit === 'celsius' ? '°C' : '°F';

        // Group forecasts by day
        forecasts.forEach(forecast => {
            const date = new Date(forecast.dt * 1000);
            const day = date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

            if (!dailyForecasts[day]) {
                dailyForecasts[day] = [];
            }
            dailyForecasts[day].push(forecast);
        });

        let forecastHTML = '';
        let dayCount = 0;

        // Display first 5 days
        for (const [day, forecasts] of Object.entries(dailyForecasts)) {
            if (dayCount >= 5) break;

            const temps = forecasts.map(f => f.main.temp);
            const maxTemp = Math.max(...temps);
            const minTemp = Math.min(...temps);
            const mainForecast = forecasts[Math.floor(forecasts.length / 2)];
            const icon = CONFIG.WEATHER_ICONS[mainForecast.weather[0].icon] || '🌤️';
            const rainChance = Math.round(forecasts.reduce((sum, f) => sum + (f.pop || 0), 0) / forecasts.length * 100);
            const avgWind = (forecasts.reduce((sum, f) => sum + f.wind.speed, 0) / forecasts.length).toFixed(1);

            forecastHTML += `
                <div class="forecast-card">
                    <div class="forecast-date">${day}</div>
                    <div class="forecast-icon">${icon}</div>
                    <div class="forecast-condition">${mainForecast.weather[0].main}</div>
                    <div class="forecast-temp">${Math.round(mainForecast.main.temp)}${unitSymbol}</div>
                    <div class="forecast-temp-range">${Math.round(minTemp)}${unitSymbol} - ${Math.round(maxTemp)}${unitSymbol}</div>
                    <div class="forecast-extra">
                        <span><i class="fas fa-umbrella"></i> ${rainChance}%</span>
                        <span><i class="fas fa-wind"></i> ${avgWind}</span>
                    </div>
                </div>
            `;

            dayCount++;
        }

        this.elements.forecastContainer.innerHTML = forecastHTML;
    }

    // Toggle save city
    toggleSaveCity(cityName) {
        if (this.savedCities.includes(cityName)) {
            this.savedCities = this.savedCities.filter(c => c !== cityName);
        } else {
            this.savedCities.push(cityName);
        }

        localStorage.setItem(CONFIG.STORAGE_KEYS.SAVED_CITIES, JSON.stringify(this.savedCities));
        this.displayCurrentWeather();
        this.updateSavedCitiesList();
    }

    // Update saved cities list
    updateSavedCitiesList() {
        if (this.savedCities.length === 0) {
            this.elements.savedCitiesSection.style.display = 'none';
            return;
        }

        this.elements.savedCitiesSection.style.display = 'block';
        let html = '';

        this.savedCities.forEach(city => {
            html += `
                <button class="city-btn" onclick="dashboard.searchCity('${city}')">
                    <i class="fas fa-map-marker-alt"></i> ${city}
                    <button class="remove-btn" onclick="event.stopPropagation(); dashboard.toggleSaveCity('${city}')">
                        <i class="fas fa-times"></i>
                    </button>
                </button>
            `;
        });

        this.elements.savedCitiesContainer.innerHTML = html;
    }

    // Switch temperature unit
    switchTemperatureUnit(unit) {
        this.temperatureUnit = unit;
        localStorage.setItem(CONFIG.STORAGE_KEYS.TEMPERATURE_UNIT, unit);
        this.updateUnitButtons();

        if (this.currentCity) {
            this.searchCity(this.currentCity);
        }
    }

    // Update unit buttons
    updateUnitButtons() {
        this.elements.unitBtns.forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.unit === this.temperatureUnit) {
                btn.classList.add('active');
            }
        });
    }

    // Toggle theme
    toggleTheme() {
        document.body.classList.toggle('light-mode');
        const isLightMode = document.body.classList.contains('light-mode');
        localStorage.setItem(CONFIG.STORAGE_KEYS.THEME, isLightMode ? 'light' : 'dark');
        this.elements.themeToggle.innerHTML = isLightMode ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
    }

    // Show alert
    showAlert(message, type = 'info') {
        const alert = document.createElement('div');
        alert.className = `alert alert-${type}`;
        alert.innerHTML = `<i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i> ${message}`;
        
        this.elements.alerts.appendChild(alert);

        setTimeout(() => {
            alert.remove();
        }, 5000);
    }

    // Show loading state
    showLoading() {
        this.elements.currentWeather.innerHTML = `
            <div class="weather-card loading">
                <div class="spinner"></div>
                <p>Loading weather data...</p>
            </div>
        `;
        this.elements.weatherDetails.innerHTML = '';
        this.elements.forecastContainer.innerHTML = '';
    }

    // Update last update time
    updateLastUpdate() {
        const now = new Date();
        const time = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
        this.elements.lastUpdate.textContent = time;
    }
}

// Initialize dashboard when DOM is loaded
let dashboard;
document.addEventListener('DOMContentLoaded', () => {
    dashboard = new WeatherDashboard();
});
