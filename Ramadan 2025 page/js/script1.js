// Global Constants
let storedRecords = [];
let storedLocations = [];

// Google Sheet URL
const url =
  "https://docs.google.com/spreadsheets/d/1Ggb00rChz_7xkyGHjWtavGLf8wVtqoJL/gviz/tq?tqx=out:json&gid=437974496";

// Default location
const DEFAULT_LOCATION = "Calicut, India";

// Fetch Google Sheet Data
async function fetchGoogleSheetData() {
  try {
    const response = await fetch(url);
    const text = await response.text();

    // Remove unnecessary Google Sheets wrapping
    const jsonText = text.match(/(?<=\()\{.*\}(?=\))/s)[0];
    const json = JSON.parse(jsonText);

    // Extract all rows
    const allRows = json.table.rows;

    if (allRows.length === 0) {
      throw new Error("No data found in the sheet.");
    }

    // Extract column names from the first row
    const columns = allRows[0].c
      .map((cell) => cell?.v || "")
      .filter((name) => name);

    // Remove the first row (headers) from actual data
    const dataRows = allRows.slice(1);

    // Extract row data
    const rows = dataRows.map((row) => {
      let obj = {};
      row.c.forEach((cell, index) => {
        obj[columns[index]] = cell?.v || null;
      });
      return obj;
    });

    // Find the index of the "Location" column dynamically
    const locationIndex = columns.indexOf("Location");
    if (locationIndex === -1) {
      throw new Error("Location column not found");
    }

    // Extract Unique Locations
    const uniqueLocations = new Set();
    rows.forEach((row) => {
      const location = row["Location"];
      if (location) {
        uniqueLocations.add(location);
      }
    });

    const locationArray = Array.from(uniqueLocations);

    return {
      rows,
      locationArray,
    };
  } catch (error) {
    console.error("Error fetching or processing data:", error);
    return { rows: [], locationArray: [DEFAULT_LOCATION] };
  }
}

function displayPrayerTimings(city) {
  const today = new Date();
  const month = today.toLocaleString("en-US", { month: "long" });
  const day = today.getDate();
  const weekday = today.toLocaleString("en-US", { weekday: "short" });
  const year = today.getFullYear();
  const formattedTodayDate = `${month} ${day} ${weekday}`;

  // Location UI
  const cityHeading = document.getElementById("cityHeading");
  cityHeading.innerHTML = city;

  // Today Date UI
  const todayDate = document.getElementById("todayDate");
  todayDate.innerHTML = day + " " + month + " " + year;

  // Today Prayer Timings UI
  const container = document.getElementById("prayerTimes");
  container.innerHTML = "";
  const todayPrayerTimings =
    storedRecords
      .filter((f) => f.Location === city)
      .find((f) => f.Date === formattedTodayDate) || {};

  Object.entries(todayPrayerTimings).map(([name, time]) => {
    if (!["Date", "Location"].includes(name)) {
      const card = document.createElement("div");
      card.className = "prayer-card";

      // Apply a different background color if the prayer is "Maghrib"
      if (name === "Maghrib") {
        card.style.backgroundColor = "#87e08c";
      }

      card.innerHTML = `
            <div class="prayer-name">${name}</div>
            <div class="prayer-time">${time}</div>
          `;
      container.appendChild(card);
    }
  });

  // Table UI
  const table = document.getElementById("monthlyTimetable");
  let html = `
    <tr>
      <th>Date</th>
      <th>Fajr</th>
      <th>Sunrise</th>
      <th>Dhuhr</th>
      <th>Asr</th>
      <th>Maghrib</th>
      <th>Isha</th>
    </tr>
  `;

  storedRecords
    .filter((f) => f.Location === city)
    .forEach((day) => {
      const isToday = day.Date === formattedTodayDate;
      html += `
        <tr ${isToday ? 'class="today"' : ""}>
          <td style="text-align: left">${day.Date}</td>
          <td>${day.Fajr}</td>
          <td>${day.Sunrise}</td>
          <td>${day.Dhuhr}</td>
          <td>${day.Asr}</td>
          <td>${day.Maghrib}</td>
          <td>${day.Isha}</td>
        </tr>
      `;
    });

  table.innerHTML = html;
}

function changeCity(city) {
  displayPrayerTimings(city);
}

async function renderData() {
  const { rows, locationArray } = await fetchGoogleSheetData();

  // Store them in global constants
  storedRecords = rows;
  storedLocations = locationArray;

  // Populate the select element
  const selectElement = document.getElementById("locationSelect");
  if (selectElement) {
    // Clear existing options
    // selectElement.innerHTML = "";

    // Add new options from locationArray
    storedLocations.forEach((location) => {
      const option = document.createElement("option");
      option.value = location;
      option.textContent = location;
      selectElement.appendChild(option);
    });

    // Set default value to India, Calicut
    if (storedLocations.includes(DEFAULT_LOCATION)) {
      selectElement.value = DEFAULT_LOCATION;
    } else {
      selectElement.value = storedLocations[0];
    }
  }

  // Display prayer timings for the default location
  displayPrayerTimings(DEFAULT_LOCATION);
}

// Render UI Elements
renderData();