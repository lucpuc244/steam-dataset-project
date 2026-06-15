let allData = [];
let currentData = [];
let animationInterval = null;
let isAnimating = false;
let resizeTimeout = null;

const tooltip = d3.select("#tooltip");

d3.json("games_last5years.json").then(data => {
  allData = cleanData(data);

  setupYearSlider(allData);
  populateGenres(allData);
  updateDashboard(allData);

  document.getElementById("genreFilter").addEventListener("change", filterData);
  document.getElementById("sortFilter").addEventListener("change", filterData);

  document.getElementById("yearSlider").addEventListener("input", () => {
    document.getElementById("yearValue").textContent =
      document.getElementById("yearSlider").value;
    filterData();
  });

  document.getElementById("animationBtn").addEventListener("click", toggleYearAnimation);
  window.addEventListener("resize", handleResize);

  document.getElementById("resetBtn").addEventListener("click", () => {
    document.getElementById("genreFilter").value = "all";
    document.getElementById("sortFilter").value = "reviews";

    const maxYear = d3.max(allData, d => d.releaseYear);
    document.getElementById("yearSlider").value = maxYear;
    document.getElementById("yearValue").textContent = maxYear;

    updateDashboard(sortGames(allData, "reviews"));
  });
});

function cleanData(data) {
  return data
    .map(game => {
      const releaseYear = getYear(game.release_date);

      const positive = Number(game.positive || 0);
      const negative = Number(game.negative || 0);
      const totalReviews = positive + negative;
      const rating = totalReviews > 0 ? (positive / totalReviews) * 100 : 0;

      return {
        ...game,
        releaseYear,
        price: Number(game.price || 0),
        positive,
        negative,
        totalReviews,
        rating,
        peak_ccu: Number(game.peak_ccu || 0),
        genres: Array.isArray(game.genres) ? game.genres : [],
        header_image: game.header_image || ""
      };
    })
    .filter(game => game.name && game.releaseYear && game.genres.length > 0);
}

function getYear(dateText) {
  if (!dateText) return null;

  const parsed = new Date(dateText);
  if (!Number.isNaN(parsed.getTime())) return parsed.getFullYear();

  const match = String(dateText).match(/\d{4}/);
  return match ? Number(match[0]) : null;
}

function setupYearSlider(data) {
  const years = data.map(d => d.releaseYear);
  const minYear = d3.min(years);
  const maxYear = d3.max(years);

  const slider = document.getElementById("yearSlider");
  slider.min = minYear;
  slider.max = maxYear;
  slider.value = maxYear;

  document.getElementById("yearValue").textContent = maxYear;
}

function populateGenres(data) {
  const genres = new Set();

  data.forEach(game => {
    game.genres.forEach(genre => genres.add(genre));
  });

  const select = document.getElementById("genreFilter");

  [...genres].sort().forEach(genre => {
    const option = document.createElement("option");
    option.value = genre;
    option.textContent = genre;
    select.appendChild(option);
  });
}

function toggleYearAnimation() {
  const btn = document.getElementById("animationBtn");
  const slider = document.getElementById("yearSlider");

  if (isAnimating) {
    clearInterval(animationInterval);
    isAnimating = false;
    btn.textContent = "Start animation";
    return;
  }

  isAnimating = true;
  btn.textContent = "Pause animation";

  let currentYear = Number(slider.min);

  animationInterval = setInterval(() => {
    slider.value = currentYear;
    document.getElementById("yearValue").textContent = currentYear;
    filterData();

    currentYear++;

    if (currentYear > Number(slider.max)) {
      currentYear = Number(slider.min);
    }
  }, 1200);
}

function filterData() {
  const genre = document.getElementById("genreFilter").value;
  const sort = document.getElementById("sortFilter").value;
  const selectedYear = Number(document.getElementById("yearSlider").value);

  let filtered = allData.filter(game => {
    const genreMatch = genre === "all" || game.genres.includes(genre);
    const yearMatch = game.releaseYear <= selectedYear;
    return genreMatch && yearMatch;
  });

  filtered = sortGames(filtered, sort);
  updateDashboard(filtered);
}

function sortGames(data, sort) {
  const sorted = [...data];

  switch (sort) {
    case "rating":
      sorted.sort((a, b) => b.rating - a.rating);
      break;
    case "price":
      sorted.sort((a, b) => b.price - a.price);
      break;
    case "ccu":
      sorted.sort((a, b) => b.peak_ccu - a.peak_ccu);
      break;
    case "reviews":
    default:
      sorted.sort((a, b) => b.totalReviews - a.totalReviews);
      break;
  }

  return sorted;
}

function updateDashboard(data) {
  currentData = data;

  document.getElementById("totalGames").textContent =
    allData.length.toLocaleString();

  document.getElementById("gamesCount").textContent =
    data.length.toLocaleString();

  document.getElementById("avgPrice").textContent =
    "$" + (d3.mean(data, d => d.price) || 0).toFixed(2);

  const freePercent =
    data.length > 0
      ? (data.filter(d => d.price === 0).length / data.length) * 100
      : 0;

  document.getElementById("freeGames").textContent =
    freePercent.toFixed(1) + "%";

  document.getElementById("totalReviews").textContent =
    d3.sum(data, d => d.totalReviews).toLocaleString();

  renderTopGames(data.slice(0, 45));
  renderGenreChart(data);
  renderYearChart(data);
  renderScatterChart(data.slice(0, 2500));
  renderComparisonChart(data);
}

function renderTopGames(data) {
  const container = document.getElementById("top-games-list");
  container.innerHTML = "";

  data.forEach(game => {
    const card = document.createElement("div");
    card.className = "game-card";

    card.innerHTML = `
      <img src="${game.header_image}" alt="${game.name}">
      <div class="game-info">
        <h4>${game.name}</h4>
        <p>${game.releaseYear} - $${game.price.toFixed(2)}</p>
        <p>${game.totalReviews.toLocaleString()} reviews - ${game.rating.toFixed(1)}%</p>
        <div class="badge-row">
          ${game.genres.slice(0, 3).map(g => `<span class="badge">${g}</span>`).join("")}
        </div>
      </div>
    `;

    container.appendChild(card);
  });
}

function handleResize() {
  clearTimeout(resizeTimeout);

  resizeTimeout = setTimeout(() => {
    if (allData.length > 0) {
      renderGenreChart(currentData);
      renderYearChart(currentData);
      renderScatterChart(currentData.slice(0, 2500));
      renderComparisonChart(currentData);
    }
  }, 150);
}

function renderGenreChart(data) {
  const svg = d3.select("#genreChart");
  svg.selectAll("*").remove();

  const width = svg.node().clientWidth;
  const height = 310;
  const margin = { top: 15, right: 45, bottom: 45, left: 120 };

  const counts = new Map();

  data.forEach(game => {
    game.genres.forEach(genre => {
      counts.set(genre, (counts.get(genre) || 0) + 1);
    });
  });

  const chartData = Array.from(counts, ([genre, count]) => ({ genre, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const x = d3.scaleLinear()
    .domain([0, d3.max(chartData, d => d.count) || 1])
    .nice()
    .range([margin.left, width - margin.right]);

  const y = d3.scaleBand()
    .domain(chartData.map(d => d.genre))
    .range([margin.top, height - margin.bottom])
    .padding(0.25);

  svg.append("g")
    .attr("class", "grid")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x).ticks(5).tickSize(-(height - margin.top - margin.bottom)).tickFormat(""))
    .call(g => g.select(".domain").remove());

  svg.append("g")
    .attr("class", "axis")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x).ticks(5));

  svg.append("g")
    .attr("class", "axis")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y));

  svg.selectAll("rect")
    .data(chartData)
    .enter()
    .append("rect")
    .attr("x", margin.left)
    .attr("y", d => y(d.genre))
    .attr("height", y.bandwidth())
    .attr("width", 0)
    .attr("rx", 8)
    .attr("fill", (d, i) => d3.schemeTableau10[i % 10])
    .on("click", (event, d) => {
      document.getElementById("genreFilter").value = d.genre;
      filterData();
    })
    .transition()
    .duration(700)
    .attr("width", d => x(d.count) - margin.left);

  svg.selectAll(".bar-value")
    .data(chartData)
    .enter()
    .append("text")
    .attr("x", d => x(d.count) + 8)
    .attr("y", d => y(d.genre) + y.bandwidth() / 2 + 4)
    .attr("fill", "#cbd5e1")
    .attr("font-size", 11)
    .text(d => d.count.toLocaleString());
}

function renderYearChart(data) {
  const svg = d3.select("#yearChart");
  svg.selectAll("*").remove();

  const width = svg.node().clientWidth;
  const height = 310;
  const margin = { top: 20, right: 35, bottom: 45, left: 65 };
  const selectedYear = Number(document.getElementById("yearSlider").value);

  const allYears = d3.range(
    d3.min(allData, d => d.releaseYear),
    selectedYear + 1
  );

  const counts = d3.rollup(
    data,
    v => v.length,
    d => d.releaseYear
  );

  const chartData = allYears.map(year => ({
    year,
    count: counts.get(year) || 0
  }));

  const x = d3.scaleLinear()
    .domain(d3.extent(chartData, d => d.year))
    .range([margin.left, width - margin.right]);

  const y = d3.scaleLinear()
    .domain([0, d3.max(chartData, d => d.count) || 1])
    .nice()
    .range([height - margin.bottom, margin.top]);

  const line = d3.line()
    .x(d => x(d.year))
    .y(d => y(d.count))
    .curve(d3.curveMonotoneX);

  svg.append("g")
    .attr("class", "grid")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x).ticks(allYears.length).tickSize(-(height - margin.top - margin.bottom)).tickFormat(""))
    .call(g => g.select(".domain").remove());

  svg.append("g")
    .attr("class", "axis")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x).ticks(allYears.length).tickFormat(d3.format("d")));

  svg.append("g")
    .attr("class", "axis")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y).ticks(5));

  const path = svg.append("path")
    .datum(chartData)
    .attr("fill", "none")
    .attr("stroke", "#38bdf8")
    .attr("stroke-width", 3)
    .attr("d", line);

  const length = path.node().getTotalLength();

  path
    .attr("stroke-dasharray", length)
    .attr("stroke-dashoffset", length)
    .transition()
    .duration(800)
    .attr("stroke-dashoffset", 0);

  svg.selectAll("circle")
    .data(chartData)
    .enter()
    .append("circle")
    .attr("cx", d => x(d.year))
    .attr("cy", d => y(d.count))
    .attr("r", 5)
    .attr("fill", "#a78bfa")
    .on("click", (event, d) => {
      document.getElementById("yearSlider").value = d.year;
      document.getElementById("yearValue").textContent = d.year;
      filterData();
    });
}

function renderScatterChart(data) {

  const svg =
    d3.select("#scatterChart");

  svg.selectAll("*").remove();

  const width =
    svg.node().clientWidth;

  const height = 310;

  const margin = {
    top:20,
    right:35,
    bottom:50,
    left:65
  };

  const filtered =
    data.filter(d =>
      d.price >= 0 &&
      d.rating >= 0
    );

  const priceLimit =
    d3.quantile(
      filtered
        .map(d => d.price)
        .sort(d3.ascending),
      0.97
    ) || 60;

  const x =
    d3.scaleLinear()
      .domain([
        0,
        Math.max(10, priceLimit)
      ])
      .nice()
      .range([
        margin.left,
        width - margin.right
      ]);

  const y =
    d3.scaleLinear()
      .domain([0,100])
      .range([
        height - margin.bottom,
        margin.top
      ]);

  const r =
    d3.scaleSqrt()
      .domain([
        0,
        d3.max(filtered,
          d => d.totalReviews
        ) || 1
      ])
      .range([3,12]);

  // GRID

  svg.append("g")
    .attr("class","grid")
    .attr(
      "transform",
      `translate(0,${height - margin.bottom})`
    )
    .call(
      d3.axisBottom(x)
        .ticks(6)
        .tickSize(
          -(height - margin.top - margin.bottom)
        )
        .tickFormat("")
    )
    .call(g =>
      g.select(".domain").remove()
    );

  svg.append("g")
    .attr("class","grid")
    .attr(
      "transform",
      `translate(${margin.left},0)`
    )
    .call(
      d3.axisLeft(y)
        .ticks(5)
        .tickSize(
          -(width - margin.left - margin.right)
        )
        .tickFormat("")
    )
    .call(g =>
      g.select(".domain").remove()
    );

  // AXIS

  svg.append("g")
    .attr("class","axis")
    .attr(
      "transform",
      `translate(0,${height - margin.bottom})`
    )
    .call(d3.axisBottom(x).ticks(6));

  svg.append("g")
    .attr("class","axis")
    .attr(
      "transform",
      `translate(${margin.left},0)`
    )
    .call(d3.axisLeft(y).ticks(5));

  // LABELS

  svg.append("text")
    .attr("x", width / 2)
    .attr("y", height - 8)
    .attr("fill","#94a3b8")
    .attr("text-anchor","middle")
    .attr("font-size",11)
    .text("Price");

  svg.append("text")
    .attr("x",-height / 2)
    .attr("y",18)
    .attr("fill","#94a3b8")
    .attr("text-anchor","middle")
    .attr("font-size",11)
    .attr("transform","rotate(-90)")
    .text("Rating %");

  // GENRE COLORS

  function getGenreColor(genres){

    if(!genres || genres.length === 0)
      return "#94a3b8";

    if(genres.includes("Action"))
      return "#ef4444";

    if(genres.includes("RPG"))
      return "#a855f7";

    if(genres.includes("Adventure"))
      return "#22c55e";

    if(genres.includes("Strategy"))
      return "#3b82f6";

    if(genres.includes("Simulation"))
      return "#facc15";

    if(genres.includes("Casual"))
      return "#ec4899";

    return "#94a3b8";
  }

  // DOTS

  svg.selectAll("circle")
    .data(filtered)
    .enter()
    .append("circle")
    .attr(
      "cx",
      d => x(
        Math.min(d.price, priceLimit)
      )
    )
    .attr(
      "cy",
      d => y(d.rating)
    )
    .attr("r",0)

    .attr(
      "fill",
      d => getGenreColor(d.genres)
    )

    .attr("opacity",0.72)

    .on("mousemove",(event,d) => {

      tooltip
        .style("display","block")
        .style(
          "left",
          event.clientX + 14 + "px"
        )
        .style(
          "top",
          event.clientY + 14 + "px"
        )
        .html(`
          <strong>${d.name}</strong><br>
          Genre: ${d.genres[0] || "Unknown"}<br>
          Price: $${d.price.toFixed(2)}<br>
          Rating: ${d.rating.toFixed(1)}%<br>
          Reviews: ${d.totalReviews.toLocaleString()}
        `);

    })

    .on("mouseleave",() => {
      tooltip.style("display","none");
    })

    .transition()
    .duration(650)

    .attr(
      "r",
      d => r(d.totalReviews)
    );
}

function renderComparisonChart(data) {
  const svg = d3.select("#comparisonChart");
  svg.selectAll("*").remove();

  const width = svg.node().clientWidth;
  const height = 310;
  const margin = { top: 20, right: 35, bottom: 60, left: 75 };

  const genreMap = new Map();

  data.forEach(game => {
    game.genres.forEach(genre => {
      if (!genreMap.has(genre)) genreMap.set(genre, []);
      genreMap.get(genre).push(game.totalReviews);
    });
  });

  const chartData = Array.from(genreMap, ([genre, values]) => ({
    genre,
    avgReviews: d3.mean(values)
  }))
    .sort((a, b) => b.avgReviews - a.avgReviews)
    .slice(0, 6);

  const x = d3.scaleBand()
    .domain(chartData.map(d => d.genre))
    .range([margin.left, width - margin.right])
    .padding(0.25);

  const y = d3.scaleLinear()
    .domain([0, d3.max(chartData, d => d.avgReviews) || 1])
    .nice()
    .range([height - margin.bottom, margin.top]);

  svg.append("g")
    .attr("class", "grid")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y).ticks(5).tickSize(-(width - margin.left - margin.right)).tickFormat(""))
    .call(g => g.select(".domain").remove());

  svg.append("g")
    .attr("class", "axis")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x));

  svg.append("g")
    .attr("class", "axis")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y).ticks(5));

  svg.selectAll("rect")
    .data(chartData)
    .enter()
    .append("rect")
    .attr("x", d => x(d.genre))
    .attr("y", height - margin.bottom)
    .attr("width", x.bandwidth())
    .attr("height", 0)
    .attr("rx", 10)
    .attr("fill", (d, i) =>
      ["#60a5fa", "#a78bfa", "#86efac", "#facc15", "#fb7185", "#38bdf8"][i % 6]
    )
    .transition()
    .duration(750)
    .attr("y", d => y(d.avgReviews))
    .attr("height", d => height - margin.bottom - y(d.avgReviews));
}
