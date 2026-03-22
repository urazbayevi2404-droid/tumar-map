(function () {
  "use strict";

  const PETROPAVLOVSK = [54.8656, 69.1418];
  const DEFAULT_ZOOM = 11;
  const STORAGE_KEY = "tumar_harassment_markers";
  const CAPTION = "место домогательства";

  const cfg = window.MAP_SITE_CONFIG;
  const statusEl = document.getElementById("status");

  function setStatus(msg, isError) {
    if (!statusEl) return;
    statusEl.textContent = msg;
    statusEl.classList.toggle("error", !!isError);
  }

  function loadStoredMarkers() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const data = JSON.parse(raw);
      if (!Array.isArray(data)) return [];
      return data.filter(function (m) {
        if (!m || typeof m.id !== "string") return false;
        if (Array.isArray(m.coords) && m.coords.length === 2) {
          return typeof m.coords[0] === "number" && typeof m.coords[1] === "number";
        }
        return typeof m.lat === "number" && typeof m.lng === "number";
      });
    } catch (e) {
      return [];
    }
  }

  function coordsFromRecord(m) {
    if (Array.isArray(m.coords) && m.coords.length === 2) {
      return m.coords;
    }
    return [m.lat, m.lng];
  }

  function saveStoredMarkers(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (e) {
      console.error(e);
      setStatus(
        "Не удалось сохранить метки. Возможно, память браузера переполнена.",
        true
      );
    }
  }

  function makeId() {
    return String(Date.now()) + "-" + Math.random().toString(36).slice(2, 9);
  }

  function createPlacemark(coords) {
    return new ymaps.Placemark(
      coords,
      {
        balloonContent: CAPTION,
        hintContent: CAPTION,
        iconCaption: CAPTION,
      },
      {
        preset: "islands#redIcon",
      }
    );
  }

  function init() {
    const key = cfg && cfg.yandexMapsApiKey;
    if (!key || key.indexOf("YOUR_") === 0) {
      setStatus(
        "Добавьте ключ API Яндекс.Карт в js/config.js (скопируйте из config.example.js).",
        true
      );
      return;
    }

    const map = new ymaps.Map("map", {
      center: PETROPAVLOVSK,
      zoom: DEFAULT_ZOOM,
      controls: ["zoomControl", "fullscreenControl", "geolocationControl"],
    });

    const list = [];

    loadStoredMarkers().forEach(function (m) {
      const coords = coordsFromRecord(m);
      const placemark = createPlacemark(coords);
      map.geoObjects.add(placemark);
      list.push({ id: m.id, coords: coords, placemark: placemark });
    });

    map.events.add("click", function (e) {
      const coords = e.get("coords");
      if (!coords) return;
      const id = makeId();
      const placemark = createPlacemark(coords);
      map.geoObjects.add(placemark);
      list.push({ id: id, coords: coords.slice(), placemark: placemark });
      saveStoredMarkers(
        list.map(function (item) {
          return { id: item.id, coords: item.coords };
        })
      );
      setStatus(
        "Метки сохраняются только в этом браузере. Кликните по карте, чтобы добавить метку."
      );
    });

    setStatus(
      "Метки сохраняются только в этом браузере. Кликните по карте, чтобы добавить метку."
    );
  }

  function loadYandexMaps() {
    const key = cfg && cfg.yandexMapsApiKey;
    if (!key || key.indexOf("YOUR_") === 0) {
      setStatus(
        "Добавьте ключ API Яндекс.Карт в js/config.js (скопируйте из config.example.js).",
        true
      );
      return;
    }

    const script = document.createElement("script");
    script.src =
      "https://api-maps.yandex.ru/2.1/?apikey=" +
      encodeURIComponent(key) +
      "&lang=ru_RU";
    script.async = true;
    script.onerror = function () {
      setStatus(
        "Не удалось загрузить Яндекс.Карты. Проверьте ключ API и доступ к сети.",
        true
      );
    };
    script.onload = function () {
      try {
        ymaps.ready(init);
      } catch (err) {
        console.error(err);
        setStatus(
          "Не удалось инициализировать карту. Откройте консоль браузера.",
          true
        );
      }
    };
    document.head.appendChild(script);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadYandexMaps);
  } else {
    loadYandexMaps();
  }
})();
