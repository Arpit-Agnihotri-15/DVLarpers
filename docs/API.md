# Analysis API
POST /api/analyze with multipart fields image (one JPEG, WebP or PNG, up to 4,000,000 bytes and 25 MP) and mode (scene or text). No account required. Sharp validates and normalizes pixels, strips metadata and limits the longest edge to 1800. All results include mode, provider and unclear. Scene adds speech, hi, objects and items (English name, Hindi name, normalized center x/y, width and height, optional detector score). Text adds text in the original script. Treat all strings as plain data.

400 invalid form or image, 403 cross-origin, 413 oversized, 415 unsupported file, 429 busy, 503 inference unavailable, 504 timeout. Responses use no-store. Run locally with npm ci and npm run dev, then try:

    curl -F image=@public/scene.jpg -F mode=scene http://localhost:3000/api/analyze
    curl -F image=@public/label.png -F mode=text http://localhost:3000/api/analyze
