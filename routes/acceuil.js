/**
 * @file     acceuil.js
 * @author   Nathan Levasseur (202339974@clg.qc.ca)
 * @version  1
 * @date     18/09/2025
 * @brief    Première ébauche d'une architecture générique "RESTful" avec Express
 *          Routeur principal
 */

var express = require('express');
const { Item, ItemList } = require('../models/item.js');
var router = express.Router();
var mqtt = require('mqtt');
var client = mqtt.connect('mqtt://127.0.0.1:1883');

client.subscribe('ITEM/MODULE/#');

client.on('connect', function () {
  console.log("MQTT connecté !");
});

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

    const item = new Item(null, nom, prix); // id auto, date auto via constructeur
    global.itemList.add(item);
    return;
  }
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
    }
    return;
  }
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
    }
    return;
  }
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
    return;
  }
});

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

  const payload = `${item.id}\n${item.nom}\n${item.prix}$\n${item.dateCreation}\n`;
  client.publish('ITEM/WEB/NEW', payload, { qos: 1 });

  res.redirect('/');
});

router.post('/removeById', function (req, res, next) {
  const result = global.itemList.removeItemById(Number(req.body.id));
  if (!result.success) {
    // Seulement rediriger avec l'erreur si la suppression a échoué
    res.redirect(`/?error=${encodeURIComponent(result.message)}`);
  } else {
    // Suppression réussie, redirection simple sans message
    client.publish('ITEM/WEB/DELETE/ID', String(req.body.id));
    res.redirect('/');
  }
});

router.post('/removeByName', function (req, res, next) {
  const result = global.itemList.removeItemByName(req.body.nom);
  if (!result.success) {
    // Seulement rediriger avec l'erreur si la suppression a échoué
    res.redirect(`/?error=${encodeURIComponent(result.message)}`);
  } else {
    // Suppression réussie, redirection simple sans message
    client.publish('ITEM/WEB/DELETE/NAME', req.body.nom);
    res.redirect('/');
  }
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

  return res.redirect('/');
});
module.exports = router;

