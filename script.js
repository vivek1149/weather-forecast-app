const apiKey = "a1180c6ceeb3c2b7fc34d5225f86b88d";
let unit = "metric";
let currentCity = null;

/* DOM */
const searchBtn = document.getElementById("searchBtn");
const cityInput = document.getElementById("cityInput");
const locationBtn = document.getElementById("locationBtn");
const unitToggle = document.getElementById("unitToggle");

const cityName = document.getElementById("cityName");
const temperature = document.getElementById("temperature");
const humidity = document.getElementById("humidity");
const wind = document.getElementById("wind");
const dateEl = document.getElementById("date");
const weatherIcon = document.getElementById("weatherIcon");

const forecastContainer = document.getElementById("forecastContainer");
const hourlyContainer = document.getElementById("hourlyContainer");
const errorBox = document.getElementById("errorBox");
const recentDropdown = document.getElementById("recentDropdown");

/* DATE + TIME */
function formatDateTime() {
  const now = new Date();
  return now.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
  }) + " | " + now.toLocaleTimeString();
}

setInterval(() => {
  dateEl.textContent = formatDateTime();
}, 1000);

/* INITIAL LOAD */
window.onload = () => {
  const last = localStorage.getItem("lastCity");
  if (last) {
    cityInput.value = last;
    fetchAll(last);
  }
};

/* EVENTS */
searchBtn.onclick = handleSearch;
unitToggle.onclick = toggleUnit;
locationBtn.onclick = getLocation;

cityInput.addEventListener("keypress", e => {
  if (e.key === "Enter") handleSearch();
});

cityInput.addEventListener("focus", loadRecent);

/* SEARCH */
function handleSearch() {
  const city = cityInput.value.trim();
  if (!city) return showError("Enter city name");
  fetchAll(city);
}

/* FETCH */
async function fetchAll(city) {
  currentCity = city;
  localStorage.setItem("lastCity", city);
  saveRecent(city);

  temperature.textContent = "Loading...";
  forecastContainer.innerHTML = "";
  hourlyContainer.innerHTML = "";

  try {
    const weatherRes = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?q=${city}&units=${unit}&appid=${apiKey}`
    );

    if (!weatherRes.ok) throw new Error("City not found");

    const weather = await weatherRes.json();
    updateCurrent(weather);

    const forecastRes = await fetch(
      `https://api.openweathermap.org/data/2.5/forecast?q=${city}&units=${unit}&appid=${apiKey}`
    );

    const forecast = await forecastRes.json();

    displayHourly(forecast);
    displayForecast(forecast);

  } catch (err) {
    showError(err.message);
  }
}

/* CURRENT WEATHER */
function updateCurrent(data) {
  cityName.textContent = data.name;
  temperature.textContent =
    Math.round(data.main.temp) + (unit === "metric" ? "°C" : "°F");
  humidity.textContent = data.main.humidity + "%";
  wind.textContent = data.wind.speed + " km/h";
  weatherIcon.src =
    `https://openweathermap.org/img/wn/${data.weather[0].icon}@4x.png`;
}

/* HOURLY */
function displayHourly(data) {
  hourlyContainer.innerHTML = "";
  data.list.slice(0, 8).forEach(hour => {
    const time = new Date(hour.dt * 1000).getHours() + ":00";

    hourlyContainer.innerHTML += `
      <div class="bg-white/10 hover:bg-white/20 transition duration-300 transform hover:scale-105 p-4 rounded-xl min-w-[120px] text-center">
        <div>${time}</div>
        <img src="https://openweathermap.org/img/wn/${hour.weather[0].icon}@2x.png">
        <div>${Math.round(hour.main.temp)}${unit === "metric" ? "°C" : "°F"}</div>
      </div>
    `;
  });
}

/* 5 DAY FORECAST FULL DETAILS */
function displayForecast(data) {
  forecastContainer.innerHTML = "";

  const daily = data.list.filter((_, i) => i % 8 === 0);

  daily.forEach(day => {
    const dateObj = new Date(day.dt * 1000);

    const fullDate = dateObj.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "short",
      day: "numeric"
    });

    forecastContainer.innerHTML += `
      <div class="bg-white/10 hover:bg-white/20 transition duration-300 transform hover:scale-105 p-5 rounded-2xl text-center shadow-lg border border-white/20">

        <div class="font-semibold text-sm opacity-80 mb-2">
          ${fullDate}
        </div>

        <img src="https://openweathermap.org/img/wn/${day.weather[0].icon}@2x.png"
          class="mx-auto w-16 mb-2">

        <div class="capitalize mb-2 text-sm opacity-80">
          ${day.weather[0].description}
        </div>

        <div class="text-2xl font-bold mb-2">
          ${Math.round(day.main.temp)}${unit === "metric" ? "°C" : "°F"}
        </div>

        <div class="text-sm space-y-1 opacity-90">
          <div>💧 Humidity: ${day.main.humidity}%</div>
          <div>💨 Wind: ${day.wind.speed} km/h</div>
        </div>

      </div>
    `;
  });
}

/* UNIT TOGGLE */
function toggleUnit() {
  unit = unit === "metric" ? "imperial" : "metric";
  if (currentCity) fetchAll(currentCity);
}

/* LOCATION */
function getLocation() {
  navigator.geolocation.getCurrentPosition(async pos => {
    const { latitude, longitude } = pos.coords;

    const res = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&units=${unit}&appid=${apiKey}`
    );

    const data = await res.json();
    cityInput.value = data.name;
    fetchAll(data.name);
  });
}

/* RECENT */
function saveRecent(city) {
  let cities = JSON.parse(localStorage.getItem("recent")) || [];
  cities = cities.filter(c => c !== city);
  cities.unshift(city);
  if (cities.length > 5) cities.pop();
  localStorage.setItem("recent", JSON.stringify(cities));
}

function loadRecent() {
  const cities = JSON.parse(localStorage.getItem("recent")) || [];
  if (!cities.length) return;

  recentDropdown.innerHTML = "";

  cities.forEach(city => {
    const item = document.createElement("div");
    item.className = "p-2 hover:bg-white/30 cursor-pointer";
    item.textContent = city;
    item.onclick = () => {
      cityInput.value = city;
      fetchAll(city);
      recentDropdown.classList.add("hidden");
    };
    recentDropdown.appendChild(item);
  });

  recentDropdown.classList.remove("hidden");
}

/* ERROR */
function showError(msg) {
  errorBox.textContent = msg;
  errorBox.classList.remove("hidden");
  setTimeout(() => errorBox.classList.add("hidden"), 3000);
}
