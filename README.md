# Jesse's blog, Hugo theme, and scripts

This is the code that powers https://emptysqua.re/blog

There's a Hugo theme, some Python scripts for managing the blog, and the contents of the blog.

Installation:
* Install the proper version of Hugo named in netlify.toml
* brew install imagemagick cairo python3 texlive
* python3 -m venv venv
* . venv/bin/activate
* pip install -r requirements.txt
* npm install



## Vendored three.js

The `gallery3d` shortcode uses three.js, vendored in `emptysquare/static/js/three-0.187.0/`. The npm package ships no minified build, so the files are jsDelivr's minified copies, with the module's import path changed to match. To upgrade, replace `VERSION` and update the import path in `emptysquare/static/js/gallery3d.js`:

```
mkdir emptysquare/static/js/three-VERSION && cd emptysquare/static/js/three-VERSION
curl -sfLO https://cdn.jsdelivr.net/npm/three@VERSION/build/three.core.min.js
curl -sfLO https://cdn.jsdelivr.net/npm/three@VERSION/build/three.module.min.js
sed -i '' 's#from"./three.core.js"#from"./three.core.min.js"#g' three.module.min.js
```
