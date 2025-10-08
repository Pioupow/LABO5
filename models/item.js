 /**
  * @file     item.js
  * @author   Nathan Levasseur (202339974@clg.qc.ca)
  * @version  1
  * @date     07/10/2025
  * @brief    Modèle représentant un item et une liste d'items
  */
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
            const removedItem = this.tab[index];
            this.tab.splice(index, 1);
            return { success: true, message: `Item "${removedItem.nom}" supprimé avec succès` };
        }
        console.log(`✗ Échec de suppression - Aucun item trouvé avec l'ID: ${id}`);
        return { success: false, message: `Aucun item trouvé avec le ID: ${id}` };
    }

    removeItemByName(nom) {
        const index = this.tab.findIndex(item => item.nom === nom);
        if (index !== -1) {
            const removedItem = this.tab[index];
            this.tab.splice(index, 1);
            return { success: true, message: `Item "${nom}" supprimé avec succès` };
        }
        console.log(`✗ Échec de suppression - Aucun item trouvé avec le nom: "${nom}"`);
        return { success: false, message: `Aucun item trouvé avec le nom: "${nom}"` };
    }

    getLastItemId() {
        if (this.tab.length === 0) return null;
        return this.tab[this.tab.length - 1].id;
    }
}
// Pour l'utilisation avec Node.js (server.js)
module.exports = { Item, ItemList };
