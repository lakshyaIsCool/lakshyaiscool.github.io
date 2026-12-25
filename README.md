# Portfolio of Lakshya Pratap Singh

Live at https://lakshyaiscool.github.io

A plain HTML, CSS and JavaScript site with three things to try:

- **Flood map.** Radar images from the 2017 Sri Lanka floods, the water found by the [DisasterOps](https://github.com/lakshyaIsCool/disasterops) model, and the same places drawn by people.
- **Spam filter.** The Naive Bayes model from [spam-detection](https://github.com/lakshyaIsCool/spam-detection), running in the browser. `spam.js` repeats the steps of the Python app. On 1,423 messages both gave the same answer every time.
- **Movie search.** The five closest matches for each of 4,806 movies, worked out in advance with the method from [Movie-Recommendation-Systems](https://github.com/lakshyaIsCool/Movie-Recommendation-Systems).

## Run it

There is nothing to build. Start a web server in this folder and open http://localhost:8000:

```
python -m http.server
```

## Files

| File | What it does |
|---|---|
| `index.html`, `style.css` | The page |
| `site.js` | The slider, the map buttons, the spam filter and the movie search |
| `spam.js` | Word splitting, stemming and scoring for the spam filter |
| `assets/` | Pictures, the spam model and the movie matches |

## Data

- Radar images and hand-drawn water maps: Sen1Floods11 by Cloud to Street. Contains modified Copernicus Sentinel data 2017. The radar images are tinted and lightly smoothed for display.
- Movies: TMDB 5000 dataset.
- Map in the DisasterOps picture: OpenStreetMap contributors.
