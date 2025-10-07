 class Item {
    constructor(id, nom, prix) {
        this.id = id;
        this.nom = nom;
        this.prix = prix;
        const today = new Date();
        const mm = String(today.getMonth() + 1).padStart(2, '0');
        const dd = String(today.getDate()).padStart(2, '0');
        const yyyy = today.getFullYear();
        this.dateCreation = `${mm}/${dd}/${yyyy}`;
    }
}

class ItemList {
    constructor() {
        this.tab = [];
        this.nextId = 1;
    }

    add(item) {
        item.id = this.nextId++;
        this.tab.push(item);
    }

    getLength() {
        return this.tab.length;
    }

    removeItemById(id) {
        const index = this.tab.findIndex(item => item.id === id);
        if (index !== -1) {
            this.tab.splice(index, 1);
            return 1;
        }
        return 0;
    }

    removeItemByName(nom) {
        const index = this.tab.findIndex(item => item.nom === nom);
        if (index !== -1) {
            this.tab.splice(index, 1);
            return 1;
        }
        return 0;
    }

    getLastItemId() {
        if (this.tab.length === 0) return null;
        return this.tab[this.tab.length - 1].id;
    }
}

// Pour l'utilisation avec Node.js (server.js)
module.exports = { Item, ItemList };
