let songs = [];
let currentFeature = "danceability";
let chart;

const featureLabels = {
  danceability: "Danceability",
  energy: "Energy",
  valence: "Valence",
  bpm: "Tempo / BPM"
};

const featureDescriptions = {
  danceability: "Danceability vs Streams",
  energy: "Energy vs Streams",
  valence: "Valence vs Streams",
  bpm: "Tempo / BPM vs Streams"
};

const featureSelect = document.getElementById("featureSelect");
const genreFilter = document.getElementById("genreFilter");
const chartTitle = document.getElementById("chartTitle");
const patternText = document.getElementById("patternText");
const topFeatureTitle = document.getElementById("featureTopTitle");
const topFeatureList = document.getElementById("topFeatureList");
const topPopularityList = document.getElementById("topPopularityList");
const totalSongs = document.getElementById("totalSongs");

Papa.parse("spotify_wrapped_2025_top50_songs.csv", {
  download: true,
  header: true,
  skipEmptyLines: true,
  complete: results => {
    songs = results.data.map(cleanRow).filter(song => song.streams !== null);
    totalSongs.textContent = songs.length;
    populateGenres();
    updateView("danceability");
    setupScrollSteps();
  },
  error: error => {
    console.error(error);
    patternText.textContent = "Dataset did not load. Make sure the CSV file is uploaded next to index.html.";
  }
});

function cleanRow(row) {
  return {
    rank: number(row.wrapped_2025_rank),
    title: row.song_title || "Unknown Song",
    artist: row.artist || "Unknown Artist",
    streams: number(row.streams_2025_billions),
    genre: row.primary_genre || "Unknown",
    bpm: number(row.bpm),
    danceability: number(row.danceability),
    energy: number(row.energy),
    valence: number(row.valence),
    acousticness: number(row.acousticness),
    year: row.release_year
  };
}

function number(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function populateGenres() {
  const genres = [...new Set(songs.map(song => song.genre))].sort();
  genres.forEach(genre => {
    const option = document.createElement("option");
    option.value = genre;
    option.textContent = genre;
    genreFilter.appendChild(option);
  });
}

function filteredSongs() {
  const genre = genreFilter.value;
  if (genre === "all") return songs;
  return songs.filter(song => song.genre === genre);
}

function updateView(feature) {
  currentFeature = feature;
  featureSelect.value = feature;

  document.querySelectorAll(".step").forEach(step => {
    step.classList.toggle("active", step.dataset.feature === feature);
  });

  const data = filteredSongs().filter(song => song[feature] !== null);
  chartTitle.textContent = featureDescriptions[feature];
  topFeatureTitle.textContent = `Top 3 by ${featureLabels[feature]}`;

  updateChart(data, feature);
  updateTopLists(data, feature);
  updatePatternText(data, feature);
}

function updateChart(data, feature) {
  const points = data.map(song => ({
    x: song[feature],
    y: song.streams,
    song
  }));

  if (chart) chart.destroy();

  const ctx = document.getElementById("mainChart");

  chart = new Chart(ctx, {
    type: "scatter",
    data: {
      datasets: [{
        label: `${featureLabels[feature]} vs Streams`,
        data: points,
        pointRadius: 7,
        pointHoverRadius: 11,
        pointBackgroundColor: "rgba(29, 185, 84, 0.88)",
        pointBorderColor: "rgba(200, 255, 0, 0.98)",
        pointBorderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      parsing: false,
      plugins: {
        legend: {
          labels: {
            color: "#ffffff",
            font: { weight: "bold" }
          }
        },
        tooltip: {
          backgroundColor: "#050505",
          borderColor: "#1db954",
          borderWidth: 1,
          titleColor: "#c8ff00",
          bodyColor: "#ffffff",
          padding: 14,
          callbacks: {
            title: context => context[0].raw.song.title,
            label: context => {
              const s = context.raw.song;
              return [
                `Artist: ${s.artist}`,
                `Genre: ${s.genre}`,
                `${featureLabels[feature]}: ${formatMetric(s[feature], feature)}`,
                `Streams: ${s.streams}B`,
                `Rank: #${s.rank}`
              ];
            }
          }
        }
      },
      scales: {
        x: {
          title: {
            display: true,
            text: featureLabels[feature],
            color: "#ffffff",
            font: { weight: "bold", size: 14 }
          },
          ticks: { color: "#dddddd" },
          grid: { color: "rgba(255,255,255,0.08)" }
        },
        y: {
          title: {
            display: true,
            text: "2025 Streams in Billions",
            color: "#ffffff",
            font: { weight: "bold", size: 14 }
          },
          ticks: { color: "#dddddd" },
          grid: { color: "rgba(255,255,255,0.08)" }
        }
      }
    }
  });
}

function updateTopLists(data, feature) {
  const topByFeature = [...data]
    .filter(song => song[feature] !== null)
    .sort((a, b) => b[feature] - a[feature])
    .slice(0, 3);

  const topByStreams = [...data]
    .sort((a, b) => b.streams - a.streams)
    .slice(0, 3);

  topFeatureList.innerHTML = topByFeature
    .map(song => songCard(song, feature, "feature"))
    .join("");

  topPopularityList.innerHTML = topByStreams
    .map(song => songCard(song, feature, "streams"))
    .join("");
}

function songCard(song, feature, highlight) {
  const featureText = `${featureLabels[feature]}: ${formatMetric(song[feature], feature)}`;
  const streamsText = `Streams: ${song.streams}B`;

  const firstMetric = highlight === "feature" ? featureText : streamsText;
  const secondMetric = highlight === "feature" ? streamsText : featureText;

  return `
    <div class="song-item">
      <strong>${song.title}</strong>
      <span>${song.artist} • ${song.genre}</span>
      <div class="metric-row">
        <em class="metric-pill">${firstMetric}</em>
        <em class="metric-pill secondary">${secondMetric}</em>
      </div>
    </div>
  `;
}

function formatMetric(value, feature) {
  if (value === null || value === undefined) return "N/A";
  if (feature === "bpm") return `${value} BPM`;
  return value;
}

function updatePatternText(data, feature) {
  if (!data.length) {
    patternText.textContent = "No songs match this genre.";
    return;
  }

  const sortedByStreams = [...data].sort((a, b) => b.streams - a.streams);
  const topCount = Math.max(3, Math.ceil(data.length * 0.25));
  const topSongs = sortedByStreams.slice(0, topCount);

  const avgAll = average(data.map(song => song[feature]));
  const avgTop = average(topSongs.map(song => song[feature]));

  if (avgAll === null || avgTop === null) {
    patternText.textContent = "Not enough data for this feature.";
    return;
  }

  const direction = avgTop >= avgAll ? "higher" : "lower";
  patternText.textContent = `Top-streamed songs have ${direction} average ${featureLabels[feature].toLowerCase()} than the full group.`;
}

function average(values) {
  const nums = values.filter(value => value !== null);
  if (!nums.length) return null;
  return Math.round((nums.reduce((sum, value) => sum + value, 0) / nums.length) * 100) / 100;
}

function setupScrollSteps() {
  const steps = document.querySelectorAll(".step");

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const feature = entry.target.dataset.feature;
        updateView(feature);
      }
    });
  }, {
    threshold: 0.55
  });

  steps.forEach(step => observer.observe(step));
}

featureSelect.addEventListener("change", event => {
  const feature = event.target.value;
  const targetStep = document.querySelector(`.step[data-feature="${feature}"]`);
  if (targetStep) {
    targetStep.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  updateView(feature);
});

genreFilter.addEventListener("change", () => updateView(currentFeature));
