/* =====================================================
   ALERTA360 · server.js
   Servidor estático opcional.
   La autenticación y los datos viven en localStorage.
   ===================================================== */

const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(__dirname, {
  dotfiles: "ignore",
  index: "acceso.html"
}));

app.use((req, res) => {
  res.status(404).send("Recurso no encontrado.");
});

app.listen(PORT, () => {
  console.log(`Alerta360 funcionando en http://localhost:${PORT}`);
});
