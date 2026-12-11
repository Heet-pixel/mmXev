const express = require('express');
const router = express.Router();
const Client = require('../models/Client');

// GET /api/clients - list every client, newest first
router.get('/', async (req, res) => {
  try {
    const clients = await Client.find().sort({ createdAt: -1 });
    res.json(clients);
  } catch (err) {
    res.status(500).json({ error: 'Could not load clients' });
  }
});

// POST /api/clients - add a new client
// body: { name, monthStart, monthEnd, extraFields: { key: value, ... } }
router.post('/', async (req, res) => {
  try {
    const { name, monthStart, monthEnd, extraFields } = req.body;

    if (!name || !monthStart || !monthEnd) {
      return res.status(400).json({ error: 'Name, month start and month end are required' });
    }

    const client = new Client({
      name,
      monthStart,
      monthEnd,
      extraFields: extraFields || {}
    });

    await client.save();
    res.status(201).json(client);
  } catch (err) {
    res.status(500).json({ error: 'Could not create client' });
  }
});

// PUT /api/clients/:id - update a client (used both for edits and for
// "adding more details later" - any new extraFields keys are merged in)
router.put('/:id', async (req, res) => {
  try {
    const { name, monthStart, monthEnd, extraFields } = req.body;
    const client = await Client.findById(req.params.id);

    if (!client) {
      return res.status(404).json({ error: 'Client not found' });
    }

    if (name !== undefined) client.name = name;
    if (monthStart !== undefined) client.monthStart = monthStart;
    if (monthEnd !== undefined) client.monthEnd = monthEnd;

    if (extraFields && typeof extraFields === 'object') {
      Object.entries(extraFields).forEach(([key, value]) => {
        client.extraFields.set(key, value);
      });
    }

    await client.save();
    res.json(client);
  } catch (err) {
    res.status(500).json({ error: 'Could not update client' });
  }
});

// DELETE /api/clients/:id/fields/:key - remove a single custom field
router.delete('/:id/fields/:key', async (req, res) => {
  try {
    const client = await Client.findById(req.params.id);
    if (!client) {
      return res.status(404).json({ error: 'Client not found' });
    }
    client.extraFields.delete(req.params.key);
    await client.save();
    res.json(client);
  } catch (err) {
    res.status(500).json({ error: 'Could not remove field' });
  }
});

// DELETE /api/clients/:id - remove a client entirely
router.delete('/:id', async (req, res) => {
  try {
    const client = await Client.findByIdAndDelete(req.params.id);
    if (!client) {
      return res.status(404).json({ error: 'Client not found' });
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Could not delete client' });
  }
});

module.exports = router;
