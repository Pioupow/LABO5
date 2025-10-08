/**
  * @file     app.js
  * @author   Nathan Levasseur (202339974@clg.qc.ca)
  * @version  1
  * @date     18/09/2025
  * @brief    Première ébauche d'une architecture générique "RESTful" avec Express
  */
const PORT = 8080;
var express = require('express');
const { Item, ItemList } = require('./models/item.js');
var app = express();


// Créer une instance globale d'ItemList
global.itemList = new ItemList();

app.set('view engine', 'ejs');
app.set('views', './views');

app.use(express.static('./public'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));



let server = app.listen(PORT, function(){
    console.log('Server is running on port ' + PORT);
});

let io = require('socket.io')(server);

const acceuilRouter = require('./routes/acceuil')(io);
app.use('/', acceuilRouter);

app.use(function (req, res, next) {
    res.status(404)
    res.render("pages/404.ejs");
});

// gestion des erreurs
app.use(function(err, req, res, next) {
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // afficher la page d’erreurs
  res.status(err.status || 500);
  res.render('error');
});

module.exports = {app: app};
 
