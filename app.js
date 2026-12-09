(() => {
  "use strict";

  document.getElementById("year").textContent = new Date().getFullYear();

  // one clean reveal per section: about media/copy + every .reveal section
  const singleReveal = document.querySelectorAll('#about-img, #about-copy, .reveal');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.2 });
  singleReveal.forEach(el => io.observe(el));

  // hero fade on scroll (the one signature scroll moment)
  const heroInner = document.querySelector('.hero-inner');
  window.addEventListener('scroll', () => {
    const vh = window.innerHeight;
    const progress = Math.min(window.scrollY / (vh * 0.8), 1);
    heroInner.style.opacity = 1 - progress;
    heroInner.style.transform = `translateY(${-progress * 30}px)`;
  }, { passive: true });

  // light / dark theme toggle (system preference first, then saved choice)
  const themeBtns = document.querySelectorAll('[data-theme-toggle]');
  function applyTheme(t, save) {
    document.documentElement.dataset.theme = t;
    themeBtns.forEach((b) => b.setAttribute('aria-label', t === 'light' ? 'Switch to dark mode' : 'Switch to light mode'));
    if (save) { try { localStorage.setItem('theme', t); } catch (e) {} }
  }
  applyTheme(document.documentElement.dataset.theme || 'dark', false);
  themeBtns.forEach((b) => b.addEventListener('click', () => applyTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light', true)));
  const mq = window.matchMedia('(prefers-color-scheme: light)');
  mq.addEventListener && mq.addEventListener('change', (e) => { let saved = null; try { saved = localStorage.getItem('theme'); } catch (x) {} if (!saved) applyTheme(e.matches ? 'light' : 'dark', false); });

  // rotating line in the intro
  const swapEl = document.getElementById('swap');
  const swaps = ['ask it better questions.', 'put it on a map.', 'find out how sure we are.', 'turn it into a decision.', 'look for the story.'];
  if (swapEl && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let k = 0;
    setInterval(() => {
      swapEl.classList.add('out');
      setTimeout(() => { k = (k + 1) % swaps.length; swapEl.textContent = swaps[k]; swapEl.classList.remove('out'); }, 350);
    }, 3200);
  }

  // capabilities: hover/focus to peek, click/tap to open the details
  const capCards = [...document.querySelectorAll('.cap')];
  const canHover = window.matchMedia('(hover: hover)').matches;
  function setCap(i, detail) {
    capCards.forEach((c, n) => {
      const on = n === i;
      c.classList.toggle('active', on);
      c.classList.toggle('detail', on && detail);
      c.querySelector('.cap-hit').setAttribute('aria-expanded', on && detail);
    });
  }
  capCards.forEach((card, i) => {
    const hit = card.querySelector('.cap-hit');
    if (canHover) {
      card.addEventListener('mouseenter', () => { if (!card.classList.contains('active')) setCap(i, false); });
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    }
    hit.addEventListener('focus', () => { if (!card.classList.contains('active')) setCap(i, false); });
    hit.addEventListener('click', () => {
      const open = card.classList.contains('active') && card.classList.contains('detail');
      setCap(i, !open);
      if (!canHover) setTimeout(() => card.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 120);
    });
  });
  setCap(canHover ? 0 : -1, false);

  // hero equation: hover a term to tint the glow, click to jump to the matching capability
  const heroEl = document.getElementById('hero');
  const eqMap = { 'eq-gis': { cap: 2, glow: 'gis' }, 'eq-for': { cap: 1, glow: 'forestry' }, 'eq-ds': { cap: 0, glow: 'data' } };
  const eqKey = (el) => { const t = el && el.closest && el.closest('.eq-term'); return t && Object.keys(eqMap).find((k) => t.classList.contains(k)); };
  const eqLive = () => performance.now() > 3300 || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const eqGo = (k) => {
    const m = eqMap[k]; if (!m || !eqLive()) return;
    document.getElementById('capabilities').scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => setCap(m.cap, false), 350);
  };
  document.addEventListener('mouseover', (e) => { const k = eqKey(e.target); if (k && eqLive()) heroEl.dataset.glow = eqMap[k].glow; });
  document.addEventListener('mouseout', (e) => { if (eqKey(e.target)) delete heroEl.dataset.glow; });
  document.addEventListener('click', (e) => { const k = eqKey(e.target); if (k) eqGo(k); });
  document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && eqKey(e.target)) { e.preventDefault(); eqGo(eqKey(e.target)); } });
  document.addEventListener('focusin', (e) => { const k = eqKey(e.target); if (k && eqLive()) heroEl.dataset.glow = eqMap[k].glow; });
  document.addEventListener('focusout', (e) => { if (eqKey(e.target)) delete heroEl.dataset.glow; });
  window.addEventListener('load', () => {
    if (!(window.MathJax && MathJax.startup && MathJax.startup.promise)) return;
    MathJax.startup.promise.then(() => document.querySelectorAll('.eq-term').forEach((t) => {
      if (t.closest('mjx-assistive-mml')) return;   // MathJax's hidden screen-reader copy
      t.setAttribute('tabindex', '0'); t.setAttribute('role', 'link');
      t.setAttribute('aria-label', 'See my ' + t.textContent.trim() + ' work');
    })).then(() => {
      // once the equation has appeared, light up each term in turn (~2s) so visitors see they react
      const order = ['eq-gis', 'eq-for', 'eq-ds'];
      const terms = order.map((k) => [...document.querySelectorAll('mjx-container .' + k)].find((t) => !t.closest('mjx-assistive-mml') && t.offsetParent !== null));
      let stopped = false, timers = [];
      const clear = () => { terms.forEach((t) => t && t.classList.remove('eq-hint')); delete heroEl.dataset.glow; };
      const stop = () => { if (stopped) return; stopped = true; timers.forEach(clearTimeout); clear(); };
      document.addEventListener('mouseover', (e) => { if (eqKey(e.target)) stop(); }, { once: true });
      document.addEventListener('focusin', (e) => { if (eqKey(e.target)) stop(); }, { once: true });
      document.addEventListener('touchstart', stop, { once: true, passive: true });
      const step = 1150;
      const start = Math.max(0, 4500 - performance.now());
      order.forEach((k, n) => {
        timers.push(setTimeout(() => { if (stopped) return; clear(); if (terms[n]) terms[n].classList.add('eq-hint'); heroEl.dataset.glow = eqMap[k].glow; }, start + n * step));
      });
      timers.push(setTimeout(() => { if (!stopped) clear(); }, start + order.length * step));
    });
  });

  // --- Resume / Portfolio expand-on-click overlays ---
  const overlayPanels = document.querySelectorAll('.overlay-panel');
  function openOverlay(id) {
    const panel = document.getElementById(id);
    if (!panel) return;
    overlayPanels.forEach(p => p.classList.remove('open'));
    panel.classList.add('open');
    document.body.classList.add('overlay-open');
  }
  function closeOverlays() {
    const pd = document.getElementById('pdrawer'); if (pd) { pd.classList.remove('open'); pd.setAttribute('aria-hidden', 'true'); }
    overlayPanels.forEach(p => p.classList.remove('open'));
    document.body.classList.remove('overlay-open');
  }
  document.querySelectorAll('[data-open]').forEach((trigger) => {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      openOverlay(trigger.dataset.open);
    });
  });
  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', closeOverlays);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeOverlays();
  });

  // --- Portfolio data + render + filter ---
  const projects = [
    {
      title: "Web Mercator vs. Equal Earth",
      category: "gis",
      reel: { cap: "Web Mercator vs. Equal Earth", sub: "Cartography", img: "assets/img/portfolio/equalearth1.png", n: 13 },
      image: "assets/img/portfolio/equalearth1.png",
      summary: "Interactive world data explorer — population density, forest cover, CO₂ emissions, and urbanization as animated time-series choropleths — morphing between Web Mercator and the equal-area Equal Earth projection.",
      tags: ["D3.js", "Map projections", "Time-series choropleth", "World Bank data"],
      live: "https://pratyush-dh.github.io/projects/equal-earth-projection-benchmark/",
      source: "https://github.com/pratyush-dh/projects/tree/main/equal-earth-projection-benchmark",
    },
    {
      title: "US Forest Inventory Explorer (FIADB)",
      category: "gis",
      reel: { cap: "US Forest Inventory Explorer", sub: "Web app · FIADB", img: "assets/img/portfolio/foreststandprofile1.png", n: 12 },
      image: "assets/img/portfolio/foreststandprofile1.png",
      summary: "Interactive choropleth built on live USDA FIADB-API queries — volume, biomass, growth, mortality, removals, sawlog stock, and forest area by stand-size class, at state, county, and national level, with per-acre density views, a zoomable county drill-down, and a monthly GitHub Actions pipeline that re-pulls the data and opens a PR automatically.",
      tags: ["D3.js", "USDA FIADB-API", "Forest inventory", "Python", "GitHub Actions"],
      live: "https://pratyush-dh.github.io/projects/fia-forest-stand-profile/",
      source: "https://github.com/pratyush-dh/projects/tree/main/fia-forest-stand-profile",
    },
    {
      title: "FIA Tree Height Codes, Part 1: Crews vs. a Height Model",
      category: "biometrics",
      reel: { cap: "FIA tree-height bias", sub: "Forest biometrics", img: "assets/img/portfolio/fiaheightbias1.jpg", n: 9 },
      image: "assets/img/portfolio/fiaheightbias1.jpg",
      summary: "An analysis of how the USDA Forest Service's FIA program records tree height: species x ecodivision height-diameter models trained only on field-measured trees, used to check crew-reconstructed heights on broken-top trees, with regional bias maps, a stump-height test, and a check against each tree's earlier measured height.",
      tags: ["Data analysis", "USDA FIADB", "PostgreSQL/PostGIS", "Python"],
      live: "https://pratyush-dh.github.io/projects/blog/",
      source: "https://github.com/pratyush-dh/projects/tree/main/blog/side_htcd2",
    },
    {
      title: "FIA Tree Height Codes, Part 2: FIA's Own Height Model",
      category: "biometrics",
      reel: { cap: "FIA's own height model", sub: "Data validation", img: "assets/img/portfolio/fiaheighthtcd4_1.jpg", n: 11 },
      image: "assets/img/portfolio/fiaheighthtcd4_1.jpg",
      summary: "FIA's own undocumented height model (HTCD 4, for trees never measured at all) checked against the same regional height-diameter model from Part 1, and against a remeasurement-based benchmark built from each tree's own measurement history. Diameter-only models substantially underestimate growth on larger trees; FIA's own estimate tracks the benchmark closely, likely because it shares that benchmark's input rather than being independently more accurate.",
      tags: ["Data analysis", "USDA FIADB", "SQLite", "Python"],
      live: "https://pratyush-dh.github.io/projects/blog/htcd4/",
      source: "https://github.com/pratyush-dh/projects/tree/main/blog/side_htcd4",
    },
    {
      title: "FIA Tree Height Codes, Part 3: Carbon Density by Ecoregion",
      category: "biometrics",
      reel: { cap: "Carbon density by ecoregion", sub: "Forest biometrics", img: "assets/img/portfolio/fiaheightcarbon_1.jpg", n: 10 },
      image: "assets/img/portfolio/fiaheightcarbon_1.jpg",
      summary: "Live-tree carbon density compared across 35 Cleland ecodivisions (Welch's ANOVA, Kruskal-Wallis, Games-Howell/Dunn-Holm post-hoc): a design-based (FIA post-stratified) regional spread of about 29-fold, but also a high within-division coefficient of variation, traced to FIA's sample design targeting state and national, not ecoregion-level, estimates. The highest-carbon divisions turn out to be the same ones leaning hardest on Part 2's FIA-modeled tree heights.",
      tags: ["Data analysis", "USDA FIADB", "SQLite", "Python"],
      live: "https://pratyush-dh.github.io/projects/blog/carbon-by-ecoregion/",
      source: "https://github.com/pratyush-dh/projects/tree/main/blog/carbon_ecoregion",
    },
    {
      title: "FIA Tree Measurement Distributions",
      category: "biometrics",
      image: "assets/img/portfolio/fiadistributions_1.jpg",
      summary: "An interactive dashboard of live-tree diameter, height, biomass, and volume from FIADB, with an adjustable bin count, a two-variable scatter plot, and region/state scoping, all computed client-side from a stratified 82,279-tree sample. Raw tree counts show an artificial dip-then-spike right at the 5-inch microplot/subplot threshold; weighting each tree by trees-per-acre corrects it into the smooth reverse-J diameter distribution expected of a natural, uneven-aged forest.",
      tags: ["Data visualization", "USDA FIADB", "D3.js", "Interactive dashboard"],
      live: "https://claude.ai/artifact/KsQBDMiLRx3vu3P3rgWEiR",
      source: "https://github.com/pratyush-dh/projects/tree/main/blog/distribution_check",
    },
    {
      title: "US Wood-Products Mills, a Working Sample",
      category: "gis",
      reel: { cap: "US wood-products mills", sub: "Cartography", img: "assets/img/portfolio/woodmills1.png", n: 8 },
      image: "assets/img/portfolio/woodmills1.png",
      summary: "A zoomable, pannable map of about 196 US pulp, paper, sawmill, plywood, OSB and MDF mills, 1860 to present, compiled from public web sources rather than an official registry. Type-coded markers, a play/scrub timeline of openings and closures, a mill-type filter, click-to-pin detail cards, and support for loading your own CSV. Also includes a print-style static map poster (five enlarged frames, Alaska and Hawaii insets) with the GIS layers behind it: WGS84 and projected GeoJSON and shapefiles, a QGIS style, a QA report and the Python build scripts.",
      tags: ["D3.js", "Cartography", "Time-series map", "QGIS", "Python", "Forest products"],
      live: "https://pratyush-dh.github.io/forestry-maps/wood-mills/",
      source: "https://github.com/pratyush-dh/forestry-maps/tree/main/wood-mills",
    },
    {
      title: "Nearest Mill, Mapped: Voronoi Catchments of U.S. Wood Mills",
      category: "gis",
      reel: { cap: "Nearest-mill catchments", sub: "Cartography · Voronoi", img: "assets/img/portfolio/voronoi-mills.jpg", n: 1 },
      image: "assets/img/portfolio/voronoi-mills.jpg",
      summary: "A Voronoi polygon for each of 116 open wood-mill sites in the lower 48 states: the area closer to that mill than to any other, coloured by the FIA forest removals inside it per square kilometre. Mill shapes show type and sizes show the wood in the polygon. Polygons differ 481-fold in area but only 79-fold in wood, so a small polygon mostly means a dense mill network, not a rich forest, and 92 mills receive less wood by road than their polygon holds. An interactive web map switches between the straight-line polygons and road-time polygons (the mill each place reaches fastest on the road network): by road a different mill is nearest for 24% of the land but only 15% of the wood changes mill. Also a print-size poster (36 x 25 in, PNG and vector PDF) and both sets of polygons as a two-layer GeoPackage. A model, and the mill list is a sample.",
      tags: ["Cartography", "Voronoi", "Choropleth", "FIA", "Python", "GeoPackage"],
      live: "https://pratyush-dh.github.io/forestry-maps/voronoi-mill-catchments/",
      source: "https://github.com/pratyush-dh/forestry-maps/tree/main/voronoi-mill-catchments",
    },
    {
      title: "Forest to Mill: Where Wood Moves by Road",
      category: "gis",
      reel: { cap: "Forest to mill", sub: "Cartography · Web map", img: "assets/img/portfolio/forest-to-mill.jpg", n: 2 },
      image: "assets/img/portfolio/forest-to-mill.jpg",
      summary: "Modelled wood-haul traffic from FIA forest removals to 117 open wood mills across the lower 48 states: every forest hex sends its wood to all the mills it can reach by road, and road thickness is the wood summed over every route. Set the haul-time cap, how freely wood goes to farther mills, and whether a county's removals fall evenly or by NLCD tree canopy; click a patch, a mill or any chart bar and the map zooms to it. Includes print-style static maps and a GeoPackage of the hex, road, mill and state layers for a 13-state southern close-up. A model, not a traffic count; the mill list is a sample.",
      tags: ["Cartography", "Road-network routing", "NLCD tree canopy", "FIA", "Canvas", "QGIS", "Python"],
      live: "https://pratyush-dh.github.io/forestry-maps/forest-to-mill/",
      source: "https://github.com/pratyush-dh/forestry-maps/tree/main/forest-to-mill",
    },
    {
      title: "Kathmandu River Odour Exposure Map",
      category: "gis",
      image: "assets/img/portfolio/ktm-river-odour.jpg",
      summary: "An interactive map of who lives near the polluted rivers of the Kathmandu valley. It shows the buildings, roads and people within any distance of a river that the viewer chooses, because no odour distance is measured or assumed: 71,508 OpenStreetMap buildings lie within 250 m of a mapped river. Getis-Ord Gi* finds the hotspots (nine strong areas hold about 37% of those buildings), exposure is broken down river by river, and visitors can search an address or use their location, then report whether they smell the river at home. Those reports feed a calibration step that fits an odour reach from field data. Buildings stand in for households, WorldPop counts look inflated, and a hotspot means many homes near a river, not a worse smell.",
      tags: ["Web map", "Leaflet", "Hotspot analysis", "Getis-Ord Gi*", "OpenStreetMap", "Python"],
      live: "https://pratyush-dh.github.io/ktm-river-odour/",
      source: "https://github.com/pratyush-dh/ktm-river-odour",
    },
    {
      title: "Sight: Giants in View from Pokhara's Viewpoints",
      category: "gis",
      image: "assets/img/portfolio/pokhara-sight.jpg",
      summary: "A 360-degree line-of-sight study from seven established Pokhara viewpoints (Sarangkot, World Peace Pagoda, Kahun Danda, Pumdikot, Kaskikot, Naudanda and Lakeside) to nine Himalayan giants, shown as a rotating sweep that lights up the ground in view, coloured by distance, beside a live horizon panorama. Built on the 30 m Copernicus surface model with earth curvature and refraction and an explicit terrain-profile line-of-sight test, because GDAL's viewshed was not reciprocal for grazing lines. Kahun Danda and Pumdikot see 8 of the 9 peaks, Sarangkot and Naudanda 6. Geometric line of sight only (no haze or cloud), and one marginal peak, Annapurna II, makes the counts plus or minus one.",
      tags: ["Cartography", "Line of sight", "Copernicus DEM", "Animation", "Python"],
      live: "https://pratyush-dh.github.io/projects/pokhara-sight/",
      source: "https://github.com/pratyush-dh/projects/tree/main/pokhara-sight",
    },
    {
      title: "Flights That Barely Cost Clock Time",
      category: "gis",
      reel: { cap: "Flights vs. the clock", sub: "Web app · Aviation atlas", img: "assets/img/portfolio/flight-clock.jpg", n: 0 },
      image: "assets/img/portfolio/flight-clock.jpg",
      summary: "An editorial aviation atlas of US domestic schedules from BTS data (September 2026): flights that take hours but barely move the clock, or land before they left. Date-aware time zone math from the tz database, real time zone boundaries, paired departure and arrival clocks for any route, and the regular network of any of 367 airports, on laptop or phone.",
      tags: ["D3.js", "Python", "Time zones", "BTS on-time data", "Cartography"],
      live: "https://pratyush-dh.github.io/projects/flight-clock/",
      source: "https://github.com/pratyush-dh/projects/tree/main/flight-clock",
    },
    {
      title: "Potato Disease Identification",
      category: "ml",
      image: "assets/img/portfolio/potatodisease2.jpg",
      summary: "Predicts potato leaf disease (early/late blight) from a leaf image. Trained via Teachable Machine on a Kaggle potato dataset and deployed as a web app.",
      tags: ["TensorFlow.js", "Kaggle", "HTML/CSS"],
      live: "https://pratyush-dh.github.io/diseasepotato.html",
      source: "https://github.com/pratyush-dh/pratyush-dh.github.io/blob/main/diseasepotato.html",
    },
    {
      title: "Satellite Image Classification (LULC)",
      category: "ml",
      reel: { cap: "Land-cover classification", sub: "Machine learning", img: "assets/img/portfolio/lulc1.jpg", n: 17 },
      image: "assets/img/portfolio/lulc1.jpg",
      summary: "Classified a Landsat 8 image of Kathmandu Valley with a fully-connected neural network at 86% accuracy; preprocessing in ArcMap, classification with TensorFlow, GDAL, and Keras Tuner.",
      tags: ["ArcMap", "Python", "GDAL", "TensorFlow"],
      details: "lulcDetails.html",
      source: "https://github.com/pratyush-dh/satellite-image-classification-using-python",
    },
    {
      title: "Swimming Pool Detection (YOLOv5)",
      category: "ml",
      image: "assets/img/portfolio/swimmingpool3.jpg",
      summary: "Transfer learning on a pretrained YOLOv5 model to detect swimming pools in satellite imagery, with training/validation data exported from the Google satellite basemap via ArcMap.",
      tags: ["YOLOv5", "PyTorch", "ArcMap", "Roboflow"],
      details: "swimmingpoolDetails.html",
      source: "https://github.com/pratyush-dh/swimming-pool-detection",
    },
    {
      title: "Myagdi Topographic Map",
      category: "gis",
      reel: { cap: "Myagdi topographic map", sub: "Cartography", img: "assets/img/portfolio/myagdi1.jpg", n: 15 },
      image: "assets/img/portfolio/myagdi1.jpg",
      summary: "Topographic map of Myagdi district, Nepal, with tourist areas and stream networks. Aspect map and DEM obtained via Google Earth Engine, rendered in ArcMap 10.8.2.",
      tags: ["Cartography", "ArcMap", "Google Earth Engine"],
      details: "topomapDetails.html",
      source: "https://github.com/pratyush-dh/cartography",
    },
    {
      title: "DEM to Stream Network Tool",
      category: "gis",
      image: "assets/img/portfolio/model1.jpg",
      summary: "An ArcGIS Pro Python toolbox (.pyt) that turns a DEM and a flow-accumulation threshold into a stream-network feature class, chaining the Spatial Analyst hydrology workflow (Fill through Stream to Feature) into one tool. Rewritten from a non-portable ArcMap ModelBuilder toolbox into a version-controllable arcpy module that also runs from the command line.",
      tags: ["ArcGIS Pro", "Python toolbox", "arcpy", "Hydrology"],
      details: "modelDetails.html",
      source: "https://github.com/pratyush-dh/tools",
    },
    {
      title: "Real-Time Multi-Class Object Classification",
      category: "ml",
      image: "assets/img/portfolio/classifier3.jpg",
      summary: "A web app using a pretrained TensorFlow.js model with transfer learning to classify common objects in real time from the browser.",
      tags: ["Transfer learning", "TensorFlow.js", "Kaggle"],
      live: "https://pratyush-dh.github.io/classifier.html",
      source: "https://github.com/pratyush-dh/pratyush-dh.github.io/blob/main/classifier.html",
    },
    {
      title: "Airports & Flight Routes",
      category: "gis",
      reel: { cap: "Airports & flight routes", sub: "GIS", img: "assets/img/portfolio/airport1.jpg", n: 16 },
      image: "assets/img/portfolio/airport3.jpg",
      summary: "A map of Nepal's airports by type and their flight routes — route endpoints are accurate; the flight paths themselves are stylized for readability.",
      tags: ["Cartography", "ArcMap", "Python"],
      details: "airportDetails.html",
      source: "https://github.com/pratyush-dh/cartography",
    },
    {
      title: "Major Lakes of Nepal",
      category: "gis",
      image: "assets/img/portfolio/lake1.jpg",
      summary: "A map of Nepal's major lakes, reservoirs, and ponds — locations sourced from Wikipedia, geocoded, and processed in ArcMap 10.8.",
      tags: ["Cartography", "ArcMap", "Geocoding"],
      details: "lakesDetails.html",
      source: "https://github.com/pratyush-dh/cartography",
    },
    {
      title: "Kathmandu Valley Topographic Map",
      category: "gis",
      reel: { cap: "Kathmandu Valley relief", sub: "Cartography", img: "assets/img/portfolio/ktmvalley1.jpg", n: 14 },
      image: "assets/img/portfolio/ktmvalley1.jpg",
      summary: "Topographic map of Kathmandu Valley, Nepal, built from USGS elevation data downloaded via a Google Earth Engine script and rendered in ArcGIS Pro.",
      tags: ["Cartography", "ArcGIS Pro", "Google Earth Engine", "USGS"],
      details: "ktmValleyDetails.html",
      source: "https://github.com/pratyush-dh/cartography",
    },
    {
      title: "Ram Setu: Topo-Bathymetric Map & Crest Profile",
      category: "gis",
      reel: { cap: "Ram Setu (Adam's Bridge)", sub: "Cartography · Bathymetry", img: "assets/img/portfolio/ramsetu1.jpg", n: 18 },
      image: "assets/img/portfolio/ramsetu1.jpg",
      summary: "A manuscript-style chart of the Ram Setu shoal chain between India and Sri Lanka. Copernicus GLO-30 land is merged over GEBCO 2026 bathymetry on a UTM 44N grid; a Python script traces the ~30 km shoal chain, hillshades the sea floor, and extracts the crest profile along the traced path. Exports PNG, print PDF and 300 dpi JPEG.",
      tags: ["Cartography", "Python", "rasterio", "GEBCO", "Copernicus GLO-30", "Hillshade", "Bathymetry"],
      details: "ramsetuDetails.html",
      source: "https://github.com/pratyush-dh/ramsetu-map",
    },
    {
      title: "Carbon Dataset Explorer: Coverage & Metadata",
      category: "gis",
      image: "assets/img/portfolio/carbonatlas-explore.png",
      summary: "Step-by-step finder for atmospheric carbon datasets — filter by gas (CO₂, CH₄, N₂O), data type, and area of interest, then compare satellite, model, inventory, and ground-station coverage on world maps, timelines, and latitude charts, and export metadata, official data links, and citations.",
      tags: ["OCO-2/3", "TROPOMI", "GOSAT", "d3-geo", "Dataset metadata", "Remote sensing"],
      live: "https://pratyush-dh.github.io/carbon-data-atlas/#/explore",
      source: "https://github.com/pratyush-dh/carbon-data-atlas",
    },
    {
      title: "Rainfall Relief & Pulse: US Precipitation as Terrain",
      category: "gis",
      reel: { cap: "Rainfall Relief & Pulse", sub: "Remote sensing · 3D", img: "assets/img/portfolio/rainfall-pulse.png", n: 6 },
      image: "assets/img/portfolio/rainfall-pulse.png",
      summary: "US annual precipitation drawn as terrain height: a 3D relief map beside real elevation with one shared colour gradient, and a 30-year pulse where wet years swell and droughts sink. Pick any year range, upload your own yearly rasters, and export per-year maps and an animated GIF.",
      tags: ["PRISM", "three.js", "MapLibre GL", "Python", "rasterio", "Time series"],
      live: "https://pratyush-dh.github.io/projects/rainfall-relief/pulse.html",
      source: "https://github.com/pratyush-dh/projects/tree/main/rainfall-relief",
    },
    {
      title: "US Drought Indices Dashboard",
      category: "gis",
      reel: { cap: "US drought indices", sub: "Dashboard · PRISM", img: "assets/img/portfolio/rainfall-drought.png", n: 5 },
      image: "assets/img/portfolio/rainfall-drought.png",
      summary: "Scores 33 years of PRISM annual precipitation against the 1991–2020 normal: SPI (gamma fit per cell), percent of normal, z-score, Rainfall Anomaly Index, deciles, departure in mm, and consecutive dry years, plus drought frequency, severity and worst-year summaries. Maps, regional trends, the share of land in each drought class, and a per-cell history.",
      tags: ["SPI", "Drought", "PRISM", "Python", "scipy", "Time series"],
      live: "https://pratyush-dh.github.io/projects/rainfall-relief/drought.html",
      source: "https://github.com/pratyush-dh/projects/tree/main/rainfall-relief",
    },
    {
      title: "Hex Rainfall Map: Zoom to 1-Acre Hexagons",
      category: "gis",
      reel: { cap: "Hexagon rainfall map", sub: "Web map · Equal-area", img: "assets/img/portfolio/rainfall-hex.png", n: 4 },
      image: "assets/img/portfolio/rainfall-hex.png",
      summary: "US rainfall and drought as equal-area hexagons on an Albers grid: zoomable from the whole country down to exactly 1 acre, with click-to-zoom to a hexagon's state, state means and trends, and a legend that states the hexagon area and when finer hexagons only repeat the 8 km source cell.",
      tags: ["Hexbin", "Albers equal-area", "Canvas", "PRISM", "JavaScript"],
      live: "https://pratyush-dh.github.io/projects/rainfall-relief/hexrain.html",
      source: "https://github.com/pratyush-dh/projects/tree/main/rainfall-relief",
    },
    {
      title: "Carbon Data Atlas",
      category: "development",
      reel: { cap: "Carbon Data Atlas", sub: "Web app · Open data", img: "assets/img/portfolio/carbonatlas-explore.png", n: 7 },
      image: "assets/img/portfolio/carbonatlas-home.png",
      summary: "Open web atlas of 16 satellite, model, inventory, and ground-based CO₂, CH₄, and N₂O datasets — what each measures, where and when it has data, strengths and limits, access links, and citations — with a goal-based guide, side-by-side compare and export, and a feedback form that opens pre-filled GitHub issues.",
      tags: ["React", "Vite", "D3.js", "GitHub Pages", "Open data"],
      live: "https://pratyush-dh.github.io/carbon-data-atlas/",
      source: "https://github.com/pratyush-dh/carbon-data-atlas",
    },
    {
      title: "3D Forest Height Studio",
      category: "development",
      reel: { cap: "3D Forest Height Studio", sub: "R · Shiny · 3D", img: "assets/img/portfolio/forest-studio-florida.jpg", n: 3 },
      image: "assets/img/portfolio/forest-studio-florida.jpg",
      summary: "Open-source R Shiny app that builds interactive 3D forest-canopy-height maps for any country or region: pick a place, download the ETH 10 m canopy tiles, then orbit, relight and recolor the terrain live in WebGL, with a lat/long grid, scale bar, CRS and locator globe. Exports PNG, a shareable interactive web page, GeoTIFF and a reproducible R script. Ships as an offline Windows installer with a step-by-step tutorial. Inspired by Milos Popovic's 3D forest-height tutorial.",
      tags: ["R", "Shiny", "three.js", "WebGL", "terra / sf", "ETH canopy height"],
      details: "https://github.com/pratyush-dh/3d-forest-height-studio/blob/main/docs/TUTORIAL.md",
      download: "https://github.com/pratyush-dh/3d-forest-height-studio/releases/latest",
      source: "https://github.com/pratyush-dh/3d-forest-height-studio",
    },
    {
      title: "Urban Canopy & Park Access: 3-30-300 Rule",
      category: "gis",
      image: "assets/img/portfolio/starkvillecolumbus1.png",
      summary: "Full-stack comparison of Starkville and Columbus, MS against the 3-30-300 urban forestry rule — Sentinel-2 leaf-on/leaf-off canopy classification, PostGIS spatial analysis (300m park access, priority gap zones), and a synced side-by-side Leaflet map.",
      tags: ["Sentinel-2", "PostGIS", "Python", "Flask", "Leaflet", "Census TIGER"],
      details: "starkvilleColumbusDetails.html",
    },
    {
      title: "Geo Quiz",
      category: "development",
      image: "assets/img/portfolio/geoquiz1.jpg",
      summary: "A geography quiz web app: click the named country on the map and it tracks your correct vs. incorrect score.",
      tags: ["Python", "Folium", "HTML/CSS"],
      live: "https://pratyush-dh.github.io/geo-quizapp/geoquiz.html",
      source: "https://github.com/pratyush-dh/geo-quizapp",
    },
    {
      title: "Happiness Index",
      category: "development",
      image: "assets/img/portfolio/happy1.jpg",
      summary: "An interactive web map of the World Happiness Index and each country's rank from 2014 to 2022, built with Leaflet.",
      tags: ["Leaflet", "JavaScript", "Python"],
      live: "https://pratyush-dh.github.io/happiness-map/",
      source: "https://github.com/pratyush-dh/happiness-map",
    },
    {
      title: "Report Automation (Image Replace)",
      category: "development",
      image: "assets/img/portfolio/reportAutomation1.jpg",
      summary: "A Tkinter desktop tool that bulk-replaces images inside a templated Word document (parsed as a zip) to instantly regenerate per-entity reports — loopable for batch generation.",
      tags: ["Python", "Tkinter", "Automation"],
      details: "reportAutomationDetails.html",
      source: "https://github.com/pratyush-dh/report-automation",
    },
    {
      title: "Animation (Precipitation)",
      category: "development",
      image: "assets/img/portfolio/animation3.jpg",
      summary: "Pulls daily precipitation data per location from Google Earth Engine, computes annual averages, and renders an animated time-series GIF.",
      tags: ["Python", "Google Earth Engine", "Data viz"],
      details: "animationDetails.html",
      source: "https://github.com/pratyush-dh/animation",
    },
  ];

  // --- project ids, the hero reel (built from the projects that have a `reel` field), and tile -> project links ---
  const slug = (t) => t.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const reelItems = projects.filter((p) => p.reel).sort((x, y) => x.reel.n - y.reel.n);
  function showProject(id) {
    const card = document.getElementById("project-" + id);
    if (!card) return false;
    const tab = document.querySelector("#filter-tabs .filter-tab[data-filter='all']");
    if (tab && !tab.classList.contains("active")) tab.click();   // a filter must not hide the project
    openOverlay("portfolio-panel");
    const sb = document.getElementById("wall-search");
    if (sb && sb.value) { sb.value = ""; sb.dispatchEvent(new Event("input")); }
    const go = () => { card.scrollIntoView({ block: "center" }); card.classList.remove("flash"); void card.offsetWidth; card.classList.add("flash"); };
    setTimeout(go, 60); setTimeout(go, 450);
    setTimeout(() => card.querySelector(".tile-hit").click(), 600);
    return true;
  }
  document.addEventListener("click", (e) => {
    const tile = e.target.closest(".reel-tile[data-project]");
    if (!tile) return;
    e.preventDefault();
    if (showProject(tile.dataset.project)) history.replaceState(null, "", "#project-" + tile.dataset.project);
  });
  window.addEventListener("load", () => { if (location.hash.startsWith("#project-")) showProject(location.hash.slice(9)); });

  // --- the project wall: tiles, filters, search, surprise, drawer ---
  const grid = document.getElementById("portfolio-grid");
  const categoryLabel = { gis: "Remote Sensing & GIS", ml: "Machine Learning", development: "Development", biometrics: "Forest Biometrics" };
  const teaser = (t) => {
    const first = t.split(/(?<=[.!?])\s/)[0];
    const base = first.length <= 140 ? first : t.slice(0, 130).replace(/\s+\S*$/, "");
    return base.replace(/[.\s]+$/, "") + (base === t ? "" : "…");
  };
  if (grid) {
    grid.innerHTML = projects.map((p) => `
      <article class="portfolio-card" id="project-${slug(p.title)}" data-category="${p.category}" data-slug="${slug(p.title)}">
        <div class="portfolio-media"><img src="${p.image}" alt="" loading="lazy" /></div>
        <div class="tile-body">
          <p class="portfolio-category">${categoryLabel[p.category]}</p>
          <h3>${p.title}</h3>
          <div class="tile-peek"><div><p>${esc(teaser(p.summary))}</p><span>Open it &rarr;</span></div></div>
        </div>
        <button type="button" class="tile-hit" aria-label="Open project: ${esc(p.title)}"></button>
      </article>`).join("");
    document.getElementById("project-count").textContent = projects.length;
  }

  // filters (with counts) + search
  const filterTabs = document.getElementById("filter-tabs");
  const searchEl = document.getElementById("wall-search");
  const statusEl = document.getElementById("wall-status");
  const emptyEl = document.getElementById("wall-empty");
  let activeFilter = "all";
  const haystack = new Map(projects.map((p) => [slug(p.title), (p.title + " " + p.tags.join(" ") + " " + p.summary).toLowerCase()]));
  function applyWall() {
    if (!grid) return;
    const q = searchEl.value.trim().toLowerCase();
    const rx = searchEl.dataset.rx ? new RegExp(searchEl.dataset.rx, "i") : null;
    let n = 0;
    grid.querySelectorAll(".portfolio-card").forEach((card) => {
      const hay = haystack.get(card.dataset.slug);
      const ok = (activeFilter === "all" || card.dataset.category === activeFilter) && (!q || (rx ? rx.test(hay) : hay.includes(q)));
      card.classList.toggle("hidden", !ok);
      if (ok) n++;
    });
    statusEl.textContent = n === projects.length ? "" : `Showing ${n} of ${projects.length}` + (q ? ` for "${searchEl.value.trim()}"` : "");
    emptyEl.hidden = n > 0;
  }
  if (filterTabs && grid) {
    filterTabs.querySelectorAll(".filter-tab").forEach((t) => {
      const f = t.dataset.filter;
      const count = f === "all" ? projects.length : projects.filter((p) => p.category === f).length;
      t.insertAdjacentHTML("beforeend", `<i>${count}</i>`);
    });
    filterTabs.addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-tab");
      if (!btn) return;
      filterTabs.querySelectorAll(".filter-tab").forEach((t) => t.classList.remove("active"));
      btn.classList.add("active");
      activeFilter = btn.dataset.filter;
      applyWall();
    });
    searchEl.addEventListener("input", () => { delete searchEl.dataset.rx; applyWall(); });
  }

  // drawer
  const drawer = document.getElementById("pdrawer");
  let drawerSlug = null;
  const visibleCards = () => [...grid.querySelectorAll(".portfolio-card:not(.hidden)")];
  function fillDrawer(card) {
    const p = projects.find((x) => slug(x.title) === card.dataset.slug);
    drawerSlug = card.dataset.slug;
    document.getElementById("pd-img").src = p.image;
    document.getElementById("pd-img").alt = p.title;
    document.getElementById("pd-cat").textContent = categoryLabel[p.category];
    document.getElementById("pd-title").textContent = p.title;
    document.getElementById("pd-summary").textContent = p.summary;
    document.getElementById("pd-tags").innerHTML = p.tags.map((t) => `<li>${esc(t)}</li>`).join("");
    document.getElementById("pd-links").innerHTML = [
      p.live ? `<a class="primary" href="${p.live}" target="_blank" rel="noopener">Live demo</a>` : "",
      p.details ? `<a href="${p.details}">Details</a>` : "",
      p.download ? `<a href="${p.download}" target="_blank" rel="noopener">Download</a>` : "",
      p.source ? `<a href="${p.source}" target="_blank" rel="noopener">Source</a>` : "",
    ].join("");
    const list = visibleCards();
    const idx = list.indexOf(card);
    document.getElementById("pd-count").textContent = idx >= 0 ? `${idx + 1} / ${list.length}` : "";
    document.getElementById("pd-prev").disabled = list.length < 2;
    document.getElementById("pd-next").disabled = list.length < 2;
    drawer.querySelector(".pd-sheet").scrollTop = 0;
  }
  function openDrawer(card) {
    fillDrawer(card);
    drawer.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    drawer.querySelector(".pd-sheet").focus({ preventScroll: true });
  }
  function closeDrawer() {
    if (!drawer.classList.contains("open")) return false;
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    return true;
  }
  function stepDrawer(d) {
    const list = visibleCards();
    if (!list.length) return;
    const idx = list.findIndex((c) => c.dataset.slug === drawerSlug);
    fillDrawer(list[(idx + d + list.length) % list.length]);
  }
  if (grid) {
    grid.addEventListener("click", (e) => {
      const hit = e.target.closest(".tile-hit");
      if (hit) openDrawer(hit.closest(".portfolio-card"));
    });
    grid.addEventListener("mousemove", (e) => {
      const card = e.target.closest(".portfolio-card");
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", (e.clientX - r.left) + "px");
      card.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  }
  drawer.querySelectorAll("[data-pd-close]").forEach((b) => b.addEventListener("click", closeDrawer));
  document.getElementById("pd-prev").addEventListener("click", () => stepDrawer(-1));
  document.getElementById("pd-next").addEventListener("click", () => stepDrawer(1));
  document.addEventListener("keydown", (e) => {
    if (!drawer.classList.contains("open")) return;
    if (e.key === "Escape") { e.stopImmediatePropagation(); closeDrawer(); }
    if (e.key === "ArrowRight") stepDrawer(1);
    if (e.key === "ArrowLeft") stepDrawer(-1);
  }, true);
  document.getElementById("wall-surprise").addEventListener("click", () => {
    const list = visibleCards();
    if (!list.length) return;
    const card = list[Math.floor(Math.random() * list.length)];
    card.scrollIntoView({ block: "center", behavior: "smooth" });
    card.classList.remove("flash"); void card.offsetWidth; card.classList.add("flash");
    setTimeout(() => openDrawer(card), 350);
  });

  // toolkit: each tool shows how many projects use it and opens the wall filtered to them
  document.querySelectorAll(".tool[data-rx]").forEach((t) => {
    const rx = new RegExp(t.dataset.rx, "i");
    const n = projects.filter((p) => rx.test(haystack.get(slug(p.title)))).length;
    if (!n) { t.disabled = true; return; }
    t.querySelector(".tool-n").textContent = n;
    t.setAttribute("aria-label", `${t.dataset.label.replace(/&amp;/g, "&")}: ${n} projects. Show them.`);
    t.addEventListener("click", () => {
      filterTabs.querySelector("[data-filter='all']").click();
      searchEl.value = t.dataset.label.replace(/&amp;/g, "&");
      searchEl.dataset.rx = t.dataset.rx;
      applyWall();
      openOverlay("portfolio-panel");
      document.getElementById("portfolio-panel").scrollTop = 0;
    });
    t.addEventListener("mousemove", (e) => {
      const r = t.getBoundingClientRect();
      t.style.setProperty("--mx", (e.clientX - r.left) + "px");
      t.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  });
})();
