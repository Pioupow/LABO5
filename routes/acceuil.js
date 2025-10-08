/**
  * @file     acceuil.js
  * @author   Nathan Levasseur (202339974@clg.qc.ca)
  * @version  1
  * @date     07/10/2025
  * @brief    code du routeur pour la page d'accueil
  */
var express = require('express');
const { Item } = require('../models/item.js');
var mqtt = require('mqtt');
var client = mqtt.connect('mqtt://127.0.0.1:1883');

client.subscribe('ITEM/MODULE/#');

client.on('connect', function () {
  console.log("MQTT connecté !");
});

module.exports = function(io) {
  var router = express.Router();

  // Connexions Socket.IO (une fois)
  io.on('connection', (socket) => {
    console.log('Socket client connecté');
  });

  // MQTT -> Ajout
  client.on('message', function (topic, message) {
    if (topic === 'ITEM/MODULE/NEW') {
      const text = message.toString('utf-8').trim();
      const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

      if (lines.length < 2) {
        console.log('MQTT NEW: payload invalide (nom, prix attendus)');
        return;
      }

      const nom = lines[0];
      let prixStr = lines[1];
      const prix = parseFloat(prixStr.replace(',', '.'));

      if (!nom || Number.isNaN(prix)) {
        console.log('MQTT NEW: données invalides');
        return;
      }

      const item = new Item(null, nom, prix);
      global.itemList.add(item);
      io.emit('item:added', { id: item.id, nom: item.nom, prix: item.prix, dateCreation: item.dateCreation });
      return;
    }

    // MQTT -> Delete by ID
    if (topic === 'ITEM/MODULE/DELETE/ID') {
      const idText = message.toString('utf-8').trim();
      const id = parseInt(idText, 10);

      if (Number.isNaN(id)) {
        console.log(`MQTT DELETE ID: id invalide "${idText}"`);
        return;
      }

      const result = global.itemList.removeItemById(id);
      if (!result || result.success === false) {
        const msg = result && result.message ? result.message : `Aucun item trouvé avec l'id: ${id}`;
        console.log(`Suppression impossible: ${msg}`);
      } else {
        io.emit('item:deleted', { id });
      }
      return;
    }

    // MQTT -> Delete by Name
    if (topic === 'ITEM/MODULE/DELETE/NAME') {
      const nom = message.toString('utf-8').trim();

      if (!nom) {
        console.log('MQTT DELETE NAME: nom vide');
        return;
      }

      const result = global.itemList.removeItemByName(nom);
      if (!result || result.success === false) {
        const msg = result && result.message ? result.message : `Aucun item trouvé avec le nom: "${nom}"`;
        console.log(`Suppression impossible: ${msg}`);
      } else {
        io.emit('item:deletedByName', { nom });
      }
      return;
    }

    // MQTT -> Update
    if (topic === 'ITEM/MODULE/UPDATE') {
      const text = message.toString('utf-8').trim();
      const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

      if (lines.length < 3) {
        console.log('MQTT UPDATE: payload invalide (id, nouveauNom, nouveauPrix attendus)');
        return;
      }

      const id = parseInt(lines[0], 10);
      const nouveauNom = lines[1];
      let prixStr = lines[2];
      const nouveauPrix = parseFloat(prixStr.replace(',', '.'));

      if (!Number.isInteger(id) || !nouveauNom || Number.isNaN(nouveauPrix)) {
        console.log('MQTT UPDATE: données invalides');
        return;
      }

      const item = global.itemList.tab.find(i => i.id === id);
      if (!item) {
        console.log(`MQTT UPDATE: aucun item trouvé avec l'id: ${id}`);
        return;
      }

      item.nom = nouveauNom;
      item.prix = nouveauPrix;
      io.emit('item:updated', { id, nom: item.nom, prix: item.prix });
      return;
    }
  });

  // Routes HTTP
  router.get('/', function (req, res, next) {
    const errorMessage = req.query.error;
    res.render('pages/acceuil', {
      title: 'Liste des Items',
      items: global.itemList.tab,
      errorMessage: errorMessage || null
    });
  });

  router.post('/add', function (req, res, next) {
    const { nom, prix } = req.body;
    const item = new Item(null, nom, parseFloat(prix));
    global.itemList.add(item);

    // MQTT (format multi-lignes demandé côté WEB)
    const payload = `${item.id}\n${item.nom}\n${item.prix}$\n${item.dateCreation}\n`;
    client.publish('ITEM/WEB/NEW', payload, { qos: 1 });

    // Socket.IO
    io.emit('item:added', { id: item.id, nom: item.nom, prix: item.prix, dateCreation: item.dateCreation });

    res.redirect('/');
  });

  router.post('/removeById', function (req, res, next) {
    const result = global.itemList.removeItemById(Number(req.body.id));
    if (!result.success) {
      return res.redirect(`/?error=${encodeURIComponent(result.message)}`);
    }
    client.publish('ITEM/WEB/DELETE/ID', String(req.body.id));
    io.emit('item:deleted', { id: Number(req.body.id) });
    res.redirect('/');
  });

  router.post('/removeByName', function (req, res, next) {
    const nom = req.body.nom;
    const result = global.itemList.removeItemByName(nom);
    if (!result.success) {
      return res.redirect(`/?error=${encodeURIComponent(result.message)}`);
    }
    client.publish('ITEM/WEB/DELETE/NAME', nom);
    io.emit('item:deletedByName', { nom });
    res.redirect('/');
  });

  router.post('/update', function (req, res, next) {
    const id = parseInt(req.body.id, 10);
    const nom = typeof req.body.nom === 'string' ? req.body.nom.trim() : '';
    const prix = parseFloat(req.body.prix);

    if (!Number.isInteger(id) || !nom || Number.isNaN(prix)) {
      return res.redirect(`/?error=${encodeURIComponent('Paramètres invalides pour la mise à jour')}`);
    }

    const item = global.itemList.tab.find(i => i.id === id);
    if (!item) {
      console.log(`Mise à jour impossible: aucun item avec l'id ${id}`);
      return res.redirect(`/?error=${encodeURIComponent(`Aucun item trouvé avec l'id: ${id}`)}`);
    }

    item.nom = nom;
    item.prix = prix;

    client.publish('ITEM/WEB/UPDATE', `${id}\n${nom}\n${prix}\n`, { qos: 1 });
    io.emit('item:updated', { id, nom, prix });

    return res.redirect('/');
  });

  return router;
};