/**
 * Sert les fichiers statiques (index.html, js/) pour Railway et autres hébergeurs.
 * Écoute sur 0.0.0.0:$PORT comme requis par les plateformes cloud.
 */
const express = require("express");
const path = require("path");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const root = __dirname;

app.use(express.static(root));

app.get("*", (_req, res) => {
  res.sendFile(path.join(root, "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`dmca-dashboard listening on http://0.0.0.0:${PORT}`);
});
