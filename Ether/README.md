# Ether

Open this folder in VS Code. Use a local web server (such as the Live Server extension) and open index.html.

- index.html: page shell, navigation and script/style links.
- style.css: visual styles and animations.
- script.js: app state, dynamic page templates, interactions and image processing.
- assets/images: original bundled images, extracted without re-encoding.

Some HTML templates and dynamic inline styles remain in JavaScript because the app renders pages dynamically. CSS rule order and localStorage keys are retained. Existing browser data may not carry over if the origin or file URL changes. Google Fonts still requires internet access.
