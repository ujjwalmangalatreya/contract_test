const express = require("express");
const app = express();
const port = 8080;

app.use(express.json());

app.get("/user/:id", (req, res) => {
  const id = parseInt(req.params.id);
  
  console.log(`Received request for user ID: ${id}`);
  
  if (id === 1) {
    res.set('Content-Type', 'application/json');
    res.json({ 
      id: 1, 
      name: "Maitri Services"  // Match the consumer expectation exactly
    });
  } else {
    res.status(404).json({ 
      message: "User not found" 
    });
  }
});

app.get("/", (req, res) => {
  res.json({ status: "Provider service is running" });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

const server = app.listen(port, () => {
  console.log(`Provider service running on http://localhost:${port}`);
});

module.exports = app;