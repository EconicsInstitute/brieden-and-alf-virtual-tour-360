/* ================================================= */
/* Marzipano Dual-Season Tour & Leaflet Map Control  */
/* ================================================= */

'use strict';

(function() {
  var Marzipano = window.Marzipano;
  var data = window.data;

  var panoElement = document.getElementById('pano');
  var viewerOpts = { controls: { mouseViewMode: data.settings.mouseViewMode } };
  var viewer = new Marzipano.Viewer(panoElement, viewerOpts);

  var currentPlotIndex = 0;
  var currentSeason = 'july'; // Default to July (latest)

  // Automatically read folder names directly from data.js for each season
  function createSeasonScenes(seasonName) {
    return data.scenes.map(function(sceneData) {
      var folderName = (seasonName === 'july') ? sceneData.julyFolder : sceneData.aprilFolder;
      var urlPrefix = "tiles/" + seasonName + "/" + folderName;
      
      var source = new Marzipano.ImageUrlSource(function(tile) {
  if (tile.z === 0) {
    return { url: urlPrefix + "/preview.jpg" };
  }
  return { url: urlPrefix + "/" + tile.z + "/" + tile.face + "/" + tile.y + "/" + tile.x + ".jpg" };
});
      var geometry = new Marzipano.CubeGeometry(sceneData.levels);
      var limiter = Marzipano.RectilinearView.limit.traditional(sceneData.faceSize, 100*Math.PI/180, 120*Math.PI/180);
      var view = new Marzipano.RectilinearView(sceneData.initialViewParameters, limiter);
      
      return viewer.createScene({
        source: source,
        geometry: geometry,
        view: view,
        pinFirstLevel: true
      });
    });
  }

  var julyScenes = createSeasonScenes('july');
  var aprilScenes = createSeasonScenes('april');

  window.switchSceneTo = function(index, season) {
    currentPlotIndex = parseInt(index);
    if (season) currentSeason = season;

    var targetScene = (currentSeason === 'july') ? julyScenes[currentPlotIndex] : aprilScenes[currentPlotIndex];
    if (targetScene) {
      targetScene.switchTo();
      updateUIState();
    }
  };

  window.toggleSeason = function() {
    currentSeason = (currentSeason === 'july') ? 'april' : 'july';
    window.switchSceneTo(currentPlotIndex, currentSeason);
  };

  if (julyScenes.length > 0) {
    julyScenes[0].switchTo();
  }

  // --- VIEW TOGGLE & MAP ---
  window.forestMapInstance = null;

  window.toggleView = function(showId, hideId) {
    var showEl = document.getElementById(showId);
    var hideEl = document.getElementById(hideId);
    
    if (showEl) {
      showEl.style.display = 'block';
    }
    if (hideEl) {
      hideEl.style.display = 'none';
    }
    
    if (showId === 'map-view' && window.forestMapInstance) {
      setTimeout(function() {
        window.forestMapInstance.invalidateSize();
      }, 50);
    }
  };

  window.switchSceneFromMap = function(index) {
    window.switchSceneTo(index, currentSeason);
    window.toggleView('tour-view', 'map-view');
  };

  function updateUIState() {
    var btn = document.getElementById('seasonToggleButton');
    if (btn) {
      btn.innerText = (currentSeason === 'july') ? 'Switch to April (Older)' : 'Switch to July (Latest)';
    }
    var dropdown = document.getElementById('plotDropdown');
    if (dropdown) {
      dropdown.value = currentPlotIndex;
    }
  }

  window.initPlotMap = function() {
    var mapContainer = document.getElementById('map');
    if (!mapContainer) return;
    
    mapContainer.innerHTML = `
      <div id="leaflet-map-view" style="width: 100%; height: 100%; position: relative;"></div>
      <button id="returnTourBtn" style="position: absolute; bottom: 25px; left: 25px; z-index: 999999; padding: 10px 22px; background-color: #059669; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; box-shadow: 0 4px 15px rgba(0,0,0,0.4);">
        Return to 360° Tour
      </button>
    `;
    
    var returnBtn = document.getElementById('returnTourBtn');
    if (returnBtn) {
      returnBtn.onclick = function() {
        window.toggleView('tour-view', 'map-view');
      };
    }

    setTimeout(function() {
      if (typeof L !== 'undefined' && !window.forestMapInstance) {
       var baseLat = 49.9762;
var baseLng = 7.2105;

window.forestMapInstance = L.map('map').setView([baseLat, baseLng], 12);
        
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; OpenStreetMap contributors'
        }).addTo(window.forestMapInstance);
        
        data.scenes.forEach(function(sceneData, i) {
            var latOffset = (Math.sin(i * 1.5) * 0.015);
            var lngOffset = (Math.cos(i * 1.2) * 0.020);
            var plotNum = i + 1;
            
            var numberedIcon = L.divIcon({
                className: 'custom-plot-marker',
                html: '<div style="position: relative; width: 32px; height: 38px; transform: translate(-50%, -100%);"><div style="background: #2563eb; color: white; border: 2px solid white; width: 32px; height: 32px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); display: flex; align-items: center; justify-content: center; box-shadow: 0 3px 8px rgba(0,0,0,0.4);"><span style="transform: rotate(45deg); font-weight: bold; font-size: 12px; display: inline-block;">' + plotNum + '</span></div></div>',
                iconSize: [0, 0],
                iconAnchor: [0, 0]
            });
            
            var marker = L.marker([baseLat + latOffset, baseLng + lngOffset], { icon: numberedIcon }).addTo(window.forestMapInstance);
            
            marker.bindPopup(`
                <div style="text-align: center; font-family: inherit;">
                    <b style="font-size: 14px; color: #111827;">Plot ${plotNum}</b><br>
                    <p style="margin: 6px 0 10px 0; font-size: 12px; color: #4b5563;">Multi-temporal 360° view</p>
                    <button onclick="window.switchSceneFromMap(${i})" style="background: #059669; color: #fff; border: none; padding: 6px 14px; border-radius: 4px; cursor: pointer; font-weight: 600;">View Tour</button>
                </div>
            `);
        });
      }
    }, 200);
  };

  document.addEventListener('DOMContentLoaded', function() {
    window.initPlotMap();
    
    // Season Toggle Button
    if (!document.getElementById('seasonToggleButton')) {
      var seasonBtn = document.createElement('button');
      seasonBtn.id = 'seasonToggleButton';
      seasonBtn.innerText = 'Switch to April (Older)';
      seasonBtn.style.cssText = 'position: absolute; top: 15px; right: 20px; z-index: 2147483647; padding: 10px 18px; background: #2563eb; color: #fff; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; box-shadow: 0 4px 12px rgba(0,0,0,0.3);';
      seasonBtn.onclick = function() { window.toggleSeason(); };
      document.body.appendChild(seasonBtn);
    }

    // Plot Dropdown Selector (Plots 1-15)
    if (!document.getElementById('plotDropdown')) {
      var select = document.createElement('select');
      select.id = 'plotDropdown';
      select.style.cssText = 'position: absolute; top: 15px; left: 140px; z-index: 2147483647; padding: 10px 14px; background: #0f172a; color: #fff; border: 1px solid #334155; border-radius: 6px; font-weight: 600; font-size: 14px; cursor: pointer;';
      
      for (var i = 0; i < data.scenes.length; i++) {
        var opt = document.createElement('option');
        opt.value = i;
        opt.innerText = 'Plot ' + (i + 1);
        select.appendChild(opt);
      }
      
      select.onchange = function() { window.switchSceneTo(this.value, currentSeason); };
      document.body.appendChild(select);
    }

    // Direct Map View Button Handler
    var mapBtn = document.getElementById('floatingMapBtn');
    if (mapBtn) {
      mapBtn.onclick = function(e) {
        e.preventDefault();
        window.toggleView('map-view', 'tour-view');
      };
    }
  });
    // --- AUTO-ROTATE START / PAUSE BUTTON ---
  var autorotate = Marzipano.autorotate({
    yawSpeed: 0.05,
    targetPitch: 0,
    targetFov: Math.PI / 2
  });
  var autorotating = false;

  function startRotate() {
    viewer.startMovement(autorotate);
    autorotating = true;
    rotateBtn.innerText = '⏸ Pause 360°';
  }

  function stopRotate() {
    viewer.stopMovement();
    autorotating = false;
    rotateBtn.innerText = '▶ Start 360°';
  }

  var rotateBtn = document.createElement('button');
  rotateBtn.id = 'rotateButton';
  rotateBtn.innerText = '▶ Start 360°';
  rotateBtn.style.cssText = 'position: absolute; top: 15px; left: 280px; z-index: 2147483647; padding: 10px 18px; background: #059669; color: #fff; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; box-shadow: 0 4px 12px rgba(0,0,0,0.3);';
  rotateBtn.onclick = function() {
    if (autorotating) { stopRotate(); } else { startRotate(); }
  };
  document.body.appendChild(rotateBtn);

})();