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

router.get('/', function(req, res, next) {
  res.render('pages/acceuil', { 
    title: 'Liste des Items',
    items: global.itemList.tab 
  });
});

router.post('/add', function(req, res, next) {
  const { nom, prix } = req.body;
  const item = new Item(null, nom, parseFloat(prix));
  global.itemList.add(item);
  res.redirect('/');
});

router.post('/removeById', function(req, res, next) {
  global.itemList.removeItemById(Number(req.body.id));
  res.redirect('/');
});

router.post('/removeByName', function(req, res, next) {
  global.itemList.removeItemByName(req.body.nom);
  res.redirect('/');
});

module.exports = router;    

